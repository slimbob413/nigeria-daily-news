/**
 * Playwright script to register on ElevenLabs (check ToS, dismiss cookies) and sign in.
 * Usage: npx tsx scripts/register-elevenlabs.ts
 */
import { chromium } from "playwright";

const EMAIL = "ostranderrich45@gmail.com";
const PASSWORD = "OstranderRich45!@#2025";

async function main() {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 500,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();

  try {
    // Step 1: Go to sign-up page
    console.log("[1] Navigating to ElevenLabs sign-up...");
    await page.goto("https://elevenlabs.io/sign-up", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);

    // Step 2: Dismiss cookie banner first
    console.log("[2] Dismissing cookie banner...");
    const acceptCookies = page.locator('button:has-text("ACCEPT ALL COOKIES"), button:has-text("Accept All Cookies")').first();
    if (await acceptCookies.isVisible({ timeout: 3000 }).catch(() => false)) {
      await acceptCookies.click();
      await page.waitForTimeout(1000);
      console.log("    Cookies dismissed");
    }

    // Step 3: Fill email
    console.log("[3] Filling email...");
    const emailField = page.locator('input[type="email"], input[name="email"]').first();
    await emailField.waitFor({ timeout: 10000 });
    await emailField.fill(EMAIL);

    // Step 4: Fill password
    console.log("[4] Filling password...");
    const passField = page.locator('input[type="password"]').first();
    await passField.waitFor({ timeout: 5000 });
    await passField.fill(PASSWORD);

    // Step 5: Check the ToS checkbox
    console.log("[5] Checking Terms of Service checkbox...");
    const tosCheckbox = page.locator('input[type="checkbox"]').first();
    if (await tosCheckbox.isVisible({ timeout: 3000 }).catch(() => false)) {
      await tosCheckbox.check({ force: true });
      await page.waitForTimeout(500);
      console.log("    ToS checked");
    } else {
      // Try clicking the label or surrounding area
      const tosLabel = page.locator('label:has-text("Terms"), label:has-text("agree"), text=I agree').first();
      if (await tosLabel.isVisible({ timeout: 2000 }).catch(() => false)) {
        await tosLabel.click();
        console.log("    ToS label clicked");
      }
    }

    await page.screenshot({ path: "scripts/elevenlabs-before-submit.png" });

    // Step 6: Click Sign up
    console.log("[6] Clicking Sign up...");
    const signUpBtn = page.locator('button:has-text("Sign up")').first();
    await signUpBtn.waitFor({ timeout: 5000 });
    await signUpBtn.click();
    console.log("    Sign up clicked, waiting...");
    await page.waitForTimeout(8000);
    await page.screenshot({ path: "scripts/elevenlabs-after-signup.png" });

    // Check what happened
    const currentUrl = page.url();
    const bodyText = await page.textContent("body").catch(() => "");
    console.log(`[7] Current URL: ${currentUrl}`);

    if (bodyText?.includes("verify") || bodyText?.includes("check your email") || bodyText?.includes("confirmation")) {
      console.log("    EMAIL VERIFICATION REQUIRED! Check ostranderrich45@gmail.com");
    } else if (bodyText?.includes("already") || bodyText?.includes("exists") || bodyText?.includes("Welcome back")) {
      console.log("    Account may already exist. Trying sign-in...");

      // Navigate to sign-in
      await page.goto("https://elevenlabs.io/sign-in", { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(2000);

      const emailField2 = page.locator('input[type="email"], input[name="email"]').first();
      await emailField2.fill(EMAIL);
      const passField2 = page.locator('input[type="password"]').first();
      await passField2.fill(PASSWORD);

      const signInBtn = page.locator('button:has-text("Sign in")').first();
      await signInBtn.click();
      await page.waitForTimeout(5000);
      await page.screenshot({ path: "scripts/elevenlabs-signin-attempt.png" });
    }

    // Try navigating to dashboard/API keys regardless
    console.log("[8] Trying to navigate to API keys...");
    await page.goto("https://elevenlabs.io/app/settings/api-keys", {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    }).catch(() => {});
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "scripts/elevenlabs-final-state.png" });

    // Try to find API key
    const pageText = await page.textContent("body").catch(() => "");
    const keyMatch = pageText?.match(/sk_[a-zA-Z0-9]{20,}/);
    if (keyMatch) {
      console.log(`\n===== ELEVENLABS_API_KEY=${keyMatch[0]} =====\n`);
    } else {
      console.log("[9] Could not find API key. Check screenshots.");
    }

    console.log("\nBrowser closing in 60 seconds...");
    await page.waitForTimeout(60000);

  } catch (err) {
    console.error("Error:", err);
    await page.screenshot({ path: "scripts/elevenlabs-error.png" }).catch(() => {});
  } finally {
    await browser.close();
  }
}

main().catch(console.error);
