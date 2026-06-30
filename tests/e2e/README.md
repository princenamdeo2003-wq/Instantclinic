# End-to-end tests

Playwright suite that drives the real app against a running Vite dev server
and the live Lovable Cloud backend. Currently covers the appointment chat
flow (patient ↔ doctor).

## One-time setup

```bash
bunx playwright install chromium
```

## Required test data

You need two real accounts in the backend and at least one appointment
between them in status `confirmed` (or `completed`), because RLS gates chat
participation on that.

1. A **patient** account (signs into `/patient`).
2. A **doctor** account, approved by an admin (signs into `/doctor`).
3. One appointment linking them, status `confirmed`.

The test simply opens the first "Chat" button it finds on each dashboard,
so the test accounts should ideally have **only one** confirmed appointment
to keep the test deterministic.

## Required env vars

| Name | Purpose |
| --- | --- |
| `E2E_PATIENT_EMAIL` / `E2E_PATIENT_PASSWORD` | Patient login |
| `E2E_DOCTOR_EMAIL` / `E2E_DOCTOR_PASSWORD` | Doctor login |
| `E2E_BASE_URL` *(optional)* | Defaults to `http://localhost:8080`. Set to a deployed preview URL to skip the local dev server. |
| `E2E_NO_WEBSERVER` *(optional)* | Set to `1` when `E2E_BASE_URL` already points at a running server (CI against a preview). |

## Run

```bash
bun run test:e2e
```

Reports go to stdout; failure screenshots and traces land under
`test-results/`.

## What it asserts

1. Patient signs in via `/auth`, lands on `/patient`.
2. Doctor signs in via `/auth` in a separate browser context, lands on `/doctor`.
3. Patient opens the chat dialog and sends a uniquely-stamped message; the
   message appears in their own dialog (insert succeeded under RLS).
4. Doctor opens the chat dialog and sees the patient's message (select
   succeeded under RLS, realtime delivered or initial fetch picked it up).
5. Doctor replies; patient sees the reply (return path).

If any step fails, check `test-results/` for the screenshot and trace.
