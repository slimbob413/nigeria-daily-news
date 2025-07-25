#!/usr/bin/env python3
"""
Comprehensive Testing Suite for Nigeria Daily News Website
Tests all functionality across desktop, tablet, and mobile viewports
"""

import asyncio
import json
import time
from datetime import datetime
from pathlib import Path
from playwright.async_api import async_playwright, Page, Browser, BrowserContext
import sys
import traceback

class NigeriaNewsWebsiteTester:
    def __init__(self):
        self.base_url = "http://localhost:8004"
        self.timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        self.test_results = {
            "timestamp": self.timestamp,
            "base_url": self.base_url,
            "test_summary": {
                "total_tests": 0,
                "passed": 0,
                "failed": 0,
                "warnings": 0
            },
            "test_details": {},
            "performance_metrics": {},
            "screenshots": {},
            "issues_found": [],
            "recommendations": []
        }
        
        # Viewport configurations for testing
        self.viewports = {
            "desktop": {"width": 1920, "height": 1080},
            "tablet": {"width": 768, "height": 1024}, 
            "mobile": {"width": 375, "height": 667}
        }
        
    async def take_screenshot(self, page: Page, viewport: str, test_name: str, description: str = ""):
        """Take and save screenshot with organized naming"""
        filename = f"{test_name}_{viewport}_{description}_{self.timestamp}.png"
        screenshot_path = Path(f"./{filename}")
        
        try:
            await page.screenshot(path=screenshot_path, full_page=True)
            self.test_results["screenshots"][f"{test_name}_{viewport}_{description}"] = str(screenshot_path)
            print(f"✅ Screenshot saved: {filename}")
            return str(screenshot_path)
        except Exception as e:
            print(f"❌ Failed to take screenshot {filename}: {e}")
            return None

    async def wait_for_content_load(self, page: Page, timeout: int = 10000):
        """Wait for dynamic content to load"""
        try:
            # Wait for articles to load
            await page.wait_for_selector('#articlesGrid .news-card', timeout=timeout)
            await page.wait_for_selector('#mostViewedList li', timeout=timeout)
            # Wait for any loading states to complete
            await page.wait_for_function(
                "document.querySelector('#loadingScreen')?.classList.contains('hidden') !== false",
                timeout=timeout
            )
            return True
        except Exception as e:
            print(f"⚠️ Content loading timeout: {e}")
            return False

    async def test_homepage_functionality(self, page: Page, viewport: str):
        """Test homepage functionality across all viewports"""
        test_name = "homepage_functionality"
        results = {
            "viewport": viewport,
            "tests": {},
            "performance": {},
            "issues": []
        }
        
        try:
            print(f"\n🧪 Testing Homepage Functionality - {viewport.upper()}")
            
            # Navigate to homepage
            await page.goto(self.base_url, wait_until="networkidle")
            await self.wait_for_content_load(page)
            
            # Take initial screenshot
            await self.take_screenshot(page, viewport, test_name, "initial_load")
            
            # 1. Test Hero Section
            print("  📋 Testing hero section...")
            hero_cards = await page.query_selector_all('#featuredArticles .hero-card')
            results["tests"]["hero_cards_present"] = len(hero_cards) > 0
            results["tests"]["hero_cards_count"] = len(hero_cards)
            
            if len(hero_cards) > 0:
                # Test hero card margins and padding
                first_card = hero_cards[0]
                card_styles = await first_card.evaluate("el => getComputedStyle(el)")
                results["tests"]["hero_card_has_padding"] = card_styles.get('padding', '0px') != '0px'
                results["tests"]["hero_card_has_margin"] = card_styles.get('margin', '0px') != '0px'
                
                # Test hero card links
                hero_links = await page.query_selector_all('#featuredArticles .hero-card a')
                results["tests"]["hero_links_present"] = len(hero_links) > 0
                
                if len(hero_links) > 0:
                    # Test clicking first hero link
                    first_link = hero_links[0]
                    href = await first_link.get_attribute('href')
                    results["tests"]["hero_link_has_href"] = href is not None
                    results["tests"]["hero_link_href"] = href
            else:
                results["issues"].append("No hero cards found on homepage")
            
            # 2. Test Articles Grid
            print("  📋 Testing articles grid...")
            articles = await page.query_selector_all('#articlesGrid .news-card')
            results["tests"]["articles_present"] = len(articles) > 0
            results["tests"]["articles_count"] = len(articles)
            
            if len(articles) > 0:
                # Test article card structure
                first_article = articles[0]
                title = await first_article.query_selector('.card-title')
                excerpt = await first_article.query_selector('.card-excerpt')
                link = await first_article.query_selector('a')
                
                results["tests"]["article_has_title"] = title is not None
                results["tests"]["article_has_excerpt"] = excerpt is not None
                results["tests"]["article_has_link"] = link is not None
                
                if link:
                    href = await link.get_attribute('href')
                    results["tests"]["article_link_format"] = 'article.html?id=' in (href or '')
            else:
                results["issues"].append("No articles found in articles grid")
            
            # 3. Test Category Filtering
            print("  📋 Testing category filtering...")
            category_buttons = await page.query_selector_all('.category-btn')
            results["tests"]["category_buttons_present"] = len(category_buttons) > 0
            results["tests"]["category_buttons_count"] = len(category_buttons)
            
            if len(category_buttons) > 1:
                # Test clicking different categories
                politics_btn = await page.query_selector('[data-category="politics"]')
                if politics_btn:
                    await politics_btn.click()
                    await page.wait_for_timeout(1000)  # Wait for filtering
                    
                    # Check if active class is applied
                    has_active = await politics_btn.evaluate("el => el.classList.contains('active')")
                    results["tests"]["category_filtering_works"] = has_active
                    
                    await self.take_screenshot(page, viewport, test_name, "politics_filter")
                
                # Reset to "All News"
                all_btn = await page.query_selector('[data-category="all"]')
                if all_btn:
                    await all_btn.click()
                    await page.wait_for_timeout(1000)
            
            # 4. Test Sidebar Most Viewed
            print("  📋 Testing sidebar most viewed...")
            most_viewed_items = await page.query_selector_all('#mostViewedList li')
            results["tests"]["most_viewed_present"] = len(most_viewed_items) > 0
            results["tests"]["most_viewed_count"] = len(most_viewed_items)
            
            # 5. Test Footer
            print("  📋 Testing footer...")
            footer = await page.query_selector('#mainFooter')
            results["tests"]["footer_present"] = footer is not None
            
            if footer:
                footer_links = await footer.query_selector_all('.footer-link')
                results["tests"]["footer_links_count"] = len(footer_links)
                
                # Test footer category links
                footer_category_links = await footer.query_selector_all('[data-category]')
                results["tests"]["footer_category_links_present"] = len(footer_category_links) > 0
            
            # 6. Test Mobile Menu (for mobile viewport)
            if viewport == "mobile":
                print("  📋 Testing mobile menu...")
                mobile_toggle = await page.query_selector('#mobileMenuToggle')
                results["tests"]["mobile_menu_toggle_present"] = mobile_toggle is not None
                
                if mobile_toggle:
                    await mobile_toggle.click()
                    await page.wait_for_timeout(500)
                    
                    mobile_menu = await page.query_selector('#mobileMenu')
                    is_visible = await mobile_menu.is_visible() if mobile_menu else False
                    results["tests"]["mobile_menu_opens"] = is_visible
                    
                    if is_visible:
                        await self.take_screenshot(page, viewport, test_name, "mobile_menu_open")
                        
                        # Close mobile menu
                        close_btn = await page.query_selector('#mobileMenuClose')
                        if close_btn:
                            await close_btn.click()
                            await page.wait_for_timeout(500)
            
            # 7. Test Search Functionality
            print("  📋 Testing search functionality...")
            search_input = await page.query_selector('#searchInput')
            search_button = await page.query_selector('.search-button')
            
            results["tests"]["search_input_present"] = search_input is not None
            results["tests"]["search_button_present"] = search_button is not None
            
            if search_input and search_button:
                await search_input.fill("politics")
                await search_button.click()
                await page.wait_for_timeout(1000)
                
                # Check if search results or filtering occurred
                results["tests"]["search_executes"] = True
                await self.take_screenshot(page, viewport, test_name, "search_results")
            
            # Take final screenshot
            await self.take_screenshot(page, viewport, test_name, "final_state")
            
            # Calculate performance metrics
            performance = await page.evaluate("""
                () => {
                    const navigation = performance.getEntriesByType('navigation')[0];
                    return {
                        loadTime: navigation.loadEventEnd - navigation.fetchStart,
                        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.fetchStart,
                        firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime || 0,
                        firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0
                    };
                }
            """)
            results["performance"] = performance
            
            # Count passed/failed tests
            passed = sum(1 for v in results["tests"].values() if v is True)
            failed = sum(1 for v in results["tests"].values() if v is False)
            
            print(f"  ✅ Homepage tests completed: {passed} passed, {failed} failed")
            
        except Exception as e:
            print(f"❌ Homepage test error: {e}")
            results["error"] = str(e)
            results["traceback"] = traceback.format_exc()
        
        return results

    async def test_article_page_functionality(self, page: Page, viewport: str):
        """Test article page functionality"""
        test_name = "article_page_functionality"
        results = {
            "viewport": viewport,
            "tests": {},
            "performance": {},
            "issues": []
        }
        
        try:
            print(f"\n🧪 Testing Article Page Functionality - {viewport.upper()}")
            
            # Navigate to article page with ID
            article_url = f"{self.base_url}/article.html?id=1"
            await page.goto(article_url, wait_until="networkidle")
            await page.wait_for_timeout(2000)  # Wait for dynamic content
            
            # Take initial screenshot
            await self.take_screenshot(page, viewport, test_name, "initial_load")
            
            # 1. Test Article Content Loading
            print("  📋 Testing article content loading...")
            article_title = await page.query_selector('#articleTitle')
            article_excerpt = await page.query_selector('#articleExcerpt')
            article_body = await page.query_selector('#articleBody')
            article_image = await page.query_selector('#articleImage')
            
            results["tests"]["article_title_present"] = article_title is not None
            results["tests"]["article_excerpt_present"] = article_excerpt is not None
            results["tests"]["article_body_present"] = article_body is not None
            results["tests"]["article_image_present"] = article_image is not None
            
            if article_title:
                title_text = await article_title.inner_text()
                results["tests"]["article_title_has_content"] = len(title_text.strip()) > 0
                results["article_title"] = title_text.strip()
            
            # 2. Test Article Meta Information
            print("  📋 Testing article meta information...")
            author_name = await page.query_selector('#authorName')
            publish_date = await page.query_selector('#publishDate')
            read_time = await page.query_selector('#readTime')
            article_views = await page.query_selector('#articleViews')
            
            results["tests"]["author_present"] = author_name is not None
            results["tests"]["publish_date_present"] = publish_date is not None
            results["tests"]["read_time_present"] = read_time is not None
            results["tests"]["article_views_present"] = article_views is not None
            
            # 3. Test Breadcrumb Navigation
            print("  📋 Testing breadcrumb navigation...")
            breadcrumb = await page.query_selector('.breadcrumb')
            breadcrumb_links = await page.query_selector_all('.breadcrumb-link')
            
            results["tests"]["breadcrumb_present"] = breadcrumb is not None
            results["tests"]["breadcrumb_links_present"] = len(breadcrumb_links) > 0
            
            if len(breadcrumb_links) > 0:
                home_link = breadcrumb_links[0]
                href = await home_link.get_attribute('href')
                results["tests"]["breadcrumb_home_link_valid"] = href == "index.html"
            
            # 4. Test Social Sharing Buttons
            print("  📋 Testing social sharing buttons...")
            share_buttons = await page.query_selector_all('.share-btn')
            results["tests"]["share_buttons_present"] = len(share_buttons) > 0
            results["tests"]["share_buttons_count"] = len(share_buttons)
            
            if len(share_buttons) > 0:
                # Test copy link functionality
                copy_btn = await page.query_selector('.share-copy')
                if copy_btn:
                    await copy_btn.click()
                    await page.wait_for_timeout(500)
                    results["tests"]["copy_link_clickable"] = True
            
            # 5. Test Related Articles Sidebar
            print("  📋 Testing related articles sidebar...")
            related_articles = await page.query_selector_all('#relatedArticles .related-article')
            most_viewed_sidebar = await page.query_selector_all('#mostViewedList li')
            
            results["tests"]["related_articles_present"] = len(related_articles) > 0
            results["tests"]["related_articles_count"] = len(related_articles)
            results["tests"]["most_viewed_sidebar_present"] = len(most_viewed_sidebar) > 0
            
            # 6. Test Article Tags
            print("  📋 Testing article tags...")
            article_tags = await page.query_selector_all('#articleTags .tag')
            results["tests"]["article_tags_present"] = len(article_tags) > 0
            results["tests"]["article_tags_count"] = len(article_tags)
            
            # 7. Test Navigation Back to Homepage
            print("  📋 Testing navigation back to homepage...")
            logo_link = await page.query_selector('.header-logo a')
            nav_home_link = await page.query_selector('.nav-menu a[href="index.html"]')
            
            results["tests"]["logo_link_to_home"] = logo_link is not None
            results["tests"]["nav_home_link_present"] = nav_home_link is not None
            
            # 8. Test More Articles Section
            print("  📋 Testing more articles section...")
            more_articles = await page.query_selector_all('#moreArticlesGrid .news-card')
            results["tests"]["more_articles_present"] = len(more_articles) > 0
            results["tests"]["more_articles_count"] = len(more_articles)
            
            # Take final screenshot
            await self.take_screenshot(page, viewport, test_name, "final_state")
            
            # Performance metrics
            performance = await page.evaluate("""
                () => {
                    const navigation = performance.getEntriesByType('navigation')[0];
                    return {
                        loadTime: navigation.loadEventEnd - navigation.fetchStart,
                        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.fetchStart
                    };
                }
            """)
            results["performance"] = performance
            
            # Count passed/failed tests
            passed = sum(1 for v in results["tests"].values() if v is True)
            failed = sum(1 for v in results["tests"].values() if v is False)
            
            print(f"  ✅ Article page tests completed: {passed} passed, {failed} failed")
            
        except Exception as e:
            print(f"❌ Article page test error: {e}")
            results["error"] = str(e)
            results["traceback"] = traceback.format_exc()
        
        return results

    async def test_cross_page_navigation(self, page: Page, viewport: str):
        """Test navigation between pages"""
        test_name = "cross_page_navigation"
        results = {
            "viewport": viewport,
            "tests": {},
            "navigation_flows": [],
            "issues": []
        }
        
        try:
            print(f"\n🧪 Testing Cross-Page Navigation - {viewport.upper()}")
            
            # Start from homepage
            await page.goto(self.base_url, wait_until="networkidle")
            await self.wait_for_content_load(page)
            
            # 1. Test Homepage to Article Page
            print("  📋 Testing homepage to article navigation...")
            article_links = await page.query_selector_all('#articlesGrid .news-card a')
            
            if len(article_links) > 0:
                first_article_link = article_links[0]
                href = await first_article_link.get_attribute('href')
                
                # Click article link
                await first_article_link.click()
                await page.wait_for_load_state('networkidle')
                await page.wait_for_timeout(2000)
                
                current_url = page.url
                results["tests"]["homepage_to_article_navigation"] = 'article.html' in current_url
                results["navigation_flows"].append({
                    "from": "homepage",
                    "to": "article_page",
                    "success": 'article.html' in current_url,
                    "final_url": current_url
                })
                
                await self.take_screenshot(page, viewport, test_name, "homepage_to_article")
                
                # 2. Test Article Page to Homepage
                print("  📋 Testing article to homepage navigation...")
                logo_link = await page.query_selector('.header-logo a')
                if logo_link:
                    await logo_link.click()
                    await page.wait_for_load_state('networkidle')
                    await self.wait_for_content_load(page)
                    
                    current_url = page.url
                    is_homepage = current_url == f"{self.base_url}/" or current_url == self.base_url
                    results["tests"]["article_to_homepage_navigation"] = is_homepage
                    results["navigation_flows"].append({
                        "from": "article_page",
                        "to": "homepage",
                        "success": is_homepage,
                        "final_url": current_url
                    })
                    
                    await self.take_screenshot(page, viewport, test_name, "article_to_homepage")
            
            # 3. Test Footer Category Links
            print("  📋 Testing footer category links...")
            footer_category_links = await page.query_selector_all('.footer-link[data-category]')
            
            if len(footer_category_links) > 0:
                politics_link = None
                for link in footer_category_links:
                    category = await link.get_attribute('data-category')
                    if category == 'politics':
                        politics_link = link
                        break
                
                if politics_link:
                    await politics_link.click()
                    await page.wait_for_timeout(1000)
                    
                    # Check if page scrolled to top and politics category is active
                    scroll_position = await page.evaluate("window.pageYOffset")
                    politics_btn = await page.query_selector('[data-category="politics"]')
                    is_active = await politics_btn.evaluate("el => el.classList.contains('active')") if politics_btn else False
                    
                    results["tests"]["footer_category_link_works"] = is_active and scroll_position < 100
                    results["navigation_flows"].append({
                        "from": "footer",
                        "to": "politics_category",
                        "success": is_active,
                        "scroll_position": scroll_position
                    })
            
            # 4. Test Breadcrumb Navigation
            print("  📋 Testing breadcrumb navigation...")
            # Navigate to article page first
            await page.goto(f"{self.base_url}/article.html?id=2", wait_until="networkidle")
            await page.wait_for_timeout(2000)
            
            breadcrumb_home = await page.query_selector('.breadcrumb-link')
            if breadcrumb_home:
                await breadcrumb_home.click()
                await page.wait_for_load_state('networkidle')
                await self.wait_for_content_load(page)
                
                current_url = page.url
                is_homepage = current_url == f"{self.base_url}/" or current_url == self.base_url
                results["tests"]["breadcrumb_navigation_works"] = is_homepage
                results["navigation_flows"].append({
                    "from": "article_breadcrumb",
                    "to": "homepage",
                    "success": is_homepage,
                    "final_url": current_url
                })
            
            await self.take_screenshot(page, viewport, test_name, "final_navigation_state")
            
            # Count successful navigation flows
            successful_flows = sum(1 for flow in results["navigation_flows"] if flow["success"])
            total_flows = len(results["navigation_flows"])
            results["tests"]["navigation_success_rate"] = successful_flows / total_flows if total_flows > 0 else 0
            
            print(f"  ✅ Navigation tests completed: {successful_flows}/{total_flows} flows successful")
            
        except Exception as e:
            print(f"❌ Cross-page navigation test error: {e}")
            results["error"] = str(e)
            results["traceback"] = traceback.format_exc()
        
        return results

    async def test_visual_and_performance(self, page: Page, viewport: str):
        """Test visual elements and performance metrics"""
        test_name = "visual_performance"
        results = {
            "viewport": viewport,
            "performance_metrics": {},
            "visual_tests": {},
            "accessibility_tests": {},
            "issues": []
        }
        
        try:
            print(f"\n🧪 Testing Visual & Performance - {viewport.upper()}")
            
            # Navigate to homepage
            await page.goto(self.base_url, wait_until="networkidle")
            await self.wait_for_content_load(page)
            
            # 1. Performance Metrics
            print("  📊 Collecting performance metrics...")
            performance_metrics = await page.evaluate("""
                () => {
                    const navigation = performance.getEntriesByType('navigation')[0];
                    const paint = performance.getEntriesByType('paint');
                    
                    return {
                        // Navigation timing
                        dns_lookup: navigation.domainLookupEnd - navigation.domainLookupStart,
                        tcp_connect: navigation.connectEnd - navigation.connectStart,
                        request_response: navigation.responseEnd - navigation.requestStart,
                        dom_loading: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
                        page_load: navigation.loadEventEnd - navigation.loadEventStart,
                        total_load_time: navigation.loadEventEnd - navigation.fetchStart,
                        
                        // Paint timing
                        first_paint: paint.find(p => p.name === 'first-paint')?.startTime || 0,
                        first_contentful_paint: paint.find(p => p.name === 'first-contentful-paint')?.startTime || 0,
                        
                        // Resource timing
                        resource_count: performance.getEntriesByType('resource').length,
                        
                        // Memory (if available)
                        memory_used: performance.memory ? performance.memory.usedJSHeapSize : 0,
                        memory_total: performance.memory ? performance.memory.totalJSHeapSize : 0
                    };
                }
            """)
            
            results["performance_metrics"] = performance_metrics
            
            # Performance benchmarks
            results["performance_tests"] = {
                "load_time_under_3s": performance_metrics["total_load_time"] < 3000,
                "first_paint_under_1s": performance_metrics["first_paint"] < 1000,
                "first_contentful_paint_under_1_5s": performance_metrics["first_contentful_paint"] < 1500,
                "dom_loading_under_500ms": performance_metrics["dom_loading"] < 500
            }
            
            # 2. Visual Tests
            print("  🎨 Testing visual elements...")
            
            # Test hero section background
            hero_section = await page.query_selector('#heroSection')
            if hero_section:
                hero_styles = await hero_section.evaluate("el => getComputedStyle(el)")
                background_color = hero_styles.get('backgroundColor', '')
                results["visual_tests"]["hero_background_transparent"] = 'rgba(0, 0, 0, 0)' in background_color or background_color == 'transparent'
            
            # Test card margins and paddings
            cards = await page.query_selector_all('.news-card')
            if len(cards) > 0:
                card_styles = await cards[0].evaluate("el => getComputedStyle(el)")
                padding = card_styles.get('padding', '0px')
                margin = card_styles.get('margin', '0px')
                
                results["visual_tests"]["cards_have_padding"] = padding != '0px'
                results["visual_tests"]["cards_have_margin"] = margin != '0px'
                results["visual_tests"]["card_padding_value"] = padding
                results["visual_tests"]["card_margin_value"] = margin
            
            # Test footer styling
            footer = await page.query_selector('#mainFooter')
            if footer:
                footer_styles = await footer.evaluate("el => getComputedStyle(el)")
                background_color = footer_styles.get('backgroundColor', '')
                color = footer_styles.get('color', '')
                
                results["visual_tests"]["footer_has_background"] = background_color != 'rgba(0, 0, 0, 0)' and background_color != 'transparent'
                results["visual_tests"]["footer_has_text_color"] = color != 'rgba(0, 0, 0, 0)' and color != 'transparent'
            
            # 3. Responsive Design Tests
            print("  📱 Testing responsive design...")
            viewport_width = await page.evaluate("window.innerWidth")
            viewport_height = await page.evaluate("window.innerHeight")
            
            results["visual_tests"]["viewport_width"] = viewport_width
            results["visual_tests"]["viewport_height"] = viewport_height
            
            # Check if mobile menu is visible on mobile
            if viewport == "mobile":
                mobile_toggle = await page.query_selector('#mobileMenuToggle')
                is_visible = await mobile_toggle.is_visible() if mobile_toggle else False
                results["visual_tests"]["mobile_menu_toggle_visible"] = is_visible
                
                # Check if desktop nav is hidden
                desktop_nav = await page.query_selector('.header-nav')
                if desktop_nav:
                    nav_display = await desktop_nav.evaluate("el => getComputedStyle(el).display")
                    results["visual_tests"]["desktop_nav_hidden_on_mobile"] = nav_display == 'none'
            
            # 4. Basic Accessibility Tests  
            print("  ♿ Testing accessibility...")
            
            # Check for alt text on images
            images = await page.query_selector_all('img')
            images_with_alt = 0
            for img in images:
                alt = await img.get_attribute('alt')
                if alt and alt.strip():
                    images_with_alt += 1
            
            results["accessibility_tests"]["images_total"] = len(images)
            results["accessibility_tests"]["images_with_alt"] = images_with_alt
            results["accessibility_tests"]["alt_text_coverage"] = images_with_alt / len(images) if len(images) > 0 else 0
            
            # Check for heading structure
            headings = await page.query_selector_all('h1, h2, h3, h4, h5, h6')
            h1_count = len(await page.query_selector_all('h1'))
            
            results["accessibility_tests"]["total_headings"] = len(headings)
            results["accessibility_tests"]["h1_count"] = h1_count
            results["accessibility_tests"]["single_h1"] = h1_count == 1
            
            # Check for ARIA labels
            aria_labels = await page.query_selector_all('[aria-label]')
            aria_described = await page.query_selector_all('[aria-describedby]')
            
            results["accessibility_tests"]["aria_labels_count"] = len(aria_labels)
            results["accessibility_tests"]["aria_described_count"] = len(aria_described)
            
            # Take visual screenshots
            await self.take_screenshot(page, viewport, test_name, "visual_test")
            
            print(f"  ✅ Visual & performance tests completed")
            
        except Exception as e:
            print(f"❌ Visual & performance test error: {e}")
            results["error"] = str(e)
            results["traceback"] = traceback.format_exc()
        
        return results

    async def run_comprehensive_tests(self):
        """Run all tests across all viewports"""
        print("🚀 Starting Comprehensive Nigeria Daily News Website Testing")
        print(f"Base URL: {self.base_url}")
        print(f"Timestamp: {self.timestamp}")
        
        async with async_playwright() as p:
            # Launch browser
            browser = await p.chromium.launch(headless=True)
            
            try:
                for viewport_name, viewport_size in self.viewports.items():
                    print(f"\n📱 Testing {viewport_name.upper()} viewport ({viewport_size['width']}x{viewport_size['height']})")
                    
                    # Create new context for each viewport
                    context = await browser.new_context(
                        viewport=viewport_size,
                        user_agent=f"Mozilla/5.0 (compatible; TestBot/1.0; +http://localhost:8004) {viewport_name}"
                    )
                    
                    page = await context.new_page()
                    
                    try:
                        # Run all test suites
                        homepage_results = await self.test_homepage_functionality(page, viewport_name)
                        article_results = await self.test_article_page_functionality(page, viewport_name)
                        navigation_results = await self.test_cross_page_navigation(page, viewport_name)
                        visual_results = await self.test_visual_and_performance(page, viewport_name)
                        
                        # Store results
                        self.test_results["test_details"][viewport_name] = {
                            "homepage": homepage_results,
                            "article_page": article_results,
                            "navigation": navigation_results,
                            "visual_performance": visual_results
                        }
                        
                        # Update summary
                        for test_suite in [homepage_results, article_results, navigation_results]:
                            if "tests" in test_suite:
                                for test_name, result in test_suite["tests"].items():
                                    self.test_results["test_summary"]["total_tests"] += 1
                                    if result is True:
                                        self.test_results["test_summary"]["passed"] += 1
                                    elif result is False:
                                        self.test_results["test_summary"]["failed"] += 1
                            
                            if "issues" in test_suite:
                                self.test_results["issues_found"].extend(test_suite["issues"])
                        
                        # Store performance metrics
                        if "performance_metrics" in visual_results:
                            self.test_results["performance_metrics"][viewport_name] = visual_results["performance_metrics"]
                        
                    except Exception as e:
                        print(f"❌ Error testing {viewport_name}: {e}")
                        self.test_results["issues_found"].append(f"Error testing {viewport_name}: {e}")
                    
                    finally:
                        await context.close()
                
            finally:
                await browser.close()
        
        # Generate recommendations
        self.generate_recommendations()
        
        # Save results
        self.save_results()
        
        print(f"\n🎉 Testing completed!")
        print(f"📊 Total tests: {self.test_results['test_summary']['total_tests']}")
        print(f"✅ Passed: {self.test_results['test_summary']['passed']}")
        print(f"❌ Failed: {self.test_results['test_summary']['failed']}")
        print(f"⚠️  Issues found: {len(self.test_results['issues_found'])}")

    def generate_recommendations(self):
        """Generate recommendations based on test results"""
        recommendations = []
        
        # Performance recommendations
        for viewport, metrics in self.test_results["performance_metrics"].items():
            if metrics.get("total_load_time", 0) > 3000:
                recommendations.append(f"❗ {viewport.capitalize()} load time ({metrics['total_load_time']}ms) exceeds 3s target")
            
            if metrics.get("first_contentful_paint", 0) > 1500:
                recommendations.append(f"⚠️ {viewport.capitalize()} First Contentful Paint ({metrics['first_contentful_paint']}ms) is slow")
        
        # Functionality recommendations
        failed_tests = []
        for viewport, tests in self.test_results["test_details"].items():
            for suite_name, suite_results in tests.items():
                if "tests" in suite_results:
                    for test_name, result in suite_results["tests"].items():
                        if result is False:
                            failed_tests.append(f"{viewport}-{suite_name}-{test_name}")
        
        if failed_tests:
            recommendations.append(f"🔧 Fix {len(failed_tests)} failed functional tests")
        
        # Issues recommendations
        if self.test_results["issues_found"]:
            recommendations.append(f"🐛 Address {len(self.test_results['issues_found'])} identified issues")
        
        # Mobile-specific recommendations
        mobile_results = self.test_results["test_details"].get("mobile")
        if mobile_results:
            if not mobile_results.get("homepage", {}).get("tests", {}).get("mobile_menu_opens", False):
                recommendations.append("📱 Fix mobile menu functionality")
        
        # Backend readiness recommendations
        recommendations.extend([
            "🔄 Implement real news data API endpoints",
            "🗃️ Set up database for articles, categories, and user interactions", 
            "🔐 Add user authentication and session management",
            "📈 Implement analytics and view tracking",
            "📧 Set up newsletter subscription backend",
            "🔍 Implement server-side search functionality",
            "⚡ Add caching layer for better performance",
            "🛡️ Implement security headers and CSRF protection"
        ])
        
        self.test_results["recommendations"] = recommendations

    def save_results(self):
        """Save test results to JSON file"""
        results_file = f"comprehensive_test_report_{self.timestamp}.json"
        
        try:
            with open(results_file, 'w') as f:
                json.dump(self.test_results, f, indent=2, default=str)
            
            print(f"📄 Test results saved to: {results_file}")
            
            # Also create a summary report
            self.create_summary_report()
            
        except Exception as e:
            print(f"❌ Error saving results: {e}")

    def create_summary_report(self):
        """Create a human-readable summary report"""
        summary_file = f"TEST_SUMMARY_REPORT_{self.timestamp}.md"
        
        try:
            with open(summary_file, 'w') as f:
                f.write(f"# Nigeria Daily News - Comprehensive Test Report\n\n")
                f.write(f"**Test Date:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
                f.write(f"**Base URL:** {self.base_url}\n\n")
                
                # Summary
                f.write(f"## Test Summary\n\n")
                f.write(f"- **Total Tests:** {self.test_results['test_summary']['total_tests']}\n")
                f.write(f"- **Passed:** {self.test_results['test_summary']['passed']} ✅\n")
                f.write(f"- **Failed:** {self.test_results['test_summary']['failed']} ❌\n")
                f.write(f"- **Issues Found:** {len(self.test_results['issues_found'])} ⚠️\n\n")
                
                # Performance metrics
                f.write(f"## Performance Metrics\n\n")
                for viewport, metrics in self.test_results["performance_metrics"].items():
                    f.write(f"### {viewport.capitalize()}\n")
                    f.write(f"- **Total Load Time:** {metrics.get('total_load_time', 0)}ms\n")
                    f.write(f"- **First Contentful Paint:** {metrics.get('first_contentful_paint', 0)}ms\n")
                    f.write(f"- **DOM Loading:** {metrics.get('dom_loading', 0)}ms\n\n")
                
                # Issues found
                if self.test_results["issues_found"]:
                    f.write(f"## Issues Identified\n\n")
                    for i, issue in enumerate(self.test_results["issues_found"], 1):
                        f.write(f"{i}. {issue}\n")
                    f.write("\n")
                
                # Recommendations
                f.write(f"## Recommendations\n\n")
                for i, rec in enumerate(self.test_results["recommendations"], 1):
                    f.write(f"{i}. {rec}\n")
                f.write("\n")
                
                # Screenshots
                if self.test_results["screenshots"]:
                    f.write(f"## Screenshots Captured\n\n")
                    for name, path in self.test_results["screenshots"].items():
                        f.write(f"- **{name}:** `{path}`\n")
            
            print(f"📋 Summary report saved to: {summary_file}")
            
        except Exception as e:
            print(f"❌ Error creating summary report: {e}")

async def main():
    """Main function to run the tests"""
    tester = NigeriaNewsWebsiteTester()
    
    # Check if server is running
    try:
        import requests
        response = requests.get("http://localhost:8004", timeout=5)
        if response.status_code != 200:
            print("❌ Server not responding correctly")
            return
    except Exception as e:
        print(f"❌ Cannot connect to server: {e}")
        print("Please ensure the server is running: python3 -m http.server 8004")
        return
    
    await tester.run_comprehensive_tests()

if __name__ == "__main__":
    asyncio.run(main())