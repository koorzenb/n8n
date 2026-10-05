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
