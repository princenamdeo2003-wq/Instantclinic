import { test, expect, type Page, type BrowserContext } from "@playwright/test";

/**
 * Authenticated end-to-end test: a patient and their doctor exchange messages
 * in the appointment chat UI. Requires a confirmed (or completed) appointment
 * between the two test accounts.
 *
 * See tests/e2e/README.md for setup and required env vars.
 */

const PATIENT_EMAIL = required("E2E_PATIENT_EMAIL");
const PATIENT_PASSWORD = required("E2E_PATIENT_PASSWORD");
const DOCTOR_EMAIL = required("E2E_DOCTOR_EMAIL");
const DOCTOR_PASSWORD = required("E2E_DOCTOR_PASSWORD");

function required(name: string): string {
  const v = process.env[name];
  if (!v) {
    // Fail fast at module load with a clear message instead of a cryptic test error.
    throw new Error(`Missing required env var ${name}. See tests/e2e/README.md`);
  }
  return v;
}

async function signIn(page: Page, email: string, password: string, dashboardPath: "/patient" | "/doctor") {
  await page.goto("/auth");
  await page.getByLabel(/email/i).first().fill(email);
  await page.getByLabel(/password/i).first().fill(password);
  await page.getByRole("button", { name: /sign in|log in/i }).first().click();
  await page.waitForURL((url) => url.pathname === dashboardPath || url.pathname.startsWith(dashboardPath), {
    timeout: 20_000,
  });
}

async function openFirstChat(page: Page) {
  const chatButton = page.getByRole("button", { name: /chat/i }).first();
  await expect(chatButton).toBeVisible({ timeout: 15_000 });
  await chatButton.click();
  const input = page.getByPlaceholder(/type a message/i);
  await expect(input).toBeVisible();
  return input;
}

async function sendMessage(page: Page, body: string) {
  const input = await openFirstChat(page);
  await input.fill(body);
  // Send button has an icon only; it is the submit-style button next to the input.
  await page.getByRole("button", { name: /send/i }).click().catch(async () => {
    await input.press("Enter");
  });
  // The optimistic / round-tripped message should appear in the dialog.
  await expect(page.getByText(body, { exact: false })).toBeVisible({ timeout: 15_000 });
}

async function expectMessage(page: Page, body: string) {
  await openFirstChat(page);
  await expect(page.getByText(body, { exact: false })).toBeVisible({ timeout: 20_000 });
}

test.describe("appointment chat (authenticated)", () => {
  test("patient and doctor can exchange messages", async ({ browser }) => {
    const stamp = Date.now();
    const patientMsg = `e2e patient ping ${stamp}`;
    const doctorMsg = `e2e doctor pong ${stamp}`;

    const patientCtx: BrowserContext = await browser.newContext();
    const doctorCtx: BrowserContext = await browser.newContext();
    const patientPage = await patientCtx.newPage();
    const doctorPage = await doctorCtx.newPage();

    try {
      await signIn(patientPage, PATIENT_EMAIL, PATIENT_PASSWORD, "/patient");
      await signIn(doctorPage, DOCTOR_EMAIL, DOCTOR_PASSWORD, "/doctor");

      // Patient sends → doctor receives.
      await sendMessage(patientPage, patientMsg);
      await expectMessage(doctorPage, patientMsg);

      // Doctor replies → patient receives.
      await sendMessage(doctorPage, doctorMsg);
      await expectMessage(patientPage, doctorMsg);
    } finally {
      await patientCtx.close();
      await doctorCtx.close();
    }
  });
});
