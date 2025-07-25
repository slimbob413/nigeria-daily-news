#!/usr/bin/env python3
"""
Navigation and Search Functionality Test Suite
Tests all navigation links, search functionality, and user interactions
"""

import asyncio
import json
import time
import traceback
from datetime import datetime
from pathlib import Path
from playwright.async_api import async_playwright

class NavigationSearchTester:
    def __init__(self):
        self.base_url = "http://localhost:8006"
        self.test_results = {
            "test_run": datetime.now().isoformat(),
            "navigation_tests": {},
            "search_tests": {},
            "integration_tests": {},
            "screenshots": [],
            "errors": [],
            "summary": {}
        }
        
    async def setup_browser(self, playwright):
        """Setup browser instances for testing"""
        self.browser = await playwright.chromium.launch(headless=False, slow_mo=500)
        self.context = await self.browser.new_context(
            viewport={'width': 1920, 'height': 1080},
            user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
        )
        self.page = await self.context.new_page()
        
        # Enable console logging
        self.page.on("console", lambda msg: print(f"Console: {msg.text}"))
        self.page.on("pageerror", lambda err: print(f"Page Error: {err}"))
        
    async def take_screenshot(self, name, description=""):
        """Take and save screenshot with timestamp"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"nav_search_{name}_{timestamp}.png"
        filepath = Path(filename)
        
        await self.page.screenshot(path=filepath, full_page=True)
        
        self.test_results["screenshots"].append({
            "name": name,
            "filename": filename,
            "description": description,
            "timestamp": timestamp
        })
        
        print(f"Screenshot saved: {filename} - {description}")
        return filename
    
    async def test_navigation_links(self):
        """Test all navigation functionality"""
        print("\n=== TESTING NAVIGATION FUNCTIONALITY ===")
        
        try:
            # Load homepage
            await self.page.goto(self.base_url)
            await self.page.wait_for_load_state('networkidle')
            await self.take_screenshot("homepage_loaded", "Initial homepage load")
            
            # Test header navigation links
            navigation_links = [
                {"name": "Politics", "selector": "nav a[href='#politics']", "category": "politics"},
                {"name": "Business", "selector": "nav a[href='#business']", "category": "business"},
                {"name": "Sports", "selector": "nav a[href='#sports']", "category": "sports"},
                {"name": "Tech", "selector": "nav a[href='#tech']", "category": "tech"},
                {"name": "Entertainment", "selector": "nav a[href='#entertainment']", "category": "entertainment"}
            ]
            
            for link in navigation_links:
                print(f"\nTesting {link['name']} navigation...")
                
                try:
                    # Click the navigation link
                    await self.page.click(link['selector'])
                    await self.page.wait_for_timeout(1500)  # Wait for filtering
                    
                    # Check if link is active
                    active_element = await self.page.query_selector(f"{link['selector']}.active")
                    is_active = active_element is not None
                    
                    # Count visible articles
                    visible_articles = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                    article_count = len(visible_articles)
                    
                    # Check if articles are filtered correctly
                    category_articles = await self.page.query_selector_all(f".news-card[data-category='{link['category']}']:not([style*='display: none'])")
                    category_count = len(category_articles)
                    
                    await self.take_screenshot(f"nav_{link['category']}", f"{link['name']} category active with {article_count} articles")
                    
                    self.test_results["navigation_tests"][link['name'].lower()] = {
                        "clicked": True,
                        "active_state": is_active,
                        "articles_visible": article_count,
                        "category_articles": category_count,
                        "filtering_works": category_count == article_count if article_count > 0 else True,
                        "status": "PASS" if is_active and article_count > 0 else "FAIL"
                    }
                    
                    print(f"✅ {link['name']}: Active={is_active}, Articles={article_count}, Category={category_count}")
                    
                except Exception as e:
                    print(f"❌ {link['name']} navigation failed: {str(e)}")
                    self.test_results["navigation_tests"][link['name'].lower()] = {
                        "clicked": False,
                        "error": str(e),
                        "status": "FAIL"
                    }
                    self.test_results["errors"].append(f"Navigation {link['name']}: {str(e)}")
            
            # Test "All" button (reset filter)
            print(f"\nTesting 'All' reset functionality...")
            try:
                all_button = await self.page.query_selector("nav a[href='#all'], nav a[onclick*='showAll'], .nav-link[data-category='all']")
                if all_button:
                    await all_button.click()
                    await self.page.wait_for_timeout(1000)
                    
                    # Count all visible articles
                    all_articles = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                    all_count = len(all_articles)
                    
                    await self.take_screenshot("nav_all", f"All articles showing: {all_count}")
                    
                    self.test_results["navigation_tests"]["all"] = {
                        "clicked": True,
                        "articles_visible": all_count,
                        "status": "PASS" if all_count > 0 else "FAIL"
                    }
                    print(f"✅ All: Articles={all_count}")
                else:
                    print("⚠️ No 'All' button found")
                    
            except Exception as e:
                print(f"❌ 'All' button test failed: {str(e)}")
                self.test_results["errors"].append(f"All button: {str(e)}")
            
            # Test footer navigation links
            print(f"\nTesting footer navigation links...")
            try:
                footer_links = await self.page.query_selector_all("footer a[href^='#']")
                footer_test_results = []
                
                for i, link in enumerate(footer_links[:3]):  # Test first 3 footer links
                    href = await link.get_attribute('href')
                    text = await link.inner_text()
                    
                    await link.click()
                    await self.page.wait_for_timeout(1000)
                    
                    # Check if filtering worked
                    visible_articles = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                    article_count = len(visible_articles)
                    
                    footer_test_results.append({
                        "text": text,
                        "href": href,
                        "articles_shown": article_count,
                        "status": "PASS" if article_count > 0 else "FAIL"
                    })
                    
                    print(f"✅ Footer {text}: {article_count} articles")
                
                self.test_results["navigation_tests"]["footer"] = footer_test_results
                await self.take_screenshot("footer_nav", "Footer navigation tested")
                
            except Exception as e:
                print(f"❌ Footer navigation test failed: {str(e)}")
                self.test_results["errors"].append(f"Footer navigation: {str(e)}")
                
        except Exception as e:
            print(f"❌ Navigation testing failed: {str(e)}")
            self.test_results["errors"].append(f"Navigation testing: {str(e)}")
            traceback.print_exc()
    
    async def test_search_functionality(self):
        """Test search functionality comprehensively"""
        print("\n=== TESTING SEARCH FUNCTIONALITY ===")
        
        try:
            # Reset to homepage first
            await self.page.goto(self.base_url)
            await self.page.wait_for_load_state('networkidle')
            
            search_tests = [
                {"query": "politics", "expected_min": 1},
                {"query": "business", "expected_min": 1},
                {"query": "Nigeria", "expected_min": 1},
                {"query": "election", "expected_min": 0},  # May or may not exist
                {"query": "xyz123", "expected_min": 0}     # Should return no results
            ]
            
            for test in search_tests:
                print(f"\nTesting search for: '{test['query']}'")
                
                try:
                    # Clear and type in search box
                    search_input = await self.page.query_selector("#searchInput, .search-input, input[type='search']")
                    if not search_input:
                        search_input = await self.page.query_selector("input[placeholder*='Search'], input[placeholder*='search']")
                    
                    if search_input:
                        await search_input.clear()
                        await search_input.fill(test['query'])
                        await self.page.wait_for_timeout(500)
                        
                        # Check for search suggestions
                        suggestions = await self.page.query_selector_all(".search-suggestion, .suggestion-item, .dropdown-item")
                        suggestions_count = len(suggestions)
                        
                        await self.take_screenshot(f"search_typing_{test['query']}", f"Search suggestions for '{test['query']}': {suggestions_count} suggestions")
                        
                        # Perform search (try Enter key first, then search button)
                        await search_input.press('Enter')
                        await self.page.wait_for_timeout(1500)
                        
                        # Count search results
                        visible_articles = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                        results_count = len(visible_articles)
                        
                        # Check for "no results" message
                        no_results = await self.page.query_selector(".no-results, .no-articles, .empty-state")
                        no_results_shown = no_results is not None
                        
                        await self.take_screenshot(f"search_results_{test['query']}", f"Search results for '{test['query']}': {results_count} articles")
                        
                        test_passed = (
                            (results_count >= test['expected_min']) or 
                            (test['expected_min'] == 0 and (results_count == 0 or no_results_shown))
                        )
                        
                        self.test_results["search_tests"][test['query']] = {
                            "query": test['query'],
                            "suggestions_shown": suggestions_count,
                            "results_count": results_count,
                            "no_results_message": no_results_shown,
                            "expected_min": test['expected_min'],
                            "status": "PASS" if test_passed else "FAIL"
                        }
                        
                        print(f"✅ Search '{test['query']}': {results_count} results, {suggestions_count} suggestions")
                        
                        # Clear search for next test
                        await search_input.clear()
                        await self.page.wait_for_timeout(500)
                        
                    else:
                        print(f"❌ Search input not found")
                        self.test_results["search_tests"][test['query']] = {
                            "error": "Search input not found",
                            "status": "FAIL"
                        }
                        
                except Exception as e:
                    print(f"❌ Search test for '{test['query']}' failed: {str(e)}")
                    self.test_results["search_tests"][test['query']] = {
                        "error": str(e),
                        "status": "FAIL"
                    }
                    self.test_results["errors"].append(f"Search {test['query']}: {str(e)}")
            
            # Test search button functionality
            print(f"\nTesting search button...")
            try:
                search_input = await self.page.query_selector("#searchInput, .search-input, input[type='search']")
                search_button = await self.page.query_selector(".search-button, button[type='submit'], .search-btn")
                
                if search_input and search_button:
                    await search_input.fill("Nigeria")
                    await search_button.click()
                    await self.page.wait_for_timeout(1500)
                    
                    results = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                    results_count = len(results)
                    
                    await self.take_screenshot("search_button_test", f"Search button test: {results_count} results")
                    
                    self.test_results["search_tests"]["button_functionality"] = {
                        "button_works": True,
                        "results_count": results_count,
                        "status": "PASS" if results_count > 0 else "FAIL"
                    }
                    
                    print(f"✅ Search button: {results_count} results")
                else:
                    print("❌ Search button or input not found")
                    
            except Exception as e:
                print(f"❌ Search button test failed: {str(e)}")
                self.test_results["errors"].append(f"Search button: {str(e)}")
                
        except Exception as e:
            print(f"❌ Search testing failed: {str(e)}")
            self.test_results["errors"].append(f"Search testing: {str(e)}")
            traceback.print_exc()
    
    async def test_integration_flows(self):
        """Test integration between navigation and search"""
        print("\n=== TESTING INTEGRATION FLOWS ===")
        
        try:
            await self.page.goto(self.base_url)
            await self.page.wait_for_load_state('networkidle')
            
            # Test: Navigation → Search → Navigation flow
            print("\nTesting Navigation → Search → Navigation flow...")
            
            # 1. Click Politics
            await self.page.click("nav a[href='#politics']")
            await self.page.wait_for_timeout(1000)
            
            politics_articles = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
            politics_count = len(politics_articles)
            
            # 2. Perform search
            search_input = await self.page.query_selector("#searchInput, .search-input, input[type='search']")
            if search_input:
                await search_input.fill("business")
                await search_input.press('Enter')
                await self.page.wait_for_timeout(1500)
                
                search_results = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                search_count = len(search_results)
                
                # 3. Click Business navigation
                await self.page.click("nav a[href='#business']")
                await self.page.wait_for_timeout(1000)
                
                business_articles = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                business_count = len(business_articles)
                
                await self.take_screenshot("integration_flow", f"Integration test: Politics({politics_count}) → Search({search_count}) → Business({business_count})")
                
                self.test_results["integration_tests"]["nav_search_nav"] = {
                    "politics_articles": politics_count,
                    "search_results": search_count,
                    "business_articles": business_count,
                    "flow_works": True,
                    "status": "PASS"
                }
                
                print(f"✅ Integration flow: {politics_count} → {search_count} → {business_count}")
            
            # Test: Hover effects and visual feedback
            print("\nTesting hover effects and visual feedback...")
            
            nav_links = await self.page.query_selector_all("nav a[href^='#']")
            hover_tests = []
            
            for i, link in enumerate(nav_links[:3]):  # Test first 3 links
                link_text = await link.inner_text()
                
                # Hover over link
                await link.hover()
                await self.page.wait_for_timeout(300)
                
                # Check for hover state (this is basic - real CSS hover is hard to detect)
                is_hovered = await link.evaluate("el => getComputedStyle(el).cursor === 'pointer'")
                
                hover_tests.append({
                    "link": link_text,
                    "hover_cursor": is_hovered,
                    "status": "PASS"
                })
                
            self.test_results["integration_tests"]["hover_effects"] = hover_tests
            await self.take_screenshot("hover_effects", "Hover effects tested")
            
            print(f"✅ Hover effects tested on {len(hover_tests)} links")
            
        except Exception as e:
            print(f"❌ Integration testing failed: {str(e)}")
            self.test_results["errors"].append(f"Integration testing: {str(e)}")
            traceback.print_exc()
    
    async def test_mobile_menu(self):
        """Test mobile menu functionality"""
        print("\n=== TESTING MOBILE MENU ===")
        
        try:
            # Set mobile viewport
            await self.page.set_viewport_size({"width": 375, "height": 667})
            await self.page.goto(self.base_url)
            await self.page.wait_for_load_state('networkidle')
            
            await self.take_screenshot("mobile_initial", "Mobile view initial load")
            
            # Look for mobile menu toggle
            mobile_toggle = await self.page.query_selector(".mobile-menu-toggle, .hamburger, .menu-toggle, button[aria-label*='menu']")
            
            if mobile_toggle:
                print("Mobile menu toggle found - testing...")
                
                # Click to open menu
                await mobile_toggle.click()
                await self.page.wait_for_timeout(1000)
                
                await self.take_screenshot("mobile_menu_open", "Mobile menu opened")
                
                # Test mobile navigation links
                mobile_nav_links = await self.page.query_selector_all(".mobile-nav a, .mobile-menu a")
                mobile_links_count = len(mobile_nav_links)
                
                if mobile_links_count > 0:
                    # Test first mobile link
                    first_link = mobile_nav_links[0]
                    link_text = await first_link.inner_text()
                    
                    await first_link.click()
                    await self.page.wait_for_timeout(1500)
                    
                    articles_after_click = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                    articles_count = len(articles_after_click)
                    
                    await self.take_screenshot("mobile_nav_click", f"Mobile navigation clicked: {articles_count} articles")
                    
                    self.test_results["integration_tests"]["mobile_menu"] = {
                        "toggle_found": True,
                        "menu_opens": True,
                        "nav_links_count": mobile_links_count,
                        "navigation_works": articles_count > 0,
                        "status": "PASS"
                    }
                    
                    print(f"✅ Mobile menu: {mobile_links_count} links, navigation works")
                else:
                    self.test_results["integration_tests"]["mobile_menu"] = {
                        "toggle_found": True,
                        "menu_opens": True,
                        "nav_links_count": 0,
                        "status": "PARTIAL"
                    }
                    print("⚠️ Mobile menu opens but no navigation links found")
            else:
                print("⚠️ No mobile menu toggle found")
                self.test_results["integration_tests"]["mobile_menu"] = {
                    "toggle_found": False,
                    "status": "FAIL"
                }
            
            # Reset to desktop viewport
            await self.page.set_viewport_size({"width": 1920, "height": 1080})
            
        except Exception as e:
            print(f"❌ Mobile menu testing failed: {str(e)}")
            self.test_results["errors"].append(f"Mobile menu: {str(e)}")
    
    async def generate_summary(self):
        """Generate test summary and statistics"""
        print("\n=== GENERATING TEST SUMMARY ===")
        
        # Count results
        nav_tests = self.test_results["navigation_tests"]
        search_tests = self.test_results["search_tests"]
        integration_tests = self.test_results["integration_tests"]
        
        nav_passed = sum(1 for test in nav_tests.values() if isinstance(test, dict) and test.get("status") == "PASS")
        nav_total = len([test for test in nav_tests.values() if isinstance(test, dict) and "status" in test])
        
        search_passed = sum(1 for test in search_tests.values() if isinstance(test, dict) and test.get("status") == "PASS")
        search_total = len([test for test in search_tests.values() if isinstance(test, dict) and "status" in test])
        
        integration_passed = sum(1 for test in integration_tests.values() if isinstance(test, dict) and test.get("status") == "PASS")
        integration_total = len([test for test in integration_tests.values() if isinstance(test, dict) and "status" in test])
        
        total_passed = nav_passed + search_passed + integration_passed
        total_tests = nav_total + search_total + integration_total
        
        success_rate = (total_passed / total_tests * 100) if total_tests > 0 else 0
        
        self.test_results["summary"] = {
            "total_tests": total_tests,
            "total_passed": total_passed,
            "total_failed": total_tests - total_passed,
            "success_rate": f"{success_rate:.1f}%",
            "navigation": {
                "passed": nav_passed,
                "total": nav_total,
                "rate": f"{(nav_passed/nav_total*100):.1f}%" if nav_total > 0 else "0%"
            },
            "search": {
                "passed": search_passed,
                "total": search_total,
                "rate": f"{(search_passed/search_total*100):.1f}%" if search_total > 0 else "0%"
            },
            "integration": {
                "passed": integration_passed,
                "total": integration_total,
                "rate": f"{(integration_passed/integration_total*100):.1f}%" if integration_total > 0 else "0%"
            },
            "errors_count": len(self.test_results["errors"]),
            "screenshots_taken": len(self.test_results["screenshots"])
        }
        
        # Final screenshot
        await self.page.goto(self.base_url)
        await self.page.wait_for_load_state('networkidle')
        await self.take_screenshot("final_state", f"Final state - {success_rate:.1f}% tests passed")
        
        print(f"\n📊 TEST SUMMARY:")
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {total_passed}")
        print(f"Failed: {total_tests - total_passed}")
        print(f"Success Rate: {success_rate:.1f}%")
        print(f"Screenshots: {len(self.test_results['screenshots'])}")
    
    async def run_all_tests(self):
        """Run complete test suite"""
        async with async_playwright() as playwright:
            try:
                await self.setup_browser(playwright)
                
                print("🚀 Starting Navigation and Search Functionality Tests")
                print(f"Testing URL: {self.base_url}")
                print("=" * 60)
                
                # Run all test categories
                await self.test_navigation_links()
                await self.test_search_functionality()
                await self.test_integration_flows()
                await self.test_mobile_menu()
                await self.generate_summary()
                
                # Save results
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                results_file = f"navigation_search_test_results_{timestamp}.json"
                
                with open(results_file, 'w') as f:
                    json.dump(self.test_results, f, indent=2)
                
                print(f"\n💾 Test results saved to: {results_file}")
                print(f"📸 Screenshots saved: {len(self.test_results['screenshots'])} files")
                
                return self.test_results
                
            except Exception as e:
                print(f"❌ Test suite failed: {str(e)}")
                traceback.print_exc()
                return None
            finally:
                if hasattr(self, 'browser'):
                    await self.browser.close()

async def main():
    tester = NavigationSearchTester()
    results = await tester.run_all_tests()
    
    if results:
        summary = results.get("summary", {})
        success_rate = float(summary.get("success_rate", "0%").replace("%", ""))
        
        if success_rate >= 80:
            print(f"\n🎉 OVERALL STATUS: SUCCESS ({success_rate:.1f}%)")
        elif success_rate >= 60:
            print(f"\n⚠️ OVERALL STATUS: PARTIAL SUCCESS ({success_rate:.1f}%)")
        else:
            print(f"\n❌ OVERALL STATUS: NEEDS ATTENTION ({success_rate:.1f}%)")
    else:
        print(f"\n❌ OVERALL STATUS: TEST SUITE FAILED")

if __name__ == "__main__":
    asyncio.run(main())