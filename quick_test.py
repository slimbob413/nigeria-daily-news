#!/usr/bin/env python3
"""
Quick Testing Suite for Nigeria Daily News Website
Focused tests for immediate feedback
"""

import asyncio
import json
import time
from datetime import datetime
from pathlib import Path
from playwright.async_api import async_playwright
import sys

class QuickWebsiteTester:
    def __init__(self):
        self.base_url = "http://localhost:8004"
        self.timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        self.results = {
            "timestamp": self.timestamp,
            "tests": {},
            "screenshots": [],
            "issues": [],
            "performance": {}
        }
        
    async def test_homepage_basics(self, page):
        """Quick homepage functionality test"""
        print("🏠 Testing Homepage...")
        
        # Navigate and wait
        await page.goto(self.base_url, wait_until="networkidle")
        await page.wait_for_timeout(3000)  # Wait for dynamic content
        
        # Take screenshot
        await page.screenshot(path=f"homepage_test_{self.timestamp}.png", full_page=True)
        self.results["screenshots"].append(f"homepage_test_{self.timestamp}.png")
        
        tests = {}
        
        # Test 1: Hero section
        hero_cards = await page.query_selector_all('#featuredArticles .hero-card')
        tests["hero_cards_loaded"] = len(hero_cards) > 0
        print(f"  📰 Hero cards: {len(hero_cards)} found")
        
        # Test 2: Articles grid
        articles = await page.query_selector_all('#articlesGrid .news-card')
        tests["articles_loaded"] = len(articles) > 0
        print(f"  📄 Articles: {len(articles)} found")
        
        # Test 3: Sidebar most viewed
        most_viewed = await page.query_selector_all('#mostViewedList li')
        tests["sidebar_most_viewed"] = len(most_viewed) > 0
        print(f"  👁️ Most viewed: {len(most_viewed)} found")
        
        # Test 4: Category filtering
        category_btns = await page.query_selector_all('.category-btn')
        tests["category_buttons"] = len(category_btns) > 0
        print(f"  🏷️ Category buttons: {len(category_btns)} found")
        
        # Test politics filter
        if len(category_btns) > 1:
            politics_btn = await page.query_selector('[data-category="politics"]')
            if politics_btn:
                await politics_btn.click()
                await page.wait_for_timeout(1000)
                has_active = await politics_btn.evaluate("el => el.classList.contains('active')")
                tests["category_filtering_works"] = has_active
                print(f"  🔄 Category filtering: {'✅' if has_active else '❌'}")
        
        # Test 5: Footer
        footer = await page.query_selector('#mainFooter')
        tests["footer_present"] = footer is not None
        print(f"  🦶 Footer: {'✅' if footer else '❌'}")
        
        self.results["tests"]["homepage"] = tests
        return tests
    
    async def test_article_page(self, page):
        """Quick article page test"""
        print("\n📰 Testing Article Page...")
        
        # Navigate to article
        await page.goto(f"{self.base_url}/article.html?id=1", wait_until="networkidle")
        await page.wait_for_timeout(2000)
        
        # Take screenshot
        await page.screenshot(path=f"article_test_{self.timestamp}.png", full_page=True)
        self.results["screenshots"].append(f"article_test_{self.timestamp}.png")
        
        tests = {}
        
        # Test article elements
        article_title = await page.query_selector('#articleTitle')
        article_body = await page.query_selector('#articleBody')
        article_image = await page.query_selector('#articleImage')
        breadcrumb = await page.query_selector('.breadcrumb')
        share_buttons = await page.query_selector_all('.share-btn')
        related_articles = await page.query_selector_all('#relatedArticles .related-article')
        
        tests["article_title"] = article_title is not None
        tests["article_body"] = article_body is not None
        tests["article_image"] = article_image is not None
        tests["breadcrumb"] = breadcrumb is not None
        tests["share_buttons"] = len(share_buttons) > 0
        tests["related_articles"] = len(related_articles) > 0
        
        print(f"  📝 Article title: {'✅' if tests['article_title'] else '❌'}")
        print(f"  📄 Article body: {'✅' if tests['article_body'] else '❌'}")
        print(f"  🖼️ Article image: {'✅' if tests['article_image'] else '❌'}")
        print(f"  🍞 Breadcrumb: {'✅' if tests['breadcrumb'] else '❌'}")
        print(f"  📤 Share buttons: {len(share_buttons)} found")
        print(f"  📚 Related articles: {len(related_articles)} found")
        
        self.results["tests"]["article"] = tests
        return tests
    
    async def test_navigation(self, page):
        """Quick navigation test"""
        print("\n🧭 Testing Navigation...")
        
        tests = {}
        
        # Start from homepage
        await page.goto(self.base_url, wait_until="networkidle")
        await page.wait_for_timeout(2000)
        
        # Test homepage to article navigation
        article_links = await page.query_selector_all('#articlesGrid .news-card a')
        if len(article_links) > 0:
            await article_links[0].click()
            await page.wait_for_load_state('networkidle')
            await page.wait_for_timeout(1000)
            
            current_url = page.url
            tests["homepage_to_article"] = 'article.html' in current_url
            print(f"  🏠→📰 Homepage to article: {'✅' if tests['homepage_to_article'] else '❌'}")
            
            # Test back to homepage
            logo_link = await page.query_selector('.header-logo a')
            if logo_link:
                await logo_link.click()
                await page.wait_for_load_state('networkidle')
                await page.wait_for_timeout(1000)
                
                current_url = page.url
                is_homepage = current_url in [f"{self.base_url}/", self.base_url]
                tests["article_to_homepage"] = is_homepage
                print(f"  📰→🏠 Article to homepage: {'✅' if tests['article_to_homepage'] else '❌'}")
        
        self.results["tests"]["navigation"] = tests
        return tests
    
    async def test_mobile_responsive(self, page):
        """Quick mobile responsiveness test"""
        print("\n📱 Testing Mobile Responsiveness...")
        
        # Set mobile viewport
        await page.set_viewport_size({"width": 375, "height": 667})
        await page.goto(self.base_url, wait_until="networkidle")
        await page.wait_for_timeout(2000)
        
        # Take mobile screenshot
        await page.screenshot(path=f"mobile_test_{self.timestamp}.png", full_page=True)
        self.results["screenshots"].append(f"mobile_test_{self.timestamp}.png")
        
        tests = {}
        
        # Test mobile menu
        mobile_toggle = await page.query_selector('#mobileMenuToggle')
        tests["mobile_menu_toggle"] = mobile_toggle is not None
        
        if mobile_toggle:
            is_visible = await mobile_toggle.is_visible()
            tests["mobile_menu_visible"] = is_visible
            
            if is_visible:
                await mobile_toggle.click()
                await page.wait_for_timeout(500)
                
                mobile_menu = await page.query_selector('#mobileMenu')
                menu_visible = await mobile_menu.is_visible() if mobile_menu else False
                tests["mobile_menu_opens"] = menu_visible
                print(f"  📱 Mobile menu: {'✅' if menu_visible else '❌'}")
        
        # Test if desktop nav is hidden
        desktop_nav = await page.query_selector('.header-nav')
        if desktop_nav:
            nav_display = await desktop_nav.evaluate("el => getComputedStyle(el).display")
            tests["desktop_nav_hidden"] = nav_display == 'none'
            print(f"  🖥️ Desktop nav hidden: {'✅' if tests['desktop_nav_hidden'] else '❌'}")
        
        self.results["tests"]["mobile"] = tests
        return tests
    
    async def measure_performance(self, page):
        """Quick performance test"""
        print("\n⚡ Testing Performance...")
        
        # Navigate and measure
        start_time = time.time()
        await page.goto(self.base_url, wait_until="networkidle")
        load_time = (time.time() - start_time) * 1000
        
        # Get browser performance metrics
        performance = await page.evaluate("""
            () => {
                const navigation = performance.getEntriesByType('navigation')[0];
                return {
                    loadTime: navigation.loadEventEnd - navigation.fetchStart,
                    domContentLoaded: navigation.domContentLoadedEventEnd - navigation.fetchStart,
                    firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime || 0,
                    resourceCount: performance.getEntriesByType('resource').length
                };
            }
        """)
        
        self.results["performance"] = {
            "total_load_time_ms": performance["loadTime"],
            "dom_content_loaded_ms": performance["domContentLoaded"],
            "first_paint_ms": performance["firstPaint"],
            "resource_count": performance["resourceCount"],
            "measured_load_time_ms": load_time
        }
        
        print(f"  ⏱️ Load time: {performance['loadTime']:.0f}ms")
        print(f"  🎨 First paint: {performance['firstPaint']:.0f}ms")
        print(f"  📦 Resources: {performance['resourceCount']}")
        
        # Performance benchmarks
        benchmarks = {
            "load_under_3s": performance["loadTime"] < 3000,
            "first_paint_under_1s": performance["firstPaint"] < 1000,
            "resource_count_reasonable": performance["resourceCount"] < 50
        }
        
        self.results["performance"]["benchmarks"] = benchmarks
        return benchmarks
    
    async def run_tests(self):
        """Run all quick tests"""
        print("🚀 Starting Quick Website Tests")
        print(f"Base URL: {self.base_url}")
        
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            page = await browser.new_page()
            
            try:
                # Run tests
                homepage_tests = await self.test_homepage_basics(page)
                article_tests = await self.test_article_page(page) 
                navigation_tests = await self.test_navigation(page)
                mobile_tests = await self.test_mobile_responsive(page)
                performance_tests = await self.measure_performance(page)
                
                # Summary
                total_tests = sum(len(test_group) for test_group in [
                    homepage_tests, article_tests, navigation_tests, mobile_tests
                ])
                passed_tests = sum(sum(test_group.values()) for test_group in [
                    homepage_tests, article_tests, navigation_tests, mobile_tests
                ])
                
                print(f"\n📊 Test Summary:")
                print(f"  Total tests: {total_tests}")
                print(f"  Passed: {passed_tests}")
                print(f"  Failed: {total_tests - passed_tests}")
                print(f"  Success rate: {(passed_tests/total_tests*100):.1f}%")
                
                # Save results
                with open(f"quick_test_results_{self.timestamp}.json", 'w') as f:
                    json.dump(self.results, f, indent=2)
                
                print(f"\n📄 Results saved to: quick_test_results_{self.timestamp}.json")
                print(f"📸 Screenshots: {', '.join(self.results['screenshots'])}")
                
            except Exception as e:
                print(f"❌ Test error: {e}")
            finally:
                await browser.close()

async def main():
    tester = QuickWebsiteTester()
    await tester.run_tests()

if __name__ == "__main__":
    asyncio.run(main())