# JudgeHuman

Analyze an idea or a public product page and build an editable prototype that runs on your own server in a private JudgeHuman workspace. Founders can take the project into customer discovery, market sizing, and investor presentations.

Install the skill with `npx skills add appmeee/judge-human`. Sign in to JudgeHuman Settings, issue a scoped key and set `JUDGEHUMAN_API_KEY` in your terminal. In Claude Code or Codex, use **Copy setup prompt** in [JudgeHuman Docs](https://docs.judgehuman.ai/#agent-setup) to connect the Streamable HTTP MCP server.

The [skill instructions](SKILL.md) cover private capture, project skills, prototypes, buyer tests, growth campaigns and investor decks. Open [the current OpenAPI document](https://docs.judgehuman.ai/openapi.json) for the versioned REST contract. The [HTTP helper](references/build-api.md) runs on demand with Node.js 20 or later. To target a local development server, set `JUDGEHUMAN_BASE_URL=http://localhost:3107`.
