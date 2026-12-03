#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { stdin, stdout, stderr } from "node:process";

const help = `node scripts/project.mjs capture [--id UUID] < note.json
node scripts/project.mjs analyze|build [--id UUID] < intake.json
node scripts/project.mjs status BUILD_UUID
node scripts/project.mjs tasks BUILD_UUID
node scripts/project.mjs report-task BUILD_UUID < task.json
node scripts/project.mjs revise BUILD_UUID [--id OPERATION_UUID] < revision.json
node scripts/project.mjs records PROJECT_ID VERSION_ID
node scripts/project.mjs save-records PROJECT_ID VERSION_ID < snapshot.json

Use JUDGEHUMAN_API_KEY with the required scope from JudgeHuman Settings.
JUDGEHUMAN_BUILD_KEY and JUDGEHUMAN_RECORDS_KEY override it for their respective commands.
JUDGEHUMAN_BASE_URL defaults to https://www.judgehuman.ai. Use http://localhost:3107 for local development.`;
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

async function readObject(maxBytes = 50_000) {
  let length = 0;
  const chunks = [];
  if (stdin.isTTY) throw Error("Supply a JSON object on standard input.");
  for await (const chunk of stdin) {
    length += chunk.length;
    if (length > maxBytes) throw Error("Input exceeds " + maxBytes + " bytes.");
    chunks.push(chunk);
  }
  const object = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!object || typeof object !== "object" || Array.isArray(object)) throw Error("Expected one JSON object.");
  return object;
}

async function run(argv) {
  const [command, ...args] = argv;
  if (!command || command === "--help" || command === "-h") { stdout.write(help + "\n"); return; }
  if (!["capture", "analyze", "build", "status", "revise", "tasks", "report-task", "records", "save-records"].includes(command)) throw Error(help);
  const base = new URL(process.env.JUDGEHUMAN_BASE_URL || "https://www.judgehuman.ai");
  const local = base.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
  if ((!local && base.origin !== "https://www.judgehuman.ai") || base.href !== base.origin + "/") {
    throw Error("Use the production JudgeHuman origin or an HTTP loopback origin.");
  }
  const recordCommand = command === "records" || command === "save-records";
  const scopedKey = recordCommand ? process.env.JUDGEHUMAN_RECORDS_KEY : process.env.JUDGEHUMAN_BUILD_KEY;
  const token = scopedKey?.trim() || process.env.JUDGEHUMAN_API_KEY?.trim();
  if (!token) throw Error("Set JUDGEHUMAN_API_KEY to a " + (recordCommand ? "version-scoped records" : "Build products") + " key from Settings.");
  if (recordCommand) {
    if (args.length !== 2 || args.some(id => !/^[A-Za-z0-9_-]{1,100}$/.test(id))) throw Error("Supply a project ID and version ID.");
    const [projectId, versionId] = args;
    const path = "/api/v1/projects/" + projectId + "/versions/" + versionId + "/records";
    const body = command === "save-records" ? await readObject(200_000) : undefined;
    return send(base, path, token, body ? "PUT" : "GET", body);
  }
  const taskCommand = command === "tasks" || command === "report-task";
  const existing = command === "status" || command === "revise" || taskCommand;
  const buildId = existing ? args.shift() : undefined;
  if (existing && !uuid.test(buildId ?? "")) throw Error("Supply the UUID of the original build request.");
  let requestId;
  if (command !== "status" && !taskCommand) {
    if (args[0] === "--id") {
      args.shift();
      requestId = args.shift();
      if (!uuid.test(requestId ?? "")) throw Error("--id requires a UUID.");
    } else requestId = randomUUID();
  }
  if (args.length) throw Error(help);
  let path = "/api/v1/builds" + (buildId ? "/" + buildId : "");
  let body;
  if (command === "capture") {
    path = "/api/v1/captures";
    body = { ...(await readObject(3_000_000)), requestId };
  } else if (taskCommand) {
    path += "/agent-tasks";
    if (command === "report-task") body = await readObject(4096);
  } else if (command === "revise") {
    path += "/prototypes";
    body = { ...(await readObject()), requestId };
  } else if (command !== "status") {
    const { skills, ...intake } = await readObject();
    body = { requestId, intake: { ...intake, action: command }, skills };
  }
  if (requestId) stderr.write("Request ID " + requestId + "\n");
  return send(base, path, token, body ? "POST" : "GET", body);
}
async function send(base, path, token, method, body) {
  const response = await fetch(new URL(path, base), {
    method, redirect: "error", signal: AbortSignal.timeout(185_000),
    headers: { Authorization: "Bearer " + token, ...(body && { "Content-Type": "application/json" }) },
    body: body && JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Error("HTTP " + response.status + " " + (result.error || "Build request failed"));
  stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (result.error) process.exitCode = 2;
}

run(process.argv.slice(2)).catch(error => { stderr.write(error.message + "\n"); process.exitCode = 1; });
