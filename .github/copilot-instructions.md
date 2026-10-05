# GitHub Copilot repository instructions

This repository contains multiple independent n8n automation projects. Treat each top-level project as its own unit of work and keep changes scoped to the project being edited.

## Repository scope

- This is **not** the n8n application source repository.
- Follow the README/plan/docs in the specific project folder you are changing.
- Avoid cross-project edits unless the request explicitly requires shared behavior.

## Low-usage defaults

- Follow [.github/instructions/copilot-low-usage-playbook.md](./instructions/copilot-low-usage-playbook.md) for prompt and execution style.
- Prefer normal chat for single-file or small-scope work; use agent mode only when work clearly spans 3 or more files or needs repeated search/edit/validate loops.
- Keep responses concise by default and include only the minimum context needed to complete the current task.
- If a request grows beyond 6 steps or requires broad refactoring, stop and ask before continuing.

## Safety and secrets

- Never commit secrets, tokens, cookies, private keys, or `.env` values.
- Use placeholders in examples and docs.
- Do not trigger external side effects (messages, reminders, API writes) unless explicitly requested.
- Do not import/activate/execute workflows in shared or production n8n instances unless explicitly requested.

## Working with n8n exports

- Treat workflow exports as n8n JSON documents and preserve their structure unless the task requires changes.
- Keep node names, IDs, connections, and version fields stable when possible.
- Prefer explicit transformations and clear success/failure paths.
- Preserve item pairing/cardinality across node mappings.

## Supporting service/config files

- Keep Docker Compose, Dockerfiles, and service code aligned with project docs.
- Do not perform unrelated dependency/image upgrades.
- Preserve existing API contracts and validate external input.

## Verification

- Run focused checks relevant to changed files.
- A JSON parse confirms syntax only; it does not prove workflow import/runtime behavior.
- State verification limits clearly when runtime validation is not performed.
