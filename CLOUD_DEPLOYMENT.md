# Permanent Chromebook deployment

## Compact non-academic activities — December 9, 2026

Choice 1 and Choice 2 share one row on computer screens, with compact activity
buttons. Small screens stack the choices to keep labels and controls readable.
This styling change preserves all activity choices, timers, earnings, and history.

## Non-academic activity labels — December 9, 2026

Daily Plan now uses a checklist icon. The former Music Choice headings are
Non-academic activities, with Choice 1 and Choice 2 retained. Tracker entries,
earnings reports, and new timer labels use the same wording. Activity IDs,
completion records, earnings, and stored history are unchanged.

## Daily homework progress — December 8, 2026

Daily percentages, homework completion marks, and the completed-day count now
use only that day's required homework. Music, sports, and other optional practice
remain in their separate tracker and no longer inflate daily percentages. The
change is presentation-only: existing quest unlock rules, stored completions,
earnings, and history are unchanged. No database migration is required.

## Reward Vault removal — December 8, 2026

The unused Reward Vault page, Rewards menu item, and Friday reward links and
counts were removed at the user's request. Homework, optional practice, money
earnings, and saved history are unchanged. Existing reward records and server
controls remain intact; an already-started reward session can finish and returns
to Home. This release requires no database migration or hosting changes.

## Weekly Payments page removal — December 8, 2026

The Weekly Payments page, its navigation item, and the payment section inside
Parent controls were removed at the user's request. Monthly earnings, the week
picker, and archived activity records remain available. Existing payment data,
storage, and API authorization are unchanged. This release requires no database
migration or changes to hosting access.

## Public entry page

The student site at `https://saoirsequest.meghangames.com` serves the built app and allows shared homework and earnings access without Google sign-in. Anyone with its address can record student work. The separate `/parent/` entrance opens the existing IAP-protected Cloud Run app. Calendar events are shown on the protected family site.

1. Create a dedicated service account in the Saoirse project for the student gateway. Grant it IAP-secured Web App User on this Cloud Run service only. It needs no Firestore, Secret Manager, parent, or project-wide roles.
2. Set `HOMEWORK_PUBLIC_GATEWAY_EMAIL` to that service account email on the existing Cloud Run service. Keep the family allowlist and IAP enabled. Deploy the backend before updating the Worker.
3. Store that service account's JSON credential as the Cloudflare Worker secret `IAP_GATEWAY_CREDENTIAL` using `wrangler secret put IAP_GATEWAY_CREDENTIAL --config site/wrangler.jsonc`. Keep the credential out of the repository.
4. Run `npm run build`, then `wrangler deploy --config site/wrangler.jsonc`. In a signed-out browser, verify homework, the week picker, and earnings. Verify Parent opens Google sign-in and calendar event details appear only at the family entrance.

## Private app

The production app runs as one request-billed Cloud Run instance protected by
direct Identity-Aware Proxy (IAP). Only explicitly granted Google accounts can
open the site. The service scales to zero when idle.

Durable data uses Firestore document `homework_state/saoirse`. The server keeps
the existing SQLite behavior in its ephemeral filesystem, checkpoints it, gzip
compresses it, and commits a new Firestore revision before completing each API
response. Cloud Run must remain limited to one instance to preserve the
single-writer guarantee. If overlapping instances conflict during replacement,
the losing request returns an error rather than overwriting confirmed progress.
On the next authenticated request, that instance reloads the latest cloud snapshot;
the user can reconnect and retry the failed action. Requests already in flight
against the old snapshot cannot write to or confirm the replacement snapshot.
Recovery does not replay unconfirmed reward or timer operations automatically.

The Google Calendar OAuth client ID and client secret are Cloud Run environment
secrets. The refresh token is stored separately in Secret Manager and is never
included in the container image, Firestore document, logs, or source control.

Required production settings:

- `HOMEWORK_DEPLOYMENT_MODE=google-iap`
- `HOMEWORK_ACCESS_AUDIENCE=/projects/417461782805/locations/us-west1/services/saoirse-homework`
- `HOMEWORK_ACCESS_EMAILS=meghan.oreillygreen@gmail.com,saoirse.rafferty@gmail.com`
- `HOMEWORK_PARENT_EMAILS=meghan.oreillygreen@gmail.com`

