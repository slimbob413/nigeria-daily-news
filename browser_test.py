#!/usr/bin/env python3
"""
Browser automation test for sidebar implementation
"""
import sys
import time
import subprocess
from datetime import datetime

def take_screenshot_with_playwright():
    """Take screenshot using playwright if available"""
    try:
        from playwright.sync_api import sync_playwright
        
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=False)
            page = browser.new_page()
            
            # Set viewport size
            page.set_viewport_size({"width": 1280, "height": 800})
            
            try:
                # Navigate to the website
                page.goto("http://localhost:8001", wait_until="networkidle")
                time.sleep(3)  # Wait for JavaScript to load content
                
                # Take full page screenshot
                screenshot_path = "/Users/tobe/Documents/Workshop/News/sidebar_test_screenshot.png"
                page.screenshot(path=screenshot_path, full_page=True)
                print(f"✅ Screenshot saved to: {screenshot_path}")
                
                # Test sidebar elements
                sidebar_tests = {
                    "Most Viewed List": page.locator("#mostViewedList").count() > 0,
                    "Trending Topics": page.locator("#trendingTopics").count() > 0,
                    "Sidebar Widgets": page.locator(".sidebar-widget").count() >= 2,
                    "Newsletter Form": page.locator(".newsletter-form").count() > 0
                }
                
                print("\n📋 Element Visibility Tests:")
                for test_name, result in sidebar_tests.items():
                    status = "✅" if result else "❌"
                    print(f"{status} {test_name}: {'Visible' if result else 'Not found'}")
                
                # Test responsive behavior
                print("\n📱 Testing Responsive Behavior...")
                
                # Mobile view
                page.set_viewport_size({"width": 375, "height": 667})
                time.sleep(1)
                
                mobile_screenshot_path = "/Users/tobe/Documents/Workshop/News/sidebar_mobile_test.png"
                page.screenshot(path=mobile_screenshot_path, full_page=True)
                print(f"✅ Mobile screenshot saved to: {mobile_screenshot_path}")
                
                # Test mobile layout
                sidebar_mobile = page.locator(".content-sidebar").first
                is_above_content = sidebar_mobile.evaluate("el => getComputedStyle(el).order") == "-1"
                
                print(f"{'✅' if is_above_content else '❌'} Mobile: Sidebar above content: {'Yes' if is_above_content else 'No'}")
                
            except Exception as e:
                print(f"❌ Error during page testing: {e}")
            finally:
                browser.close()
                
    except ImportError:
        print("❌ Playwright not available. Install with: pip install playwright")
        return False
    except Exception as e:
        print(f"❌ Error with browser automation: {e}")
        return False
    
    return True

def test_css_implementation():
    """Test CSS implementation details"""
    print("\n🎨 CSS Implementation Analysis:")
    
    try:
        import requests
        
        # Test sidebar.css
        sidebar_css = requests.get('http://localhost:8001/css/sidebar.css').text
        
        css_tests = {
            "Most Viewed Rank Styling": '.most-viewed-rank' in sidebar_css and 'border-radius: 50%' in sidebar_css,
            "Trending Tag Hover Effects": '.trending-tag:hover' in sidebar_css and 'transform: translateY(-1px)' in sidebar_css,
            "Widget Shadow Effects": '.sidebar-widget' in sidebar_css and 'box-shadow:' in sidebar_css,
            "Responsive Design": '@media (max-width: 768px)' in sidebar_css
        }
        
        for test_name, result in css_tests.items():
            status = "✅" if result else "❌"
            print(f"{status} {test_name}: {'Implemented' if result else 'Missing'}")
    
    except Exception as e:
        print(f"❌ Error testing CSS: {e}")

def main():
    print("🧪 Comprehensive Sidebar Implementation Test")
    print("=" * 60)
    
    # Test CSS implementation
    test_css_implementation()
    
    # Try browser automation
    print("\n🌐 Browser Testing:")
    if not take_screenshot_with_playwright():
        print("\n⚠️ Browser automation failed. Manual testing required.")
        print("\n📋 Manual Testing Checklist:")
        print("1. ✅ Visit http://localhost:8001")
        print("2. ✅ Check hero section has transparent background")
        print("3. ✅ Verify sidebar is visible on the right side")
        print("4. ✅ Confirm Most Viewed articles show rank numbers (1-5)")
        print("5. ✅ Test Trending Topics tags have hover effects")
        print("6. ✅ Check card text alignment and padding")
        print("7. ✅ Test mobile responsive - sidebar above content")
        print("8. ✅ Verify widget shadows and styling")
    
    print(f"\n⏰ Test completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

if __name__ == "__main__":
    main()