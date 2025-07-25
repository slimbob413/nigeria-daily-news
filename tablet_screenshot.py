#!/usr/bin/env python3
"""
Quick tablet screenshot capture for Nigeria Daily News
"""

import asyncio
from playwright.async_api import async_playwright
from datetime import datetime

async def capture_tablet_screenshot():
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 768, "height": 1024})
        page = await context.new_page()
        
        try:
            # Homepage tablet
            await page.goto("http://localhost:8004", wait_until="networkidle")
            await page.wait_for_timeout(3000)
            
            tablet_home_ss = f"final_tablet_homepage_{timestamp}.png"
            await page.screenshot(path=tablet_home_ss, full_page=True)
            print(f"📱 Tablet homepage screenshot: {tablet_home_ss}")
            
            # Article page tablet
            await page.goto("http://localhost:8004/article.html?id=1", wait_until="networkidle")
            await page.wait_for_timeout(2000)
            
            tablet_article_ss = f"final_tablet_article_{timestamp}.png"
            await page.screenshot(path=tablet_article_ss, full_page=True)
            print(f"📱 Tablet article screenshot: {tablet_article_ss}")
            
        finally:
            await context.close()
            await browser.close()

if __name__ == "__main__":
    asyncio.run(capture_tablet_screenshot())