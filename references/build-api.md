# JudgeHuman Build API

Use the production origin `https://www.judgehuman.ai` or the local origin `http://localhost:3107`. Create a product build key in Settings and send it as a Bearer token. Revoke it from the same screen. Build operations create private drafts in the owner’s Personal builds workspace.

| Action | Method and path | JSON body |
| --- | --- | --- |
| Save a conversation to Inbox | POST /api/v1/captures | `{"requestId":"<uuid>","channel":"Phone call","text":"<selected excerpt>"}` |
| Start an analysis or build | POST /api/v1/builds | `{"requestId":"<uuid>","intake":{"mode":"idea","idea":"…","action":"build"}}` |
| Read saved state | GET /api/v1/builds/{buildRequestId} | None |
| Build or revise a prototype from the saved brief | POST /api/v1/builds/{buildRequestId}/prototypes | `{"requestId":"<operation uuid>","instruction":"…","baseVersionId":"<optional prototype id>"}` |

For a public product page set `mode` to `product` and pass `productUrl`. The description field `idea` may be an empty string when a product URL is present. Without a link, provide at least ten characters of description. Optional `notes` accept up to 8,000 bytes of text. The default action is `analyze`.

Use `node scripts/project.mjs build --id UUID` with the intake on stdin. To apply project instructions on the first build, include a `skills` array alongside the idea in the helper input. Each skill has a stable UUID `id`, a `name`, `instructions` and a boolean `enabled`. The HTTP endpoint takes `skills` alongside `intake`.

Captures support Note, Phone call, iMessage, SMS / RCS, WhatsApp, In person, Voice memo and Other. An HTTP capture may contain `recording: {"type":"audio/mp4","data":"<base64>"}` up to 2 MiB decoded. Supply an empty text string for audio alone. Read the [full endpoint reference](https://docs.judgehuman.ai/#http-routes) for buyer tests, discovery, project skills, source exports, growth and the business plan.

```sh
curl --fail-with-body https://www.judgehuman.ai/api/v1/builds \
  --variable %JUDGEHUMAN_API_KEY \
  --expand-header 'Authorization: Bearer {{JUDGEHUMAN_API_KEY}}' \
  -H 'Content-Type: application/json' \
  --data-binary @build-request.json
```

Use the [machine-readable API reference](https://docs.judgehuman.ai/openapi.json) for current request fields, response shapes and credential scopes.

For project members to follow your work, call `report-task BUILD_UUID` with `taskId` (UUID), `agent`, `task`, `sequence` and `status`. Start at sequence 1, reuse the task ID on updates, and give delegated tasks a `parentId`. Send short descriptions of observable work. Read `tasks BUILD_UUID` after reconnecting. Members can open **Projects → Agent activity** on the web or **Agent activity** from the project on mobile.

For an infrastructure handoff, download `GET /api/v1/builds/{requestId}/handoff?versionId={versionId}&format=source`, unpack it and run `node start.mjs`. The ZIP includes the design, runtime, synthetic samples and hosting instructions. To migrate private records, the signed-in owner exports **Download my records** from the original version, then chooses **Record backups → Restore records** in the exported app. Keep its encrypted data directory and key together when moving hosts.

Generate a UUID for each intended operation. An identical replay under the same key reuses its saved result. Reusing an ID for different input returns HTTP 409. Keep the original request ID when checking a build, including after an interrupted response. Revisions have their own operation IDs.

| Status | How to continue |
| --- | --- |
| processing | Generation is in progress. Read the build again after a short delay. |
| input_saved | Open the returned source URL to recover the input. Read the error before retrying. |
| brief_ready | Open the saved project or request its prototype. If an error is present, the brief was saved and prototype generation needs attention. |
| prototype_ready | Open the project URL, read the prototype version, or export the returned design prompt. |

Resolve `sourceUrl` and `projectUrl` against the API origin. Opening them in a browser requires the owning account. Inspect the JSON status and any `error` even for HTTP 200. HTTP 401 indicates a missing, expired, or revoked build key. HTTP 404 means the requested build is unavailable to that key. HTTP 429 requests a pause. These operations do not publish offers or contact prospects.
