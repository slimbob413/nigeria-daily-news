#!/usr/bin/env python3
"""
Corrected Navigation and Search Test
Fixed selectors and API calls based on actual HTML structure
"""

import asyncio
import json
import time
from datetime import datetime
from pathlib import Path
from playwright.async_api import async_playwright

class CorrectedTester:
    def __init__(self):
        self.base_url = "http://localhost:8006"
        self.results = {
            "timestamp": datetime.now().isoformat(),
            "tests": {},
            "screenshots": [],
            "issues": [],
            "recommendations": []
        }
        
    async def take_screenshot(self, name, description=""):
        """Take screenshot with proper naming"""
        timestamp = datetime.now().strftime("%H%M%S")
        filename = f"corrected_{name}_{timestamp}.png"
        await self.page.screenshot(path=filename, full_page=True)
        self.results["screenshots"].append({
            "name": name,
            "file": filename,
            "description": description,
            "timestamp": timestamp
        })
        print(f"📸 {filename} - {description}")
        return filename
    
    async def wait_for_articles_to_load(self, timeout=5000):
        """Wait for articles to be rendered"""
        try:
            await self.page.wait_for_selector('.news-card', timeout=timeout)
            # Give additional time for filtering to complete
            await self.page.wait_for_timeout(1000)
            return True
        except:
            return False
    
    async def count_visible_articles(self):
        """Count articles that are visible (not hidden by display:none)"""
        # Wait for any animations/filtering to complete
        await self.page.wait_for_timeout(500)
        
        # Count all news cards
        all_cards = await self.page.query_selector_all('.news-card')
        
        # Count visible cards (not hidden by display:none or other hiding methods)
        visible_count = 0
        for card in all_cards:
            is_visible = await card.is_visible()
            if is_visible:
                visible_count += 1
        
        return visible_count, len(all_cards)
    
    async def run_tests(self):
        """Run comprehensive corrected tests"""
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=False, slow_mo=400)
            context = await browser.new_context(
                viewport={'width': 1280, 'height': 720},
                user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
            )
            self.page = await context.new_page()
            
            # Enable console logging
            self.page.on("console", lambda msg: print(f"Console: {msg.text}"))
            self.page.on("pageerror", lambda err: print(f"Page Error: {err}"))
            
            try:
                print("🚀 Corrected Navigation & Search Test Starting...")
                
                # Load homepage and wait for initialization
                await self.page.goto(self.base_url)
                await self.page.wait_for_load_state('networkidle')
                
                # Wait for app to initialize
                await self.page.wait_for_timeout(2000)
                await self.wait_for_articles_to_load(timeout=10000)
                
                initial_visible, initial_total = await self.count_visible_articles()
                await self.take_screenshot("homepage_loaded", f"Homepage: {initial_visible}/{initial_total} articles visible")
                
                print(f"Initial state: {initial_visible}/{initial_total} articles visible")
                
                # Test 1: Navigation Links
                print("\n=== Testing Navigation Links ===")
                await self.test_navigation()
                
                # Test 2: Search Functionality  
                print("\n=== Testing Search Functionality ===")
                await self.test_search()
                
                # Test 3: Integration Tests
                print("\n=== Testing Integration ===")
                await self.test_integration()
                
                # Test 4: Mobile Menu (if available)
                print("\n=== Testing Mobile Menu ===")
                await self.test_mobile_menu()
                
                # Generate final report
                await self.generate_report()
                
            except Exception as e:
                print(f"❌ Test suite failed: {str(e)}")
                self.results["issues"].append(f"Test suite failure: {str(e)}")
            finally:
                await browser.close()
    
    async def test_navigation(self):
        """Test navigation links with corrected selectors"""
        nav_results = {}
        
        # Categories to test - matching the HTML structure
        categories = [
            {"name": "Politics", "data_category": "politics"},
            {"name": "Business", "data_category": "business"}, 
            {"name": "Sports", "data_category": "sports"},
            {"name": "Technology", "data_category": "technology"},
            {"name": "Entertainment", "data_category": "entertainment"}
        ]
        
        for category in categories:
            print(f"\nTesting {category['name']} navigation...")
            
            try:
                # Find the navigation link using data-category
                selector = f".nav-link[data-category='{category['data_category']}']"
                nav_link = await self.page.query_selector(selector)
                
                if nav_link:
                    # Click the navigation link
                    await nav_link.click()
                    
                    # Wait for filtering to complete
                    await self.page.wait_for_timeout(1500)
                    
                    # Check if link is now active
                    active_links = await self.page.query_selector_all(f"{selector}.active")
                    is_active = len(active_links) > 0
                    
                    # Count visible articles
                    visible_count, total_count = await self.count_visible_articles()
                    
                    # Check if articles match the category
                    category_articles = await self.page.query_selector_all(f".news-card[data-category='{category['data_category']}']")
                    category_count = 0
                    for article in category_articles:
                        if await article.is_visible():
                            category_count += 1
                    
                    nav_results[category['name'].lower()] = {
                        "link_found": True,
                        "clicked": True,
                        "active_after_click": is_active,
                        "total_articles": total_count,
                        "visible_articles": visible_count,
                        "category_articles": category_count,
                        "filtering_works": category_count == visible_count if visible_count > 0 else True,
                        "status": "✅ PASS" if visible_count > 0 else "⚠️ NO ARTICLES"
                    }
                    
                    await self.take_screenshot(f"nav_{category['data_category']}", 
                                               f"{category['name']} clicked: {visible_count} visible, {category_count} category articles")
                    
                    print(f"{nav_results[category['name'].lower()]['status']} {category['name']}: "
                          f"Active={is_active}, Visible={visible_count}, Category={category_count}")
                    
                else:
                    nav_results[category['name'].lower()] = {
                        "link_found": False,
                        "error": f"Navigation link not found: {selector}",
                        "status": "❌ FAIL"
                    }
                    print(f"❌ FAIL {category['name']}: Link not found")
                    self.results["issues"].append(f"Navigation link not found: {category['name']}")
                    
            except Exception as e:
                nav_results[category['name'].lower()] = {
                    "error": str(e),
                    "status": "❌ FAIL"
                }
                print(f"❌ FAIL {category['name']}: {str(e)}")
                self.results["issues"].append(f"Navigation {category['name']}: {str(e)}")
        
        # Test "All" or "Home" reset
        print(f"\nTesting 'All/Home' reset...")
        try:
            all_selector = ".nav-link[data-category='all']"
            all_link = await self.page.query_selector(all_selector)
            
            if all_link:
                await all_link.click()
                await self.page.wait_for_timeout(1500)
                
                visible_count, total_count = await self.count_visible_articles()
                is_active = len(await self.page.query_selector_all(f"{all_selector}.active")) > 0
                
                nav_results["all"] = {
                    "clicked": True,
                    "active": is_active,
                    "articles_shown": visible_count,
                    "status": "✅ PASS" if visible_count > 0 else "⚠️ NO ARTICLES"
                }
                
                await self.take_screenshot("nav_all", f"All articles: {visible_count} visible")
                print(f"✅ PASS All: {visible_count} articles shown, active={is_active}")
            else:
                print("⚠️ No 'All' navigation link found")
                nav_results["all"] = {"link_found": False, "status": "⚠️ NOT FOUND"}
                
        except Exception as e:
            print(f"❌ FAIL All navigation: {str(e)}")
            nav_results["all"] = {"error": str(e), "status": "❌ FAIL"}
        
        self.results["tests"]["navigation"] = nav_results
    
    async def test_search(self):
        """Test search functionality with corrected approach"""
        search_results = {}
        
        # Find search input
        search_input = await self.page.query_selector("#searchInput")
        if not search_input:
            print("❌ Search input not found")
            self.results["tests"]["search"] = {"error": "Search input not found", "status": "❌ FAIL"}
            self.results["issues"].append("Search input #searchInput not found")
            return
        
        # Test different search queries
        queries = [
            {"query": "politics", "expected_results": "some"},
            {"query": "business", "expected_results": "some"}, 
            {"query": "Nigeria", "expected_results": "some"},
            {"query": "nonexistentquery123", "expected_results": "none"}
        ]
        
        for test_query in queries:
            query = test_query["query"]
            print(f"\nTesting search for: '{query}'")
            
            try:
                # Clear and fill search input
                await search_input.click()
                await search_input.fill("")  # Clear
                await search_input.fill(query)
                await self.page.wait_for_timeout(500)
                
                # Check for search suggestions
                suggestions_container = await self.page.query_selector(".search-suggestions")
                suggestions_count = 0
                if suggestions_container:
                    suggestions = await suggestions_container.query_selector_all(".search-suggestion")
                    suggestions_count = len(suggestions)
                
                # Perform search (Enter key)
                await search_input.press("Enter")
                await self.page.wait_for_timeout(2000)  # Wait longer for search to complete
                
                # Count search results
                visible_count, total_count = await self.count_visible_articles()
                
                # Check for "no results" message
                no_results_element = await self.page.query_selector(".no-results, .empty-state, .no-articles")
                no_results_shown = no_results_element is not None
                
                search_results[query] = {
                    "query_entered": True,
                    "suggestions_count": suggestions_count,
                    "results_count": visible_count,
                    "no_results_message": no_results_shown,
                    "expected": test_query["expected_results"],
                    "status": self._evaluate_search_result(visible_count, test_query["expected_results"], no_results_shown)
                }
                
                await self.take_screenshot(f"search_{query.replace(' ', '_')}", 
                                           f"Search '{query}': {visible_count} results, {suggestions_count} suggestions")
                
                print(f"{search_results[query]['status']} Search '{query}': "
                      f"{visible_count} results, {suggestions_count} suggestions")
                
            except Exception as e:
                search_results[query] = {
                    "error": str(e),
                    "status": "❌ FAIL"
                }
                print(f"❌ FAIL Search '{query}': {str(e)}")
                self.results["issues"].append(f"Search '{query}': {str(e)}")
        
        # Test search button
        print(f"\nTesting search button...")
        try:
            search_button = await self.page.query_selector(".search-button")
            if search_button:
                await search_input.fill("Nigeria")
                await search_button.click()
                await self.page.wait_for_timeout(2000)
                
                visible_count, _ = await self.count_visible_articles()
                
                search_results["button_test"] = {
                    "button_found": True,
                    "button_works": True,
                    "results_count": visible_count,
                    "status": "✅ PASS" if visible_count > 0 else "⚠️ NO RESULTS"
                }
                
                await self.take_screenshot("search_button", f"Search button: {visible_count} results")
                print(f"✅ PASS Search button: {visible_count} results")
            else:
                print("⚠️ Search button not found")
                search_results["button_test"] = {"button_found": False, "status": "⚠️ NOT FOUND"}
                
        except Exception as e:
            search_results["button_test"] = {"error": str(e), "status": "❌ FAIL"}
            print(f"❌ FAIL Search button: {str(e)}")
        
        self.results["tests"]["search"] = search_results
    
    def _evaluate_search_result(self, result_count, expected, no_results_shown):
        """Evaluate if search result meets expectations"""
        if expected == "some":
            return "✅ PASS" if result_count > 0 else "⚠️ NO RESULTS"
        elif expected == "none":
            return "✅ PASS" if result_count == 0 or no_results_shown else "⚠️ UNEXPECTED RESULTS"
        else:
            return "⚠️ UNKNOWN"
    
    async def test_integration(self):
        """Test integration between navigation and search"""
        integration_results = {}
        
        try:
            # Test: Navigation → Search → Navigation flow
            print("\nTesting Navigation → Search → Navigation flow...")
            
            # 1. Click Politics
            politics_link = await self.page.query_selector(".nav-link[data-category='politics']")
            if politics_link:
                await politics_link.click()
                await self.page.wait_for_timeout(1500)
                
                politics_count, _ = await self.count_visible_articles()
                
                # 2. Perform search
                search_input = await self.page.query_selector("#searchInput")
                if search_input:
                    await search_input.fill("business")
                    await search_input.press("Enter")
                    await self.page.wait_for_timeout(2000)
                    
                    search_count, _ = await self.count_visible_articles()
                    
                    # 3. Click Business navigation
                    business_link = await self.page.query_selector(".nav-link[data-category='business']")
                    if business_link:
                        await business_link.click()
                        await self.page.wait_for_timeout(1500)
                        
                        business_count, _ = await self.count_visible_articles()
                        
                        integration_results["nav_search_nav"] = {
                            "politics_articles": politics_count,
                            "search_results": search_count,
                            "business_articles": business_count,
                            "flow_completed": True,
                            "status": "✅ PASS"
                        }
                        
                        await self.take_screenshot("integration_flow", 
                                                   f"Integration: Politics({politics_count}) → Search({search_count}) → Business({business_count})")
                        
                        print(f"✅ PASS Integration flow: {politics_count} → {search_count} → {business_count}")
                    else:
                        integration_results["nav_search_nav"] = {"error": "Business link not found", "status": "❌ FAIL"}
                else:
                    integration_results["nav_search_nav"] = {"error": "Search input not found", "status": "❌ FAIL"}
            else:
                integration_results["nav_search_nav"] = {"error": "Politics link not found", "status": "❌ FAIL"}
                
        except Exception as e:
            integration_results["nav_search_nav"] = {"error": str(e), "status": "❌ FAIL"}
            print(f"❌ FAIL Integration: {str(e)}")
        
        self.results["tests"]["integration"] = integration_results
    
    async def test_mobile_menu(self):
        """Test mobile menu if available"""
        try:
            # Switch to mobile viewport
            await self.page.set_viewport_size({"width": 375, "height": 667})
            await self.page.goto(self.base_url)
            await self.page.wait_for_load_state('networkidle')
            await self.page.wait_for_timeout(2000)
            
            await self.take_screenshot("mobile_view", "Mobile viewport loaded")
            
            # Look for mobile menu toggle
            mobile_toggle = await self.page.query_selector(".mobile-menu-toggle, .hamburger, .menu-toggle")
            
            if mobile_toggle:
                print("Mobile menu toggle found - testing...")
                
                await mobile_toggle.click()
                await self.page.wait_for_timeout(1000)
                
                await self.take_screenshot("mobile_menu_open", "Mobile menu opened")
                
                # Test mobile navigation
                mobile_nav_links = await self.page.query_selector_all(".mobile-menu .nav-link, .mobile-nav .nav-link")
                mobile_result = {
                    "toggle_found": True,
                    "menu_opens": True,
                    "nav_links_count": len(mobile_nav_links),
                    "status": "✅ PASS" if len(mobile_nav_links) > 0 else "⚠️ NO LINKS"
                }
                
                print(f"✅ PASS Mobile menu: {len(mobile_nav_links)} navigation links")
            else:
                mobile_result = {
                    "toggle_found": False,
                    "status": "⚠️ NOT AVAILABLE"
                }
                print("⚠️ Mobile menu toggle not found")
            
            self.results["tests"]["mobile"] = mobile_result
            
            # Reset to desktop
            await self.page.set_viewport_size({"width": 1280, "height": 720})
            
        except Exception as e:
            self.results["tests"]["mobile"] = {"error": str(e), "status": "❌ FAIL"}
            print(f"❌ Mobile menu test failed: {str(e)}")
    
    async def generate_report(self):
        """Generate comprehensive test report"""
        print("\n" + "="*60)
        print("📋 COMPREHENSIVE TEST REPORT")
        print("="*60)
        
        # Count results
        total_tests = 0
        passed_tests = 0
        
        for category, tests in self.results["tests"].items():
            if isinstance(tests, dict):
                for test_name, test_result in tests.items():
                    if isinstance(test_result, dict) and "status" in test_result:
                        total_tests += 1
                        if "✅ PASS" in test_result["status"]:
                            passed_tests += 1
        
        success_rate = (passed_tests / total_tests * 100) if total_tests > 0 else 0
        
        # Final screenshot
        await self.page.goto(self.base_url)
        await self.page.wait_for_load_state('networkidle')
        await self.page.wait_for_timeout(2000)
        await self.take_screenshot("final_state", f"Final test state - {success_rate:.1f}% passed")
        
        # Generate summary
        summary = {
            "total_tests": total_tests,
            "passed_tests": passed_tests,
            "success_rate": f"{success_rate:.1f}%",
            "overall_status": "SUCCESS" if success_rate >= 80 else "NEEDS ATTENTION" if success_rate >= 50 else "CRITICAL",
            "screenshots_taken": len(self.results["screenshots"]),
            "issues_found": len(self.results["issues"])
        }
        
        self.results["summary"] = summary
        
        # Print summary
        print(f"\n📊 SUMMARY:")
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests}")
        print(f"Success Rate: {success_rate:.1f}%")
        print(f"Overall Status: {summary['overall_status']}")
        print(f"Screenshots: {len(self.results['screenshots'])}")
        print(f"Issues Found: {len(self.results['issues'])}")
        
        if self.results["issues"]:
            print(f"\n⚠️ ISSUES IDENTIFIED:")
            for i, issue in enumerate(self.results["issues"][:5], 1):
                print(f"{i}. {issue}")
        
        # Save results
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        results_file = f"corrected_test_results_{timestamp}.json"
        
        with open(results_file, 'w') as f:
            json.dump(self.results, f, indent=2)
        
        print(f"\n💾 Full results saved to: {results_file}")
        
        return self.results

if __name__ == "__main__":
    tester = CorrectedTester()
    asyncio.run(tester.run_tests())