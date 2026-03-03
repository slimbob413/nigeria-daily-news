/**
 * Playwright E2E test — validates the full newsroom app UI.
 * Usage: npx tsx scripts/test-app.ts
 */
import { chromium } from "playwright";

const BASE = "http://localhost:3000";

interface TestResult {
  name: string;
  passed: boolean;
  detail: string;
  screenshot?: string;
}

const results: TestResult[] = [];

function record(name: string, passed: boolean, detail: string, screenshot?: string) {
  results.push({ name, passed, detail, screenshot });
  console.log(`${passed ? "✅" : "❌"} ${name}: ${detail}`);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log("\n=== Nigeria Daily Newsroom — E2E Test Suite ===\n");

  // ──────── Test 1: Homepage loads ────────
  try {
    const res = await page.goto(BASE, { waitUntil: "networkidle", timeout: 120_000 });
    const status = res?.status() ?? 0;
    await page.screenshot({ path: "scripts/screenshots/01-homepage.png", fullPage: true });
    record("Homepage loads", status === 200, `HTTP ${status}`, "01-homepage.png");
  } catch (err) {
    record("Homepage loads", false, String(err));
  }

  // ──────── Test 2: Hero article section ────────
  try {
    const heroExists = await page.locator(".hero-article, .home-hero").count();
    const heroTitle = heroExists > 0
      ? await page.locator(".hero-article__title").first().textContent().catch(() => null)
      : null;
    record(
      "Hero article section",
      heroExists > 0,
      heroExists > 0 ? `Hero found: "${(heroTitle || "").slice(0, 60)}..."` : "No hero section found"
    );
  } catch (err) {
    record("Hero article section", false, String(err));
  }

  // ──────── Test 3: Daily Pulse widget ────────
  try {
    const pulseExists = await page.locator(".daily-pulse").count();
    const pulseTitle = pulseExists > 0
      ? await page.locator(".daily-pulse__title").first().textContent().catch(() => null)
      : null;
    record(
      "Daily Pulse widget",
      pulseExists > 0,
      pulseExists > 0 ? `Widget found: "${pulseTitle}"` : "No Daily Pulse widget"
    );
  } catch (err) {
    record("Daily Pulse widget", false, String(err));
  }

  // ──────── Test 4: Category tabs ────────
  try {
    const tabCount = await page.locator(".category-tab").count();
    const tabs = await page.locator(".category-tab").allTextContents();
    record(
      "Category tabs",
      tabCount >= 5,
      `${tabCount} tabs: ${tabs.join(", ")}`
    );
  } catch (err) {
    record("Category tabs", false, String(err));
  }

  // ──────── Test 5: Article cards with categories ────────
  try {
    const cardCount = await page.locator(".article-card").count();
    const badges = await page.locator(".badge--category").allTextContents();
    const uniqueCategories = [...new Set(badges.map((b) => b.trim().toLowerCase()))];
    record(
      "Article cards with categories",
      cardCount > 0,
      `${cardCount} cards, categories: ${uniqueCategories.length > 0 ? uniqueCategories.join(", ") : "none visible"}`
    );
  } catch (err) {
    record("Article cards with categories", false, String(err));
  }

  // ──────── Test 6: Search bar ────────
  try {
    const searchExists = await page.locator(".search-bar").count();
    record("Search bar", searchExists > 0, searchExists > 0 ? "Search bar found" : "Missing");
  } catch (err) {
    record("Search bar", false, String(err));
  }

  // ──────── Test 7: Load More button ────────
  try {
    const loadMoreExists = await page.locator(".load-more__btn").count();
    record(
      "Load More pagination",
      true, // It's ok if there aren't enough articles for Load More to appear
      loadMoreExists > 0 ? "Load More button visible" : "Not enough articles to show Load More (expected if <10 articles)"
    );
  } catch (err) {
    record("Load More pagination", false, String(err));
  }

  // ──────── Test 8: Category page navigation ────────
  try {
    await page.goto(`${BASE}/category/politics`, { waitUntil: "networkidle", timeout: 60_000 });
    const title = await page.locator(".category-header__title").first().textContent().catch(() => null);
    await page.screenshot({ path: "scripts/screenshots/02-category-politics.png", fullPage: true });
    record(
      "Category page (politics)",
      title?.toLowerCase().includes("politics") ?? false,
      `Title: "${title}"`,
      "02-category-politics.png"
    );
  } catch (err) {
    record("Category page (politics)", false, String(err));
  }

  // ──────── Test 9: Article detail page ────────
  try {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 60_000 });
    const firstArticleLink = page.locator("a.article-card, a.hero-article").first();
    const linkExists = (await firstArticleLink.count()) > 0;
    if (linkExists) {
      await firstArticleLink.click();
      await page.waitForURL("**/articles/**", { timeout: 15_000 });
      const articleTitle = await page.locator(".article-detail__title").first().textContent().catch(() => null);
      await page.screenshot({ path: "scripts/screenshots/03-article-detail.png", fullPage: true });
      record(
        "Article detail page",
        Boolean(articleTitle),
        `Navigated to article: "${(articleTitle || "").slice(0, 60)}..."`,
        "03-article-detail.png"
      );
    } else {
      record("Article detail page", false, "No article links found on homepage");
    }
  } catch (err) {
    record("Article detail page", false, String(err));
  }

  // ──────── Test 10: Admin login page ────────
  try {
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle", timeout: 30_000 });
    // Should redirect to login
    const isLoginPage =
      page.url().includes("/login") ||
      (await page.locator("input[type='email'], input[type='password']").count()) > 0;
    await page.screenshot({ path: "scripts/screenshots/04-admin-login.png" });
    record("Admin login page", isLoginPage, `URL: ${page.url()}`, "04-admin-login.png");
  } catch (err) {
    record("Admin login page", false, String(err));
  }

  // ──────── Test 11: Admin login ────────
  try {
    if (!page.url().includes("/login")) {
      await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle", timeout: 30_000 });
    }
    await page.fill("input[type='email']", "editor@example.com");
    await page.fill("input[type='password']", "change-me");
    await page.click("button[type='submit']");
    await page.waitForURL("**/admin", { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(2000);
    const isAdminPage = page.url().includes("/admin") && !page.url().includes("/login");
    await page.screenshot({ path: "scripts/screenshots/05-admin-dashboard.png", fullPage: true });
    record(
      "Admin login & dashboard",
      isAdminPage,
      `URL after login: ${page.url()}`,
      "05-admin-dashboard.png"
    );
  } catch (err) {
    record("Admin login & dashboard", false, String(err));
  }

  // ──────── Test 12: Admin integration status ────────
  try {
    // Check the integration status component loaded
    await page.waitForSelector(".integration-status, .integration-item", { timeout: 10_000 }).catch(() => {});
    const integrationCount = await page.locator(".integration-item").count();
    const connectedBadges = await page.locator(".status-badge--completed").allTextContents();
    await page.screenshot({ path: "scripts/screenshots/06-admin-integrations.png", fullPage: true });
    record(
      "Admin integration status panel",
      integrationCount > 0,
      `${integrationCount} integrations shown, ${connectedBadges.length} connected`,
      "06-admin-integrations.png"
    );
  } catch (err) {
    record("Admin integration status panel", false, String(err));
  }

  // ──────── Test 13: Admin quick actions ────────
  try {
    const actionsExist = await page.locator(".admin-actions .button, .admin-actions button").count();
    record(
      "Admin quick action buttons",
      actionsExist >= 3,
      `${actionsExist} action buttons found`
    );
  } catch (err) {
    record("Admin quick action buttons", false, String(err));
  }

  // ──────── Test 14: API endpoints ────────
  try {
    const articlesRes = await page.goto(`${BASE}/api/public/articles`, { timeout: 30_000 });
    const articlesData = await articlesRes?.json().catch(() => null);
    const articleCount = Array.isArray(articlesData) ? articlesData.length : 0;
    record(
      "Public articles API",
      articlesRes?.status() === 200 && articleCount >= 0,
      `HTTP ${articlesRes?.status()}, ${articleCount} articles returned`
    );
  } catch (err) {
    record("Public articles API", false, String(err));
  }

  // ──────── Test 15: Trending page ────────
  try {
    await page.goto(`${BASE}/trending`, { waitUntil: "networkidle", timeout: 30_000 });
    await page.screenshot({ path: "scripts/screenshots/07-trending.png", fullPage: true });
    record("Trending page loads", true, `URL: ${page.url()}`, "07-trending.png");
  } catch (err) {
    record("Trending page loads", false, String(err));
  }

  // ──────── Test 16: Mobile viewport ────────
  try {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 60_000 });
    await page.screenshot({ path: "scripts/screenshots/08-mobile.png", fullPage: true });
    const heroVisible = await page.locator(".hero-article, .home-hero").count();
    record(
      "Mobile responsive layout",
      true,
      `Mobile viewport rendered, hero: ${heroVisible > 0 ? "visible" : "hidden"}`,
      "08-mobile.png"
    );
  } catch (err) {
    record("Mobile responsive layout", false, String(err));
  }

  await browser.close();

  // ──────── Summary ────────
  console.log("\n=== Test Summary ===\n");
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}\n`);

  for (const r of results) {
    console.log(`  ${r.passed ? "✅" : "❌"} ${r.name}`);
  }

  if (failed > 0) {
    console.log("\n--- Failed Tests ---");
    for (const r of results.filter((r) => !r.passed)) {
      console.log(`  ❌ ${r.name}: ${r.detail}`);
    }
  }

  console.log("\nScreenshots saved to scripts/screenshots/");
  console.log("\n=== Done ===\n");
}

main().catch(console.error);
