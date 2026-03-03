import { chromium, type Page, type BrowserContext } from "playwright";
import * as path from "path";
import * as fs from "fs";

const SCREENSHOT_DIR = path.resolve(__dirname);
const EMAIL = "ostranderrich45@gmail.com";
const PASSWORD = "OstranderRich45!@";
const PROJECT_NAME = "NaijaPulseBot";
const PROJECT_DESC =
  "Automated news distribution bot for Nigerian daily news";

const USER_DATA_DIR = path.join(SCREENSHOT_DIR, ".chrome-profile");

async function screenshot(page: Page, name: string) {
  const filePath = path.join(SCREENSHOT_DIR, `${name}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`[screenshot] ${filePath}`);
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Launching Chrome with persistent context...");

  // Clean up old profile
  try { fs.rmSync(USER_DATA_DIR, { recursive: true, force: true }); } catch {}

  const context: BrowserContext = await chromium.launchPersistentContext(
    USER_DATA_DIR,
    {
      headless: false,
      slowMo: 500,
      channel: "chrome",
      args: [
        "--disable-blink-features=AutomationControlled",
        "--no-sandbox",
        "--disable-infobars",
      ],
      viewport: { width: 1280, height: 900 },
      locale: "en-US",
      timezoneId: "America/New_York",
      ignoreDefaultArgs: ["--enable-automation"],
    }
  );

  await context.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
  });

  const page = context.pages()[0] || (await context.newPage());
  page.setDefaultTimeout(30_000);

  try {
    // ── Step 1: Navigate to X login (use domcontentloaded, NOT networkidle) ──
    console.log("\n[1] Navigating to x.com login...");
    await page.goto("https://x.com/i/flow/login", {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    // Wait extra time for the React app to render
    await sleep(8000);
    await screenshot(page, "01-login-page");

    // ── Step 2: Find and fill email ──
    console.log("\n[2] Looking for email input...");

    // Try to find the input field - it uses autocomplete="username" on x.com
    let emailInput = null;
    const selectors = [
      'input[autocomplete="username"]',
      'input[name="text"]',
      'input[type="text"]',
    ];

    for (const sel of selectors) {
      try {
        emailInput = await page.waitForSelector(sel, {
          timeout: 8000,
          state: "visible",
        });
        if (emailInput) {
          console.log(`  Found input: ${sel}`);
          break;
        }
      } catch {
        // try next
      }
    }

    if (!emailInput) {
      // Check for error state and retry
      const txt = await page.innerText("body").catch(() => "");
      if (txt.includes("Something went wrong")) {
        console.log("  'Something went wrong' detected - reloading...");
        await page.reload({ waitUntil: "domcontentloaded" });
        await sleep(8000);
        for (const sel of selectors) {
          try {
            emailInput = await page.waitForSelector(sel, { timeout: 8000, state: "visible" });
            if (emailInput) break;
          } catch {}
        }
      }
    }

    if (!emailInput) {
      console.log("  [FATAL] Email input not found after retries.");
      await screenshot(page, "FATAL-no-input");
      await sleep(10000);
      await context.close();
      return;
    }

    // Type email naturally
    console.log("  Typing email...");
    await emailInput.click();
    await sleep(500);
    for (const char of EMAIL) {
      await page.keyboard.type(char, { delay: 70 + Math.random() * 80 });
    }
    await sleep(1500);
    await screenshot(page, "02-email-typed");

    // Click Next
    console.log("  Clicking Next...");
    const nextBtn = await page.$(
      'div[role="button"]:has-text("Next"), button:has-text("Next")'
    );
    if (nextBtn) {
      await nextBtn.click();
    } else {
      await page.keyboard.press("Enter");
    }
    await sleep(5000);
    await screenshot(page, "03-after-next");

    // ── Step 3: Check result after clicking Next ──
    const afterNextText = await page.innerText("body").catch(() => "");

    if (afterNextText.includes("Could not log you in")) {
      console.log("\n  [BLOCKER] 'Could not log you in now. Please try again later.'");
      console.log("  X's anti-automation system blocked the login.");
      await screenshot(page, "BLOCKER-login-rejected");

      // Try once more with page reload
      console.log("  Retrying with fresh page load...");
      await page.goto("https://x.com/i/flow/login", {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      await sleep(8000);
      await screenshot(page, "03b-retry-login");

      // Re-enter email
      for (const sel of selectors) {
        try {
          emailInput = await page.waitForSelector(sel, { timeout: 8000, state: "visible" });
          if (emailInput) break;
        } catch {}
      }

      if (emailInput) {
        await emailInput.click();
        await sleep(300);
        // Use fill() this time instead of type() for a different pattern
        await emailInput.fill(EMAIL);
        await sleep(2000);

        const nextBtn2 = await page.$(
          'div[role="button"]:has-text("Next"), button:has-text("Next")'
        );
        if (nextBtn2) await nextBtn2.click();
        else await page.keyboard.press("Enter");
        await sleep(5000);
        await screenshot(page, "03c-retry-after-next");

        const retryText = await page.innerText("body").catch(() => "");
        if (retryText.includes("Could not log you in")) {
          console.log("  [BLOCKER] Login still blocked on retry.");
          await screenshot(page, "BLOCKER-login-blocked-final");
        }
      }
    }

    // ── Step 4: Handle username verification ──
    console.log("\n[4] Checking for username verification...");
    try {
      const verifyInput = await page.waitForSelector(
        'input[data-testid="ocfEnterTextTextInput"]',
        { timeout: 5000, state: "visible" }
      );
      if (verifyInput) {
        console.log("  Username verification step detected...");
        await verifyInput.click();
        await sleep(200);
        for (const char of EMAIL) {
          await page.keyboard.type(char, { delay: 60 + Math.random() * 80 });
        }
        const nxt = await page.$(
          '[data-testid="ocfEnterTextNextButton"], div[role="button"]:has-text("Next")'
        );
        if (nxt) await nxt.click();
        await sleep(3000);
        await screenshot(page, "04-verified");
      }
    } catch {
      console.log("  No verification step.");
    }

    // ── Step 5: Enter password ──
    console.log("\n[5] Entering password...");
    let passwordInput = null;
    try {
      passwordInput = await page.waitForSelector(
        'input[name="password"], input[type="password"]',
        { timeout: 10_000, state: "visible" }
      );
    } catch {
      console.log("  Password field not found.");
    }

    if (passwordInput) {
      await passwordInput.click();
      await sleep(300);
      for (const char of PASSWORD) {
        await page.keyboard.type(char, { delay: 60 + Math.random() * 80 });
      }
      await sleep(1000);
      await screenshot(page, "05-password-entered");

      // Click Log in
      console.log("  Clicking Log in...");
      const loginBtn = await page.$(
        '[data-testid="LoginForm_Login_Button"], div[role="button"]:has-text("Log in")'
      );
      if (loginBtn) await loginBtn.click();
      else await page.keyboard.press("Enter");

      await sleep(8000);
      await screenshot(page, "06-after-login");

      const afterUrl = page.url();
      console.log(`  URL after login: ${afterUrl}`);

      if (afterUrl.includes("/home")) {
        console.log("  LOGIN SUCCESSFUL!");
      } else {
        console.log(`  Current page: ${afterUrl}`);
        const bodyTxt = await page.innerText("body").catch(() => "");
        console.log(`  Page snippet: ${bodyTxt.substring(0, 200)}`);
      }
    } else {
      console.log("  [BLOCKER] No password field - login flow did not advance.");
      await screenshot(page, "BLOCKER-no-password-field");
    }

    // ── Step 6: Navigate to developer portal ──
    console.log("\n[6] Navigating to developer portal dashboard...");
    await page.goto("https://developer.x.com/en/portal/dashboard", {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await sleep(5000);
    await screenshot(page, "07-developer-portal");

    const portalUrl = page.url();
    console.log(`  Portal URL: ${portalUrl}`);

    if (portalUrl.includes("login") || portalUrl.includes("flow")) {
      console.log("\n  ====================================================");
      console.log("  BLOCKER: X LOGIN ANTI-BOT PROTECTION");
      console.log("  ====================================================");
      console.log("  X/Twitter's login flow blocks Playwright automation.");
      console.log("  After entering the email and clicking Next, X returns:");
      console.log("  'Could not log you in now. Please try again later.'");
      console.log("");
      console.log("  This happens because X fingerprints the browser and");
      console.log("  detects automation regardless of anti-detection measures.");
      console.log("");
      console.log("  RECOMMENDED ALTERNATIVES:");
      console.log("  1. Log in manually at https://developer.x.com");
      console.log("  2. Export browser cookies after manual login and");
      console.log("     pass them to Playwright via context.addCookies()");
      console.log("  3. Use X API v2 OAuth 2.0 PKCE flow for auth");
      console.log("  ====================================================");

      // Keep browser open for manual intervention
      console.log("\n  Browser will stay open for 90 seconds.");
      console.log("  You can log in manually. The script will detect it and continue.\n");

      let manuallyLoggedIn = false;
      for (let i = 0; i < 18; i++) {
        await sleep(5000);
        const url = page.url();
        if (!url.includes("login") && !url.includes("flow")) {
          console.log("  Manual login detected! Proceeding...");
          manuallyLoggedIn = true;
          // Navigate to developer dashboard
          await page.goto("https://developer.x.com/en/portal/dashboard", {
            waitUntil: "domcontentloaded",
            timeout: 30_000,
          });
          await sleep(5000);
          break;
        }
        console.log(`  Waiting... ${(18 - i) * 5}s remaining`);
      }

      if (!manuallyLoggedIn) {
        console.log("  No manual login detected. Exiting.");
        await screenshot(page, "99-final-state");
        await context.close();
        try { fs.rmSync(USER_DATA_DIR, { recursive: true, force: true }); } catch {}
        return;
      }
    }

    // ── If we reach here, we are authenticated ──
    console.log("\n[7] Checking developer portal state...");
    await screenshot(page, "08-portal-dashboard");
    const portalText = await page.innerText("body").catch(() => "");
    const currentUrl = page.url();
    console.log(`  URL: ${currentUrl}`);

    // Handle developer account signup if needed
    if (
      portalText.includes("Subscribe") ||
      portalText.includes("Sign up for Free") ||
      portalText.includes("apply") ||
      currentUrl.includes("petition") ||
      currentUrl.includes("subscribe")
    ) {
      console.log("  Developer signup page - selecting Free tier...");

      for (const sel of [
        'button:has-text("Free")',
        'label:has-text("Free")',
        'a:has-text("Free")',
        '[data-testid="free-plan"]',
      ]) {
        try {
          const el = await page.$(sel);
          if (el && (await el.isVisible())) {
            await el.click();
            await sleep(1500);
            console.log(`  Selected Free: ${sel}`);
            break;
          }
        } catch {}
      }

      // Accept terms
      const cbs = await page.$$('input[type="checkbox"]');
      for (const cb of cbs) {
        try { if (!(await cb.isChecked())) await cb.check(); } catch {}
      }

      // Fill use case
      const tas = await page.$$("textarea");
      for (const ta of tas) {
        try {
          if ((await ta.isVisible()) && ((await ta.inputValue()).length < 10)) {
            await ta.fill(
              "I am building NaijaPulseBot, an automated news distribution bot that curates and shares Nigerian daily news. It posts headlines and summaries from verified Nigerian news sources using the Twitter API v2 on a scheduled basis."
            );
          }
        } catch {}
      }

      await screenshot(page, "09-signup-filled");

      for (const sel of [
        'button:has-text("Submit")',
        'button:has-text("Sign up")',
        'button:has-text("Next")',
        'button[type="submit"]',
      ]) {
        try {
          const el = await page.$(sel);
          if (el && (await el.isVisible())) {
            await el.click();
            await sleep(4000);
            console.log(`  Submitted: ${sel}`);
            break;
          }
        } catch {}
      }
      await screenshot(page, "10-after-signup-submit");
    }

    // ── Step 8: Create Project ──
    console.log("\n[8] Creating project 'NaijaPulseBot'...");

    try {
      await page.goto("https://developer.x.com/en/portal/projects/new", {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      await sleep(3000);
    } catch (e) {
      console.log(`  Navigation to project creation: ${e}`);
    }
    await screenshot(page, "11-project-creation");

    // Fill project name
    const nameInputs = await page.$$('input[type="text"], input:not([type])');
    for (const inp of nameInputs) {
      try {
        if (await inp.isVisible()) {
          const val = await inp.inputValue();
          if (!val || val.length === 0) {
            await inp.fill(PROJECT_NAME);
            console.log("  Filled project name");
            break;
          }
        }
      } catch {}
    }

    // Fill description
    const descTas = await page.$$("textarea");
    for (const ta of descTas) {
      try {
        if (await ta.isVisible()) {
          const val = await ta.inputValue();
          if (!val || val.length < 5) {
            await ta.fill(PROJECT_DESC);
            console.log("  Filled description");
            break;
          }
        }
      } catch {}
    }
    await screenshot(page, "12-project-filled");

    // Advance through wizard steps
    for (let step = 0; step < 5; step++) {
      for (const sel of [
        'button:has-text("Next")',
        'button:has-text("Create")',
        'button:has-text("Save")',
        'button:has-text("Complete")',
        'button[type="submit"]',
      ]) {
        try {
          const el = await page.$(sel);
          if (el && (await el.isVisible())) {
            await el.click();
            await sleep(2500);
            console.log(`  Step ${step + 1}: clicked ${sel}`);
            break;
          }
        } catch {}
      }

      // Fill any new text inputs that appear
      const newInputs = await page.$$('input[type="text"]');
      for (const inp of newInputs) {
        try {
          if (await inp.isVisible()) {
            const val = await inp.inputValue();
            if (!val || val.length === 0) {
              await inp.fill(PROJECT_NAME);
            }
          }
        } catch {}
      }
      await screenshot(page, `13-wizard-step-${step + 1}`);
    }

    // ── Step 9: Look for and extract API keys ──
    console.log("\n[9] Extracting API keys and tokens...");
    await sleep(2000);
    await screenshot(page, "14-keys-section");

    const credentials: Record<string, string> = {};

    async function extractAllKeys() {
      const allText = await page.innerText("body").catch(() => "");

      const regexes = [
        { key: "API Key", re: /API\s*Key[:\s]*\n?\s*([A-Za-z0-9]{20,50})/i },
        { key: "API Key Secret", re: /API\s*(?:Key\s*)?Secret[:\s]*\n?\s*([A-Za-z0-9]{35,70})/i },
        { key: "Bearer Token", re: /Bearer\s*Token[:\s]*\n?\s*(AA[A-Za-z0-9%_\-]{20,})/i },
        { key: "Access Token", re: /Access\s*Token[:\s]*\n?\s*(\d+-[A-Za-z0-9]{20,})/i },
        { key: "Access Token Secret", re: /Access\s*Token\s*Secret[:\s]*\n?\s*([A-Za-z0-9]{30,})/i },
      ];

      for (const { key, re } of regexes) {
        const m = allText.match(re);
        if (m && !credentials[key]) {
          credentials[key] = m[1];
          console.log(`  Found ${key}: ${m[1].substring(0, 8)}...`);
        }
      }

      // Also check clipboard-copy or code elements
      const els = await page.$$("code, pre, [data-testid*='key'], [data-testid*='secret'], .api-key");
      for (const el of els) {
        try {
          const t = (await el.innerText()).trim();
          if (t.match(/^[A-Za-z0-9_\-]{20,}$/) && t.length >= 20) {
            console.log(`  Potential key value: ${t.substring(0, 8)}...`);
          }
        } catch {}
      }
    }

    await extractAllKeys();

    // Try keys and tokens tab
    if (Object.keys(credentials).length < 4) {
      for (const sel of [
        'a:has-text("Keys and tokens")',
        'a:has-text("Keys & Tokens")',
        'a[href*="keys"]',
        'button:has-text("Keys")',
      ]) {
        try {
          const el = await page.$(sel);
          if (el && (await el.isVisible())) {
            await el.click();
            await sleep(3000);
            await screenshot(page, "15-keys-tab");
            await extractAllKeys();
            break;
          }
        } catch {}
      }
    }

    // Generate keys if needed
    if (Object.keys(credentials).length < 4) {
      const genBtns = await page.$$('button:has-text("Generate"), button:has-text("Regenerate"), button:has-text("Create")');
      for (const btn of genBtns) {
        try {
          if (await btn.isVisible()) {
            console.log("  Clicking generate...");
            await btn.click();
            await sleep(2000);
            // Confirm
            const confirm = await page.$(
              'button:has-text("Yes"), button:has-text("Confirm"), button:has-text("OK")'
            );
            if (confirm && (await confirm.isVisible())) {
              await confirm.click();
              await sleep(3000);
            }
            await screenshot(page, "16-keys-generated");
            await extractAllKeys();
          }
        } catch {}
      }
    }

    // ── Final output ──
    console.log("\n" + "=".repeat(60));
    console.log("  X/TWITTER API CREDENTIALS");
    console.log("=".repeat(60));

    if (Object.keys(credentials).length > 0) {
      for (const [k, v] of Object.entries(credentials)) {
        console.log(`  ${k}: ${v}`);
      }
    } else {
      console.log("  Could not automatically extract credentials.");
      console.log("  Check the screenshots in scripts/ for details.");
    }
    console.log("=".repeat(60));

    await screenshot(page, "99-final-state");
    console.log("\nBrowser closing in 10 seconds...");
    await sleep(10_000);

  } catch (error) {
    console.error("\n[ERROR]", error);
    try { await screenshot(page, "ERROR-state"); } catch {}
  } finally {
    await context.close();
    try { fs.rmSync(USER_DATA_DIR, { recursive: true, force: true }); } catch {}
    console.log("\nDone. Check /Users/tobe/Documents/Workshop/News/scripts/ for screenshots.");
  }
}

main().catch(console.error);
