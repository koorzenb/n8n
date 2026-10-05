# Email Manager (Gmail lunch emails -> Google Calendar)

This project converts lunch order confirmation emails into all-day Google Calendar events.

See implementation details in [PLAN.md](./PLAN.md) and environment reference values in [.env.example](./.env.example).

## Current scaffold execution mode

The workflow export currently defaults to `simulateExternalCalls: true` in the sample input node. In this mode:

- calendar requests are built and validated
- Gmail label modify payloads are built
- external Google API calls are **not** executed

Set `simulateExternalCalls` to `false` only after wiring and validating the real n8n Google Calendar/Gmail execution nodes in your n8n instance.

The workflow now ends in `Run Result Output`, which provides a normalized final status payload for manual runs and troubleshooting.

When you are ready to execute real Calendar API calls, configure the `Create Calendar Event API` node credential placeholders:

- `REPLACE_GOOGLE_OAUTH2_CREDENTIAL_ID`
- `REPLACE_GOOGLE_OAUTH2_CREDENTIAL_NAME`

This node uses n8n HTTP Request predefined credential type `googleOAuth2Api`.

When you are ready to execute real Gmail label updates, configure the `Apply Gmail Labels API` node credential placeholders:

- `REPLACE_GMAIL_OAUTH2_CREDENTIAL_ID`
- `REPLACE_GMAIL_OAUTH2_CREDENTIAL_NAME`

This node uses n8n HTTP Request predefined credential type `gmailOAuth2`.

When `simulateExternalCalls` is `false`, the workflow first calls `List Gmail Labels API` to build a live label catalog before generating Gmail modify requests.

## Import + first live-run checklist

Use this checklist before enabling real external calls.

1. Import [lunch-email-to-calendar.workflow.json](./lunch-email-to-calendar.workflow.json) into n8n.
2. Open `Create Calendar Event API` and select the Google Calendar OAuth credential (replace the placeholder credential values in the imported node).
3. Open `List Gmail Labels API` and `Apply Gmail Labels API` and select the Gmail OAuth credential (replace placeholder credential values in both nodes).
4. In `Sample Input`, keep `simulateExternalCalls: true` for an initial dry run.
5. Execute once and confirm `Run Result Output` shows `simulated: true`.
6. Switch `simulateExternalCalls` to `false`.
7. Execute a controlled test message and verify:
   - one all-day calendar event per diner/date row
   - `Run Result Output` shows `labelApplied: true` for non-review success paths
   - Gmail labels were updated as expected
8. Re-run with the same message and verify no duplicate events were created.

### Manual verification cases

Use representative messages and check `Run Result Output` after each run:

- Matching, valid vendor email with 2 meals for same diner on different dates.
- Non-matching sender/subject (should be ignored).
- Malformed or ambiguous date row (should route to review path).
- Duplicate message ID or duplicate entry keys (should not create extra calendar events).

### Interpreting final output

`Run Result Output` includes:

- `status`: workflow outcome (`completed`, `partial-failure`, `review`, `ignored`, etc.)
- `simulated`: whether real Google API calls were skipped
- `labelApplied`: whether a label modify request was applied
- `missingLabels`: labels referenced by commands but not found in Gmail label catalog
- `errorReason`: explicit reason when the run could not apply labels or complete as expected

## Operator quick troubleshooting (node-by-node)

Use this section during manual runs when execution stops or output is unexpected.

### `Plan Run`

Symptoms:
- `status: review` with date or table parsing reasons
- `status: ignored` for messages you expected to process

Actions:
- Confirm sender and subject match the configured filter (`info@nslunch.ca` and `School lunches: Order Confirmation`).
- Confirm the email still contains the expected `Diner | Date | Meal` table shape.
- Check `reviewItems` details in output to identify the specific row and reason.

### `Create Calendar Event API`

Symptoms:
- Calendar event not created when `simulateExternalCalls` is `false`
- HTTP 401/403/404 errors from Google Calendar API