- `GOOGLE_CLOUD_PROJECT=saoirse-homework`
- `HOMEWORK_PERSISTENCE=firestore`
- `HOMEWORK_FIRESTORE_DOCUMENT=homework_state/saoirse`
- `HOMEWORK_DATA_DIR=/tmp/saoirse-homework`
- `HOMEWORK_CALENDAR_TOKEN_SECRET=saoirse-calendar-refresh-token`
- `HOMEWORK_PUBLIC_ORIGIN=https://<cloud-run-hostname>`
- `HOMEWORK_CALENDAR_ACCOUNT_EMAIL=<authorized account>`
- `HOMEWORK_CALENDAR_ID=primary`
- `HOMEWORK_TIME_ZONE=America/Los_Angeles`
- `HOMEWORK_SECURITY_MODE=preview`

Deployment invariants:

- IAP is enabled directly on the Cloud Run service.
- Unauthenticated Cloud Run invocation is disabled.
- IAP access is granted only to the intended family Google accounts.
- Minimum instances is zero; maximum instances is one.
- Request-based billing is used.
- The runtime service account has only Firestore user, Secret Manager accessor,
  and Secret Manager version-adder permissions.
- Calendar uses only `calendar.events.readonly` plus basic account identity.

Cloud Parent controls use the cryptographically verified Google IAP identity on
every request. Only the configured parent account receives the parent role.
Use separate Chrome profiles for parent and child; the signed-in parent profile
has parent access without a macOS guardian.

All hosted homework and drill timers count in the background in Google IAP mode,
including timers saved before this release. Keep the homework tab open; switching
tabs, windows, or app screens does not pause them. Delayed heartbeats catch up to
the current phase limit. Pause explicitly for breaks or device sleep: elapsed
time can count while the browser is suspended. A server restart still pauses
timers without charging downtime. Du Chinese pauses between its reading and
flashcard phases so the learner can switch activities. Managed local installs
retain their verification rules. No database schema changes are required.

Temporary owner-approved **Skip timer** completes an activity and awards its
normal credit once, recording `temporary-skip` rather than verified time.
Skipping a reward consumes its remaining time. Remove this bypass when the
owner requests normal timer enforcement again.

Calendar OAuth publishing was confirmed **In production** in the Google Cloud
console on October 8, 2026, after owner approval. This did not change homework
IAP access or Calendar scopes. Fresh authorization and uploading the replacement
token to Secret Manager remain pending. Tokens issued in Testing expire after
seven days; publishing alone does not establish that the deployed Calendar token
has been replaced.

## Reward decision and follow-up — October 8, 2026

Owner decision: use honor-system YouTube rewards for now. This release
uses self-timed rewards in Google IAP mode, without requiring the local Chrome
extension. Use now starts the timer; Open YouTube launches another tab. Keep the
homework tab open and pause manually for breaks/ads. The app shows an end-of-time
reminder but does not monitor playback or block YouTube. Unused time is retained
when ending a session. Pause before closing the tab or putting the device to sleep;
background gaps can count toward the current timer. Restart recovery does not
spend downtime. Managed local installs
keep their existing verified-playback behavior.

**Deferred until the live app is complete:** implement computer/website blocking
and enforced reward limits. First agree on Chromebook management/extension
requirements and parent recovery controls; assess other tabs, sleep, offline use,
and bypasses on a real Chromebook. Do not treat this note as authorization to
install device management or change account/security settings now.

Release readiness: cloud saves now retry after a temporary Firestore failure,
while preserving revision-conflict protection. Daily self-checks require an
online confirmation: a failed request leaves the previous checkmark unchanged,
and Retry reloads confirmed server progress rather than overwriting it with a
stale browser snapshot. The status area distinguishes saving, saved, and offline.
Browser-backup failures are reported without breaking online saving. No database
schema changes are included, and no production credits or completion records
were changed during testing.

Validation: 177 tests passed, TypeScript/production build passed, and an isolated
browser preview verified the reward instructions, YouTube link, pause, reload,
resume, credit deduction, and end-of-time reminder with a synthetic credit.
Save-recovery browser checks covered a failure before saving, rejected offline
checkmarks, and recovery after a successful save lost its confirmation. Progress
was retained after reload. Calendar reconnection remains a separate follow-up.
