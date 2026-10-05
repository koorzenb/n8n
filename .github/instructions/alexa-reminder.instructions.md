---
applyTo: "alexa-reminder/**/*.json,alexa-reminder/**/*.md,alexa-reminder/**/*.yml,alexa-reminder/**/*.yaml,alexa-reminder/alexa-reminder-svc/**/*.js,alexa-reminder/alexa-reminder-svc/package.json,alexa-reminder/alexa-reminder-svc/Dockerfile"
---

# alexa-reminder project instructions

- Keep edits scoped to `alexa-reminder/`.
- Preserve the integration contract between n8n workflow, Docker Compose, and Alexa reminder service.
- Read runtime configuration from environment variables; do not hard-code secrets.
- Preserve service behavior and validate input/error handling when changing service code.
- Avoid unrelated dependency upgrades unless explicitly requested.