Actions:
- Re-open the node and verify credential assignment (replace placeholder credential values).
- Verify the calendar credential account has access to `koorzenfamilie@gmail.com`.
- Confirm request payload exists in upstream `Build Calendar Request` output (`calendarRequest.calendarId`, `body.summary`, `body.start.date`, `body.end.date`).
- Check `Normalize Calendar API Error` output for structured API error context when requests fail.

### `List Gmail Labels API`

Symptoms:
- Downstream output indicates missing labels unexpectedly
- HTTP auth/scope failures

Actions:
- Verify Gmail credential is connected and valid.
- Confirm Gmail scope includes `gmail.modify`.
- Re-run once to refresh label catalog after creating/renaming labels in Gmail.
- If the API call fails, the workflow falls back through `Fallback Gmail Label Catalog On API Error`; inspect that node output for error details.

### `Apply Gmail Labels API`

Symptoms:
- `labelApplied: false` with non-empty `missingLabels`
- Label updates do not appear in Gmail

Actions:
- Check `missingLabels` in `Run Result Output`.
- Create missing labels in Gmail (or adjust configured label names).
- Re-run after confirming `List Gmail Labels API` returns those labels.
- If the API call itself fails, inspect `Normalize Gmail Label API Error` for structured error payload.

### `Run Result Output`

Symptoms:
- `status: partial-failure`
- `errorReason` present

Actions:
- Use `status` + `errorReason` as the primary triage signal.
- For calendar-related failures, inspect `Create Calendar Event API` execution data.
- For label-related failures, inspect `List Gmail Labels API` and `Apply Gmail Labels API` execution data.
- Re-run after corrective action; dedupe logic should prevent duplicate event creation for already-successful entries.

## Gmail credential setup (n8n + Google Cloud)

Use this runbook when setting up credentials for a new user.

### Target access model (Option B)

Use the minimum practical Gmail access for this workflow:

- `https://www.googleapis.com/auth/gmail.readonly`
- `https://www.googleapis.com/auth/gmail.modify`

This supports:
- reading matching vendor emails
- updating labels for processed/review handling

## 1) Configure Google Cloud OAuth app

1. Open Google Cloud Console and select the project used by this workflow.
2. Enable APIs:
   - Gmail API
   - Google Calendar API
3. In **OAuth consent screen**:
   - Keep app in **Testing** for personal/small-team use.
   - Add each real user under **Test users** (for example `koorzenb@gmail.com`).
4. In **Clients**, open your OAuth client and set the n8n redirect URI exactly as shown in n8n, for example:
   - `http://localhost:5678/rest/oauth2-credential/callback`
   - or your hosted n8n callback URL equivalent.

## 2) Configure Google Cloud Data access scopes

In **Data access**, include:

- `.../auth/gmail.readonly`
- `.../auth/gmail.modify`

Save changes.

## 3) Configure n8n Gmail credential

1. In n8n, create/edit the Gmail credential.
2. Use the OAuth Client ID/Secret from the same Google Cloud project.
3. Ensure credential scopes match Option B.
4. Click **Sign in with Google**.

### On Google's permission screen

Select only the permissions needed for this workflow:

- `Read, compose and send emails from your Gmail account` (modify-level scope in this flow)
- `See and edit your email labels`

Do not select unrelated or broader options.

## 4) If old/broad scopes still appear

1. Save Google Cloud changes.
2. Re-open and reconnect the n8n credential.
3. If needed, revoke the existing app grant in Google Account Security, then reconnect from n8n.
4. Confirm n8n is using the expected OAuth client and project.

## 5) Common errors

### `Error 403: access_denied` (app not verified / tester issue)

Cause:
- app is in Testing and user is not listed as a test user.

Fix:
- add user under OAuth consent screen **Test users**, then retry sign-in.

### Redirect URI mismatch

Cause:
- callback URI in Google OAuth client does not exactly match n8n.

Fix:
- copy callback URL from n8n credential screen into Google OAuth client redirect URIs.

## Security notes

- Never commit secrets or tokens.
- Keep local `.env` private.
- Re-check granted scopes whenever credentials are recreated.
