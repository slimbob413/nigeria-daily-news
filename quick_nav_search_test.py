#!/usr/bin/env python3
"""
Quick Navigation and Search Test
Focused testing of core functionality with faster execution
"""

import asyncio
import json
import time
from datetime import datetime
from pathlib import Path
from playwright.async_api import async_playwright

class QuickTester:
    def __init__(self):
        self.base_url = "http://localhost:8006"
        self.results = {"timestamp": datetime.now().isoformat(), "tests": {}, "screenshots": []}
        
    async def take_screenshot(self, name, description=""):
        """Take screenshot"""
        timestamp = datetime.now().strftime("%H%M%S")
        filename = f"test_{name}_{timestamp}.png"
        await self.page.screenshot(path=filename)
        self.results["screenshots"].append({"name": name, "file": filename, "desc": description})
        print(f"📸 {filename} - {description}")
        return filename
    
    async def run_tests(self):
        """Run quick tests"""
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=False, slow_mo=300)
            context = await browser.new_context(viewport={'width': 1280, 'height': 720})
            self.page = await context.new_page()
            
            try:
                print("🚀 Quick Navigation & Search Test Starting...")
                
                # Load homepage
                await self.page.goto(self.base_url)
                await self.page.wait_for_load_state('networkidle', timeout=10000)
                await self.take_screenshot("homepage", "Initial homepage load")
                
                # Test 1: Navigation Links
                print("\n=== Testing Navigation ===")
                nav_results = {}
                
                links = ["politics", "business", "sports", "tech", "entertainment"]
                for category in links:
                    try:
                        # Click navigation link
                        selector = f"nav a[href='#{category}'], a[data-category='{category}'], .nav-link[onclick*='{category}']"
                        await self.page.click(selector, timeout=5000)
                        await self.page.wait_for_timeout(1000)
                        
                        # Check active state
                        active_link = await self.page.query_selector(f"{selector}.active")
                        is_active = active_link is not None
                        
                        # Count visible articles
                        visible_articles = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                        article_count = len(visible_articles)
                        
                        nav_results[category] = {
                            "clicked": True,
                            "active": is_active,
                            "articles": article_count,
                            "status": "✅ PASS" if is_active and article_count > 0 else "❌ FAIL"
                        }
                        
                        print(f"{nav_results[category]['status']} {category.title()}: {article_count} articles, active={is_active}")
                        
                    except Exception as e:
                        nav_results[category] = {"error": str(e), "status": "❌ FAIL"}
                        print(f"❌ FAIL {category.title()}: {str(e)}")
                
                await self.take_screenshot("navigation", "Navigation links tested")
                
                # Test 2: Search Functionality
                print("\n=== Testing Search ===")
                search_results = {}
                
                search_queries = ["politics", "business", "Nigeria"]
                for query in search_queries:
                    try:
                        # Find and use search input
                        search_input = await self.page.query_selector("#searchInput, .search-input, input[type='search'], input[placeholder*='Search']")
                        if search_input:
                            await search_input.clear()
                            await search_input.fill(query)
                            await self.page.wait_for_timeout(500)
                            
                            # Check for suggestions
                            suggestions = await self.page.query_selector_all(".search-suggestion, .suggestion-item")
                            suggestion_count = len(suggestions)
                            
                            # Perform search
                            await search_input.press('Enter')
                            await self.page.wait_for_timeout(1500)
                            
                            # Count results
                            results = await self.page.query_selector_all(".news-card:not([style*='display: none'])")
                            result_count = len(results)
                            
                            search_results[query] = {
                                "suggestions": suggestion_count,
                                "results": result_count,
                                "status": "✅ PASS" if result_count > 0 else "⚠️ PARTIAL"
                            }
                            
                            print(f"{search_results[query]['status']} Search '{query}': {result_count} results, {suggestion_count} suggestions")
                        else:
                            search_results[query] = {"error": "Search input not found", "status": "❌ FAIL"}
                            print(f"❌ FAIL Search '{query}': Input not found")
                            
                    except Exception as e:
                        search_results[query] = {"error": str(e), "status": "❌ FAIL"}
                        print(f"❌ FAIL Search '{query}': {str(e)}")
                
                await self.take_screenshot("search", "Search functionality tested")
                
                # Test 3: Integration Test (Navigation → Search)
                print("\n=== Testing Integration ===")
                try:
                    # Click Politics
                    await self.page.click("nav a[href='#politics'], a[data-category='politics']")
                    await self.page.wait_for_timeout(1000)
                    
                    politics_count = len(await self.page.query_selector_all(".news-card:not([style*='display: none'])"))
                    
                    # Search for business
                    search_input = await self.page.query_selector("#searchInput, .search-input, input[type='search']")
                    if search_input:
                        await search_input.fill("business")
                        await search_input.press('Enter')
                        await self.page.wait_for_timeout(1000)
                        
                        search_count = len(await self.page.query_selector_all(".news-card:not([style*='display: none'])"))
                        
                        integration_result = {
                            "politics_articles": politics_count,
                            "search_results": search_count,
                            "flow_works": True,
                            "status": "✅ PASS"
                        }
                        
                        print(f"✅ PASS Integration: Politics({politics_count}) → Search({search_count})")
                    else:
                        integration_result = {"error": "Search not found", "status": "❌ FAIL"}
                        print("❌ FAIL Integration: Search input not found")
                        
                except Exception as e:
                    integration_result = {"error": str(e), "status": "❌ FAIL"}
                    print(f"❌ FAIL Integration: {str(e)}")
                
                await self.take_screenshot("integration", "Integration test completed")
                
                # Compile results
                self.results["tests"] = {
                    "navigation": nav_results,
                    "search": search_results,
                    "integration": integration_result
                }
                
                # Calculate summary
                all_tests = []
                for category in self.results["tests"].values():
                    if isinstance(category, dict):
                        if "status" in category:
                            all_tests.append(category["status"])
                        else:
                            for test in category.values():
                                if isinstance(test, dict) and "status" in test:
                                    all_tests.append(test["status"])
                
                passed = sum(1 for status in all_tests if "PASS" in status)
                total = len(all_tests)
                success_rate = (passed / total * 100) if total > 0 else 0
                
                self.results["summary"] = {
                    "total_tests": total,
                    "passed": passed,
                    "success_rate": f"{success_rate:.1f}%",
                    "overall_status": "SUCCESS" if success_rate >= 80 else "NEEDS ATTENTION"
                }
                
                print(f"\n📊 SUMMARY:")
                print(f"Tests: {passed}/{total} passed ({success_rate:.1f}%)")
                print(f"Status: {self.results['summary']['overall_status']}")
                print(f"Screenshots: {len(self.results['screenshots'])}")
                
                # Save results
                with open(f"quick_test_results_{datetime.now().strftime('%H%M%S')}.json", 'w') as f:
                    json.dump(self.results, f, indent=2)
                
            except Exception as e:
                print(f"❌ Test failed: {str(e)}")
            finally:
                await browser.close()

if __name__ == "__main__":
    tester = QuickTester()
    asyncio.run(tester.run_tests())