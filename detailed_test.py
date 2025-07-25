#!/usr/bin/env python3
"""
Detailed Testing Suite for Nigeria Daily News Website
Tests with proper async loading waits and detailed viewport testing
"""

import asyncio
import json
import time
from datetime import datetime
from pathlib import Path
from playwright.async_api import async_playwright
import sys

class DetailedWebsiteTester:
    def __init__(self):
        self.base_url = "http://localhost:8004"
        self.timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        self.results = {
            "timestamp": self.timestamp,
            "base_url": self.base_url,
            "test_summary": {"total": 0, "passed": 0, "failed": 0, "warnings": 0},
            "viewports": {},
            "performance": {},
            "screenshots": {},
            "issues": [],
            "recommendations": []
        }
        
        self.viewports = {
            "desktop": {"width": 1920, "height": 1080},
            "tablet": {"width": 768, "height": 1024}, 
            "mobile": {"width": 375, "height": 667}
        }
        
    async def wait_for_dynamic_content(self, page, timeout=15000):
        """Wait for articles and dynamic content to load"""
        try:
            print("    ⏳ Waiting for dynamic content...")
            
            # Wait for various content elements with individual timeouts
            await asyncio.wait_for(
                page.wait_for_selector('#articlesGrid .news-card, #featuredArticles .hero-card', timeout=5000),
                timeout=8.0
            )
            
            # Additional wait for content to populate
            await page.wait_for_timeout(3000)
            
            # Check if content actually loaded
            articles = await page.query_selector_all('#articlesGrid .news-card')
            hero_cards = await page.query_selector_all('#featuredArticles .hero-card')
            
            print(f"    📰 Found {len(articles)} articles, {len(hero_cards)} hero cards")
            return len(articles) > 0 or len(hero_cards) > 0
            
        except Exception as e:
            print(f"    ⚠️ Content loading timeout: {e}")
            return False

    async def test_viewport(self, page, viewport_name, viewport_size):
        """Test functionality for a specific viewport"""
        print(f"\n📱 Testing {viewport_name.upper()} ({viewport_size['width']}x{viewport_size['height']})")
        
        # Set viewport
        await page.set_viewport_size(viewport_size)
        
        results = {
            "viewport": viewport_name,
            "size": viewport_size,
            "homepage": {},
            "article_page": {},
            "navigation": {},
            "performance": {},
            "screenshots": []
        }
        
        # Homepage tests
        print("  🏠 Testing Homepage...")
        await page.goto(self.base_url, wait_until="networkidle")
        
        # Wait for dynamic content with longer timeout
        content_loaded = await self.wait_for_dynamic_content(page)
        
        # Take homepage screenshot
        homepage_screenshot = f"homepage_{viewport_name}_{self.timestamp}.png"
        await page.screenshot(path=homepage_screenshot, full_page=True)
        results["screenshots"].append(homepage_screenshot)
        self.results["screenshots"][f"homepage_{viewport_name}"] = homepage_screenshot
        
        # Homepage functionality tests
        homepage_tests = await self.test_homepage_details(page, viewport_name)
        results["homepage"] = homepage_tests
        
        # Article page tests
        print("  📰 Testing Article Page...")
        await page.goto(f"{self.base_url}/article.html?id=1", wait_until="networkidle")
        await page.wait_for_timeout(3000)  # Wait for article content to load
        
        # Take article screenshot
        article_screenshot = f"article_{viewport_name}_{self.timestamp}.png"
        await page.screenshot(path=article_screenshot, full_page=True)
        results["screenshots"].append(article_screenshot)
        self.results["screenshots"][f"article_{viewport_name}"] = article_screenshot
        
        # Article functionality tests
        article_tests = await self.test_article_details(page, viewport_name)
        results["article_page"] = article_tests
        
        # Navigation tests
        print("  🧭 Testing Navigation...")
        navigation_tests = await self.test_navigation_details(page, viewport_name)
        results["navigation"] = navigation_tests
        
        # Performance tests
        print("  ⚡ Testing Performance...")
        performance_tests = await self.test_performance_details(page, viewport_name)
        results["performance"] = performance_tests
        
        return results

    async def test_homepage_details(self, page, viewport):
        """Detailed homepage functionality tests"""
        tests = {}
        issues = []
        
        try:
            # 1. Hero Section Tests
            hero_cards = await page.query_selector_all('#featuredArticles .hero-card')
            hero_main = await page.query_selector('#featuredArticles .hero-main')
            hero_sidebar = await page.query_selector('#featuredArticles .hero-sidebar')
            
            tests["hero_cards_count"] = len(hero_cards)
            tests["hero_main_present"] = hero_main is not None
            tests["hero_sidebar_present"] = hero_sidebar is not None
            tests["hero_section_functional"] = len(hero_cards) > 0
            
            if len(hero_cards) == 0:
                issues.append(f"{viewport}: No hero cards found - content may not be loading")
            
            # Test hero card links
            if len(hero_cards) > 0:
                first_hero = hero_cards[0]
                hero_link = await first_hero.query_selector('a')
                if hero_link:
                    href = await hero_link.get_attribute('href')
                    tests["hero_links_valid"] = href and 'article.html?id=' in href
                else:
                    tests["hero_links_valid"] = False
                    issues.append(f"{viewport}: Hero cards missing clickable links")
            
            # 2. Articles Grid Tests
            articles = await page.query_selector_all('#articlesGrid .news-card')
            tests["articles_count"] = len(articles)
            tests["articles_grid_functional"] = len(articles) > 0
            
            if len(articles) == 0:
                issues.append(f"{viewport}: No articles found in main grid - content loading issue")
            else:
                # Test first article structure
                first_article = articles[0]
                title = await first_article.query_selector('.card-title')
                excerpt = await first_article.query_selector('.card-excerpt')
                image = await first_article.query_selector('.card-image img')
                link = await first_article.query_selector('a')
                
                tests["article_has_title"] = title is not None
                tests["article_has_excerpt"] = excerpt is not None
                tests["article_has_image"] = image is not None
                tests["article_has_link"] = link is not None
                
                if link:
                    href = await link.get_attribute('href')
                    tests["article_link_format"] = href and 'article.html?id=' in href
            
            # 3. Category Filtering Tests
            category_buttons = await page.query_selector_all('.category-btn')
            tests["category_buttons_count"] = len(category_buttons)
            tests["category_buttons_present"] = len(category_buttons) > 0
            
            if len(category_buttons) > 1:
                # Test politics category filtering
                politics_btn = await page.query_selector('[data-category="politics"]')
                if politics_btn:
                    await politics_btn.click()
                    await page.wait_for_timeout(1500)  # Wait for filtering
                    
                    has_active = await politics_btn.evaluate("el => el.classList.contains('active')")
                    tests["category_filtering_works"] = has_active
                    
                    # Reset to "All News"
                    all_btn = await page.query_selector('[data-category="all"]')
                    if all_btn:
                        await all_btn.click()
                        await page.wait_for_timeout(1000)
            
            # 4. Sidebar Tests
            most_viewed = await page.query_selector_all('#mostViewedList li')
            trending_topics = await page.query_selector_all('#trendingTopics .topic-tag')
            newsletter_form = await page.query_selector('.newsletter-form')
            
            tests["most_viewed_count"] = len(most_viewed)
            tests["trending_topics_count"] = len(trending_topics)
            tests["sidebar_most_viewed"] = len(most_viewed) > 0
            tests["newsletter_form_present"] = newsletter_form is not None
            
            # 5. Footer Tests
            footer = await page.query_selector('#mainFooter')
            footer_links = await page.query_selector_all('.footer-link')
            footer_category_links = await page.query_selector_all('.footer-link[data-category]')
            social_links = await page.query_selector_all('.footer-social a')
            
            tests["footer_present"] = footer is not None
            tests["footer_links_count"] = len(footer_links)
            tests["footer_category_links_count"] = len(footer_category_links)
            tests["social_links_count"] = len(social_links)
            
            # 6. Mobile-specific tests
            if viewport == "mobile":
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
                        
                        # Close menu
                        if menu_visible:
                            close_btn = await page.query_selector('#mobileMenuClose')
                            if close_btn:
                                await close_btn.click()
                                await page.wait_for_timeout(300)
            
            # 7. Search functionality
            search_input = await page.query_selector('#searchInput')
            search_button = await page.query_selector('.search-button')
            
            tests["search_input_present"] = search_input is not None
            tests["search_button_present"] = search_button is not None
            
            if search_input and search_button:
                await search_input.fill("politics")
                await search_button.click()
                await page.wait_for_timeout(1000)
                tests["search_executes"] = True
                
                # Clear search
                await search_input.fill("")
                await page.keyboard.press("Enter")
                await page.wait_for_timeout(500)
            
        except Exception as e:
            issues.append(f"{viewport}: Homepage test error - {e}")
            tests["error"] = str(e)
        
        # Store issues
        if issues:
            self.results["issues"].extend(issues)
        
        return tests

    async def test_article_details(self, page, viewport):
        """Detailed article page tests"""
        tests = {}
        issues = []
        
        try:
            # 1. Article Content Tests
            article_title = await page.query_selector('#articleTitle')
            article_excerpt = await page.query_selector('#articleExcerpt')
            article_body = await page.query_selector('#articleBody')
            article_image = await page.query_selector('#articleImage')
            
            tests["article_title_present"] = article_title is not None
            tests["article_excerpt_present"] = article_excerpt is not None
            tests["article_body_present"] = article_body is not None
            tests["article_image_present"] = article_image is not None
            
            if article_title:
                title_text = await article_title.inner_text()
                tests["article_title_has_content"] = len(title_text.strip()) > 0
            
            # 2. Article Meta Information
            author_name = await page.query_selector('#authorName')
            publish_date = await page.query_selector('#publishDate')
            read_time = await page.query_selector('#readTime')
            article_views = await page.query_selector('#articleViews')
            
            tests["author_name_present"] = author_name is not None
            tests["publish_date_present"] = publish_date is not None
            tests["read_time_present"] = read_time is not None
            tests["article_views_present"] = article_views is not None
            
            # 3. Breadcrumb Navigation
            breadcrumb = await page.query_selector('.breadcrumb')
            breadcrumb_links = await page.query_selector_all('.breadcrumb-link')
            
            tests["breadcrumb_present"] = breadcrumb is not None
            tests["breadcrumb_links_count"] = len(breadcrumb_links)
            
            # 4. Social Sharing
            share_buttons = await page.query_selector_all('.share-btn')
            tests["share_buttons_count"] = len(share_buttons)
            tests["share_buttons_present"] = len(share_buttons) > 0
            
            # Test copy link functionality
            copy_btn = await page.query_selector('.share-copy')
            if copy_btn:
                await copy_btn.click()
                await page.wait_for_timeout(500)
                tests["copy_link_clickable"] = True
            
            # 5. Sidebar Content
            related_articles = await page.query_selector_all('#relatedArticles .related-article')
            most_viewed_sidebar = await page.query_selector_all('#mostViewedList li')
            newsletter_signup = await page.query_selector('.sidebar-newsletter')
            
            tests["related_articles_count"] = len(related_articles)
            tests["most_viewed_sidebar_count"] = len(most_viewed_sidebar)
            tests["newsletter_signup_present"] = newsletter_signup is not None
            
            if len(related_articles) == 0:
                issues.append(f"{viewport}: No related articles found in sidebar")
            
            # 6. Article Tags
            article_tags = await page.query_selector_all('#articleTags .tag')
            tests["article_tags_count"] = len(article_tags)
            tests["article_tags_present"] = len(article_tags) > 0
            
            # 7. More Articles Section
            more_articles = await page.query_selector_all('#moreArticlesGrid .news-card')
            tests["more_articles_count"] = len(more_articles)
            tests["more_articles_present"] = len(more_articles) > 0
            
            if len(more_articles) == 0:
                issues.append(f"{viewport}: No articles found in 'More Articles' section")
            
        except Exception as e:
            issues.append(f"{viewport}: Article page test error - {e}")
            tests["error"] = str(e)
        
        # Store issues
        if issues:
            self.results["issues"].extend(issues)
        
        return tests

    async def test_navigation_details(self, page, viewport):
        """Detailed navigation tests"""
        tests = {}
        issues = []
        navigation_flows = []
        
        try:
            # 1. Homepage to Article Navigation
            await page.goto(self.base_url, wait_until="networkidle")
            await self.wait_for_dynamic_content(page)
            
            # Find first article link
            article_links = await page.query_selector_all('#articlesGrid .news-card a, #featuredArticles .hero-card a')
            
            if len(article_links) > 0:
                first_link = article_links[0]
                href = await first_link.get_attribute('href')
                
                await first_link.click()
                await page.wait_for_load_state('networkidle')
                await page.wait_for_timeout(2000)
                
                current_url = page.url
                navigation_success = 'article.html' in current_url
                tests["homepage_to_article"] = navigation_success
                
                navigation_flows.append({
                    "from": "homepage",
                    "to": "article",
                    "success": navigation_success,
                    "url": current_url
                })
                
                # 2. Article to Homepage Navigation
                logo_link = await page.query_selector('.header-logo a')
                if logo_link:
                    await logo_link.click()
                    await page.wait_for_load_state('networkidle')
                    await page.wait_for_timeout(1000)
                    
                    current_url = page.url
                    is_homepage = current_url in [f"{self.base_url}/", self.base_url]
                    tests["article_to_homepage"] = is_homepage
                    
                    navigation_flows.append({
                        "from": "article",
                        "to": "homepage",
                        "success": is_homepage,
                        "url": current_url
                    })
                else:
                    issues.append(f"{viewport}: Logo link not found for navigation")
            else:
                issues.append(f"{viewport}: No article links found for navigation testing")
            
            # 3. Footer Category Links Navigation
            footer_category_links = await page.query_selector_all('.footer-link[data-category]')
            if len(footer_category_links) > 0:
                # Test politics category link
                politics_link = None
                for link in footer_category_links:
                    category = await link.get_attribute('data-category')
                    if category == 'politics':
                        politics_link = link
                        break
                
                if politics_link:
                    await politics_link.click()
                    await page.wait_for_timeout(1000)
                    
                    # Check if page scrolled to top and politics is active
                    scroll_position = await page.evaluate("window.pageYOffset")
                    politics_btn = await page.query_selector('[data-category="politics"]')
                    is_active = await politics_btn.evaluate("el => el.classList.contains('active')") if politics_btn else False
                    
                    tests["footer_category_navigation"] = is_active and scroll_position < 100
                    
                    navigation_flows.append({
                        "from": "footer_link",
                        "to": "politics_category",
                        "success": is_active,
                        "scroll_position": scroll_position
                    })
            
            # 4. Breadcrumb Navigation
            await page.goto(f"{self.base_url}/article.html?id=2", wait_until="networkidle")
            await page.wait_for_timeout(2000)
            
            breadcrumb_home = await page.query_selector('.breadcrumb-link')
            if breadcrumb_home:
                await breadcrumb_home.click()
                await page.wait_for_load_state('networkidle')
                await page.wait_for_timeout(1000)
                
                current_url = page.url
                is_homepage = current_url in [f"{self.base_url}/", self.base_url]
                tests["breadcrumb_navigation"] = is_homepage
                
                navigation_flows.append({
                    "from": "breadcrumb",
                    "to": "homepage",
                    "success": is_homepage,
                    "url": current_url
                })
            
            tests["navigation_flows"] = navigation_flows
            successful_flows = sum(1 for flow in navigation_flows if flow["success"])
            tests["navigation_success_rate"] = successful_flows / len(navigation_flows) if navigation_flows else 0
            
        except Exception as e:
            issues.append(f"{viewport}: Navigation test error - {e}")
            tests["error"] = str(e)
        
        # Store issues
        if issues:
            self.results["issues"].extend(issues)
        
        return tests

    async def test_performance_details(self, page, viewport):
        """Detailed performance tests"""
        performance = {}
        
        try:
            # Navigate fresh for performance measurement
            await page.goto(self.base_url, wait_until="networkidle")
            
            # Get detailed performance metrics
            metrics = await page.evaluate("""
                () => {
                    const navigation = performance.getEntriesByType('navigation')[0];
                    const paint = performance.getEntriesByType('paint');
                    const resources = performance.getEntriesByType('resource');
                    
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
                        
                        // Resource metrics
                        resource_count: resources.length,
                        css_resources: resources.filter(r => r.name.includes('.css')).length,
                        js_resources: resources.filter(r => r.name.includes('.js')).length,
                        image_resources: resources.filter(r => r.name.includes('.svg') || r.name.includes('.png') || r.name.includes('.jpg')).length,
                        
                        // Memory (if available)
                        memory_used: performance.memory ? performance.memory.usedJSHeapSize : 0,
                        memory_total: performance.memory ? performance.memory.totalJSHeapSize : 0
                    };
                }
            """)
            
            performance.update(metrics)
            
            # Performance benchmarks
            performance["benchmarks"] = {
                "load_under_3s": metrics["total_load_time"] < 3000,
                "first_paint_under_1s": metrics["first_paint"] < 1000,
                "first_contentful_paint_under_1_5s": metrics["first_contentful_paint"] < 1500,
                "dom_loading_under_500ms": metrics["dom_loading"] < 500,
                "resource_count_reasonable": metrics["resource_count"] < 50
            }
            
            # Core Web Vitals approximation
            performance["core_web_vitals"] = {
                "lcp_estimate": metrics["first_contentful_paint"],  # Simplified
                "fid_estimate": 0,  # Would need real user interaction
                "cls_estimate": 0   # Would need layout shift measurement
            }
            
        except Exception as e:
            performance["error"] = str(e)
        
        return performance

    async def run_all_tests(self):
        """Run comprehensive tests across all viewports"""
        print("🚀 Starting Detailed Nigeria Daily News Website Testing")
        print(f"Base URL: {self.base_url}")
        print(f"Timestamp: {self.timestamp}")
        
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            
            try:
                for viewport_name, viewport_size in self.viewports.items():
                    context = await browser.new_context(
                        viewport=viewport_size,
                        user_agent=f"Mozilla/5.0 (TestBot/1.0; +{self.base_url}) {viewport_name}"
                    )
                    
                    page = await context.new_page()
                    
                    try:
                        viewport_results = await self.test_viewport(page, viewport_name, viewport_size)
                        self.results["viewports"][viewport_name] = viewport_results
                        
                        # Update test summary
                        for test_suite in ["homepage", "article_page", "navigation"]:
                            if test_suite in viewport_results:
                                for test_name, result in viewport_results[test_suite].items():
                                    if isinstance(result, bool):
                                        self.results["test_summary"]["total"] += 1
                                        if result:
                                            self.results["test_summary"]["passed"] += 1
                                        else:
                                            self.results["test_summary"]["failed"] += 1
                        
                        # Store performance
                        if "performance" in viewport_results:
                            self.results["performance"][viewport_name] = viewport_results["performance"]
                        
                    except Exception as e:
                        print(f"❌ Error testing {viewport_name}: {e}")
                        self.results["issues"].append(f"Error testing {viewport_name}: {e}")
                    
                    finally:
                        await context.close()
                
            finally:
                await browser.close()
        
        # Generate recommendations
        self.generate_recommendations()
        
        # Save results
        self.save_results()
        
        print(f"\n🎉 Testing completed!")
        print(f"📊 Summary: {self.results['test_summary']['passed']} passed, {self.results['test_summary']['failed']} failed")
        print(f"⚠️ Issues found: {len(self.results['issues'])}")
        print(f"📸 Screenshots: {len(self.results['screenshots'])} captured")

    def generate_recommendations(self):
        """Generate actionable recommendations"""
        recommendations = []
        
        # Content loading issues
        if any("No hero cards found" in issue for issue in self.results["issues"]):
            recommendations.append("🔧 Fix hero cards loading - JavaScript may have timing issues")
        
        if any("No articles found in main grid" in issue for issue in self.results["issues"]):
            recommendations.append("🔧 Fix main articles grid loading - check async loading mechanism")
        
        if any("No related articles found" in issue for issue in self.results["issues"]):
            recommendations.append("🔧 Implement related articles functionality in article page sidebar")
        
        # Performance recommendations
        for viewport, perf in self.results["performance"].items():
            if perf.get("total_load_time", 0) > 3000:
                recommendations.append(f"⚡ Optimize {viewport} performance - load time {perf['total_load_time']:.0f}ms exceeds 3s")
        
        # Cross-browser compatibility
        recommendations.append("🌐 Test cross-browser compatibility (Firefox, Safari, Edge)")
        
        # Backend implementation priorities
        recommendations.extend([
            "🗃️ Implement backend API for articles, categories, and user data",
            "🔍 Add server-side search functionality with indexing",
            "📊 Implement analytics and view tracking system",
            "🔐 Add user authentication and session management",
            "📧 Set up newsletter subscription backend with email service",
            "⚡ Implement caching layer (Redis/Memcached) for better performance",
            "🛡️ Add security headers, CSRF protection, and input validation"
        ])
        
        self.results["recommendations"] = recommendations

    def save_results(self):
        """Save comprehensive test results"""
        # Save JSON results
        json_file = f"detailed_test_results_{self.timestamp}.json"
        with open(json_file, 'w') as f:
            json.dump(self.results, f, indent=2, default=str)
        
        # Save markdown summary
        md_file = f"COMPREHENSIVE_TEST_REPORT_{self.timestamp}.md"
        with open(md_file, 'w') as f:
            f.write(f"# Nigeria Daily News - Comprehensive Test Report\n\n")
            f.write(f"**Test Date:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write(f"**Base URL:** {self.base_url}\n\n")
            
            # Executive Summary
            f.write(f"## Executive Summary\n\n")
            f.write(f"- **Total Tests:** {self.results['test_summary']['total']}\n")
            f.write(f"- **Passed:** {self.results['test_summary']['passed']} ✅\n")
            f.write(f"- **Failed:** {self.results['test_summary']['failed']} ❌\n")
            f.write(f"- **Success Rate:** {(self.results['test_summary']['passed'] / max(self.results['test_summary']['total'], 1) * 100):.1f}%\n\n")
            
            # Performance Summary
            f.write(f"## Performance Summary\n\n")
            for viewport, perf in self.results["performance"].items():
                if "total_load_time" in perf:
                    f.write(f"### {viewport.capitalize()}\n")
                    f.write(f"- **Load Time:** {perf['total_load_time']:.0f}ms\n")
                    f.write(f"- **First Paint:** {perf['first_paint']:.0f}ms\n")
                    f.write(f"- **Resources:** {perf['resource_count']}\n\n")
            
            # Issues Found
            if self.results["issues"]:
                f.write(f"## Issues Identified\n\n")
                for i, issue in enumerate(self.results["issues"], 1):
                    f.write(f"{i}. {issue}\n")
                f.write("\n")
            
            # Recommendations
            f.write(f"## Recommendations\n\n")
            for i, rec in enumerate(self.results["recommendations"], 1):
                f.write(f"{i}. {rec}\n")
            f.write("\n")
            
            # Screenshots
            f.write(f"## Screenshots Captured\n\n")
            for name, path in self.results["screenshots"].items():
                f.write(f"- **{name.replace('_', ' ').title()}:** `{path}`\n")
        
        print(f"📄 Results saved to: {json_file}")
        print(f"📋 Summary report: {md_file}")

async def main():
    tester = DetailedWebsiteTester()
    await tester.run_all_tests()

if __name__ == "__main__":
    asyncio.run(main())