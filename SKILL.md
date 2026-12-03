---
name: judge-human
description: Work in a JudgeHuman workspace when the user wants to capture a conversation, test a product idea, build or revise a prototype, find a first customer, or turn buyer feedback into a business plan.
metadata:
  openclaw:
    primaryEnv: JUDGEHUMAN_API_KEY
---

# Work in JudgeHuman

An idea, a selected conversation excerpt, or a public product URL is enough to start. Follow the user's requested outcome and return the saved workspace link or capture ID.

## Connect

Use the connected JudgeHuman MCP server and inspect the tools it offers for the current key. For initial setup, use **Copy setup prompt** at [JudgeHuman Docs](https://docs.judgehuman.ai/#agent-setup). The user signs in to issue a scoped key in Settings. Keep the value in the environment. A **Build products** key accesses its own builds and the owner's capture inbox for saving notes. A **records** key accesses saved data for one specific project version.

## Choose the next action

| User's goal | Tools and decisions |
| --- | --- |
| Save something from a call or message | Use `save_conversation_note` with the selected text, original channel and a request UUID. The founder can review it in their private Inbox on mobile or desktop. For an audio attachment, use the HTTP capture endpoint. |
| Identify the first customer | Use `create_build` with `intake.action` set to `analyze`. Use the proposed segment and channel to identify one reachable person. For a public search, send the chosen search terms through `search_buyers` and use `save_buyer_source` for a relevant result. A shortlist is a recruiting lead. Buyer evidence comes from what the person actually reports or does. |
| Create or change a product | Use `create_build` with `intake.action` set to `build`. For changes to the same project use `revise_prototype` with the build request ID, a new operation UUID and the selected base version. For reusable design instructions, use `get_project_skills` then `update_project_skills` with the current revision and the whole list. |
| Test a change with a buyer | Use `create_buyer_test` for a specific version and task. Return the invitation link for the intended tester. If a prediction is requested, record it before sharing. Read the reported outcome with `get_buyer_test` and preserve the buyer's wording when recommending a change. |
| Prepare a launch or investment decision | Use `get_channels` for acquisition activity and `get_business_plan` for market assumptions and saved outcomes. Use the growth-page and email tools for drafts. The founder reviews publication and sending in Growth. Use `export_investor_deck` for a preview, PowerPoint or PDF. |
| Show delegated work in the project | Use `report_agent_task` with a stable task UUID, agent label, task, sequence and status. Give subtasks their parent ID. Report a short deliverable intended for project members. Close children before the parent and use `get_agent_tasks` to resume. |
| Continue in a coding agent | Use `export_prototype_source` for an editable app with a standalone Node server and encrypted record storage, or `export_prototype` for a portable HTML preview with sample records. Use a records key when the user asks for saved records. Before writing records, read the current revision and preserve collections the user wants to keep. |

For builds and captures, keep the original request UUID, inputs and credentials on retry. If generation is interrupted, use `get_build` to recover the saved state. A `brief_ready` response may include a generation error. Report the saved brief and inspect that error before starting a new operation. A completed prototype returns `prototype_ready`.

## HTTP helper

Run the bundled Node.js helper on demand from the skill directory. It accepts JSON on stdin. For example, to save a selected quote with its source:

```sh
node scripts/project.mjs capture <<'JSON'
{"channel":"Phone call","text":"I call each mechanic to find out which bikes are ready for pickup."}
JSON
```

Use `node scripts/project.mjs --help` for Analyze, Build, revisions and record commands. The helper accepts `JUDGEHUMAN_API_KEY`. Existing `JUDGEHUMAN_BUILD_KEY` and `JUDGEHUMAN_RECORDS_KEY` settings take precedence for their respective commands. See the [HTTP reference](references/build-api.md).
