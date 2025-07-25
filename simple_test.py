#!/usr/bin/env python3
"""
Simple test to verify the fix
"""

import asyncio
from playwright.async_api import async_playwright

async def simple_test():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=False, slow_mo=500)
        context = await browser.new_context(viewport={'width': 1280, 'height': 720})
        page = await context.new_page()
        
        try:
            print("🔧 Testing fix...")
            await page.goto("http://localhost:8006")
            await page.wait_for_load_state('networkidle')
            await page.wait_for_timeout(3000)
            
            # Count news cards
            news_cards = await page.query_selector_all(".news-card")
            print(f"Found {len(news_cards)} .news-card elements")
            
            # Count visible ones
            visible_count = 0
            for card in news_cards:
                if await card.is_visible():
                    visible_count += 1
            
            print(f"Visible cards: {visible_count}")
            
            if visible_count > 0:
                print("✅ SUCCESS: Fix worked!")
                
                # Quick navigation test
                politics_link = await page.query_selector(".nav-link[data-category='politics']")
                if politics_link:
                    await politics_link.click()
                    await page.wait_for_timeout(1500)
                    print("✅ Navigation clicked successfully")
                
            else:
                print("❌ Still no articles visible")
            
            await page.screenshot(path="simple_test.png")
            print("📸 Screenshot: simple_test.png")
            
        except Exception as e:
            print(f"❌ Error: {e}")
        finally:
            await browser.close()

asyncio.run(simple_test())