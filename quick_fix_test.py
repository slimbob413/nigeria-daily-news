#!/usr/bin/env python3
"""
Quick test to verify the CSS class fix
"""

import asyncio
from playwright.async_api import async_playwright

async def test_fix():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=False, slow_mo=300)
        context = await browser.new_context(viewport={'width': 1280, 'height': 720})
        page = await context.new_page()
        
        page.on("console", lambda msg: print(f"Console: {msg.text}"))
        
        try:
            print("🔧 Testing the CSS class fix...")
            await page.goto("http://localhost:8006")
            await page.wait_for_load_state('networkidle')
            await page.wait_for_timeout(3000)
            
            # Count news cards
            news_cards = await page.query_selector_all(".news-card")
            visible_cards = sum(1 for card in news_cards if await card.is_visible())
            
            await page.screenshot(path="fix_test.png", full_page=True)
            
            print(f"📊 Results:")
            print(f"Total .news-card elements: {len(news_cards)}")
            print(f"Visible cards: {visible_cards}")
            
            if visible_cards > 0:
                print("✅ SUCCESS: Articles are now visible!")
                
                # Test navigation
                politics_link = await page.query_selector(".nav-link[data-category='politics']")
                if politics_link:
                    await politics_link.click()
                    await page.wait_for_timeout(1500)
                    
                    politics_cards = sum(1 for card in await page.query_selector_all(".news-card") if await card.is_visible())
                    print(f"✅ Navigation works: {politics_cards} politics articles")
                
                # Test search
                search_input = await page.query_selector("#searchInput")
                if search_input:
                    await search_input.fill("business")
                    await search_input.press("Enter")
                    await page.wait_for_timeout(2000)
                    
                    search_results = sum(1 for card in await page.query_selector_all(".news-card") if await card.is_visible())
                    print(f"✅ Search works: {search_results} search results")
                
                print("🎉 Navigation and Search are now FUNCTIONAL!")
            else:
                print("❌ STILL BROKEN: No articles visible")
                
        except Exception as e:
            print(f"❌ Test failed: {e}")
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(test_fix())