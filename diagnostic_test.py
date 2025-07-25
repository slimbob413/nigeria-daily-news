#!/usr/bin/env python3
"""
Diagnostic Test - Check what's actually happening with articles
"""

import asyncio
from playwright.async_api import async_playwright

async def diagnose_website():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=False, slow_mo=500)
        context = await browser.new_context(viewport={'width': 1280, 'height': 720})
        page = await context.new_page()
        
        # Enable console logging
        page.on("console", lambda msg: print(f"Console: {msg.text}"))
        page.on("pageerror", lambda err: print(f"Error: {err}"))
        
        try:
            print("🔍 Loading website...")
            await page.goto("http://localhost:8006")
            await page.wait_for_load_state('networkidle')
            
            # Wait longer for app initialization
            await page.wait_for_timeout(3000)
            
            print("\n📋 Checking DOM Structure...")
            
            # Check if articlesGrid exists
            articles_grid = await page.query_selector("#articlesGrid")
            print(f"articlesGrid container: {'✅ Found' if articles_grid else '❌ Not found'}")
            
            if articles_grid:
                # Get the innerHTML to see what's inside
                inner_html = await articles_grid.inner_html()
                print(f"articlesGrid innerHTML length: {len(inner_html)} characters")
                
                if len(inner_html) > 100:
                    print(f"Sample content: {inner_html[:200]}...")
                else:
                    print(f"Full content: {inner_html}")
            
            # Check for any news cards
            all_cards = await page.query_selector_all(".news-card")
            print(f"Total .news-card elements: {len(all_cards)}")
            
            # Check visibility of cards
            visible_cards = []
            for i, card in enumerate(all_cards):
                is_visible = await card.is_visible()
                if is_visible:
                    visible_cards.append(i)
            
            print(f"Visible cards: {len(visible_cards)} out of {len(all_cards)}")
            
            # Check for empty state or error messages
            empty_state = await page.query_selector(".no-results, .empty-state, .no-articles")
            print(f"Empty state message: {'✅ Found' if empty_state else '❌ Not found'}")
            
            if empty_state:
                empty_text = await empty_state.inner_text()
                print(f"Empty state text: {empty_text}")
            
            # Check for error messages
            error_message = await page.query_selector("#errorMessage, .error-message")
            print(f"Error message: {'✅ Found' if error_message else '❌ Not found'}")
            
            if error_message:
                error_text = await error_message.inner_text()
                is_error_visible = await error_message.is_visible()
                print(f"Error text: {error_text} (visible: {is_error_visible})")
            
            # Check loading states
            loading_element = await page.query_selector("#articlesLoading, .articles-loading")
            if loading_element:
                is_loading_visible = await loading_element.is_visible()
                print(f"Loading element visible: {is_loading_visible}")
            
            # Take a screenshot
            await page.screenshot(path="diagnostic_screenshot.png", full_page=True)
            print("📸 Screenshot saved: diagnostic_screenshot.png")
            
            # Try to manually trigger article loading
            print("\n🔄 Manually testing article loading...")
            
            # Try clicking "All" to reset and reload
            all_button = await page.query_selector(".nav-link[data-category='all'], .category-btn[data-category='all']")
            if all_button:
                print("Clicking 'All' button...")
                await all_button.click()
                await page.wait_for_timeout(2000)
                
                # Check again
                all_cards_after = await page.query_selector_all(".news-card")
                visible_after = sum(1 for card in all_cards_after if await card.is_visible())
                print(f"After clicking 'All': {visible_after} visible cards out of {len(all_cards_after)}")
            
            # Check if there are any articles in the data by examining JavaScript
            articles_count = await page.evaluate("""
                () => {
                    // Try to access the articles data
                    return window.mockNewsService ? 'service exists' : 'no service';
                }
            """)
            print(f"Mock news service: {articles_count}")
            
        except Exception as e:
            print(f"❌ Diagnostic failed: {str(e)}")
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(diagnose_website())