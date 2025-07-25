#!/usr/bin/env python3
"""
Test script to analyze the sidebar implementation
"""
import requests
import time
from datetime import datetime

def test_sidebar_implementation():
    """Test the sidebar implementation by checking the website"""
    
    print("🔍 Testing Sidebar Implementation")
    print("=" * 50)
    
    try:
        # Check if server is running
        response = requests.get('http://localhost:8001', timeout=10)
        if response.status_code == 200:
            print("✅ Server is running on localhost:8001")
            
            # Check for sidebar elements in HTML
            html_content = response.text
            
            # Test 1: Check if sidebar structure exists
            sidebar_checks = {
                'Sidebar container': 'class="content-sidebar sidebar"' in html_content,
                'Most Viewed widget': 'id="mostViewedList"' in html_content,
                'Trending Topics widget': 'id="trendingTopics"' in html_content,
                'Newsletter widget': 'class="sidebar-newsletter"' in html_content,
                'Social links': 'class="social-links"' in html_content
            }
            
            print("\n📋 Sidebar Structure Analysis:")
            for check, result in sidebar_checks.items():
                status = "✅" if result else "❌"
                print(f"{status} {check}: {'Found' if result else 'Missing'}")
            
            # Test 2: Check CSS files
            css_files = [
                'css/sidebar.css',
                'css/premium-visual.css',
                'css/landing-template-1.css'
            ]
            
            print("\n🎨 CSS Files Check:")
            for css_file in css_files:
                css_response = requests.get(f'http://localhost:8001/{css_file}')
                status = "✅" if css_response.status_code == 200 else "❌"
                print(f"{status} {css_file}: {'Loaded' if css_response.status_code == 200 else 'Failed'}")
            
            # Test 3: Check if hero background is transparent
            try:
                premium_css = requests.get('http://localhost:8001/css/premium-visual.css').text
                hero_transparent = 'background: transparent' in premium_css and '.landing-hero' in premium_css
                status = "✅" if hero_transparent else "❌"
                print(f"\n🎯 Hero Section Background:")
                print(f"{status} Background transparency: {'Applied' if hero_transparent else 'Not found'}")
            except:
                print("❌ Could not verify hero background transparency")
            
            # Test 4: Check main content grid
            try:
                landing_css = requests.get('http://localhost:8001/css/landing-template-1.css').text
                grid_layout = '.main-content-grid' in landing_css and 'grid-template-columns: 1fr 320px' in landing_css
                status = "✅" if grid_layout else "❌"
                print(f"\n📱 Layout Grid:")
                print(f"{status} Main content grid: {'Configured' if grid_layout else 'Missing'}")
            except:
                print("❌ Could not verify grid layout")
            
            # Test 5: Check responsive design
            try:
                responsive_checks = [
                    '@media (max-width: 1024px)' in landing_css,
                    'order: -1' in landing_css,  # Sidebar above content on mobile
                    'grid-template-columns: 1fr' in landing_css  # Single column on mobile
                ]
                responsive_ok = all(responsive_checks)
                status = "✅" if responsive_ok else "❌"
                print(f"\n📱 Responsive Design:")
                print(f"{status} Mobile layout: {'Configured' if responsive_ok else 'Issues found'}")
            except:
                print("❌ Could not verify responsive design")
            
            print(f"\n⏰ Test completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
            print("\n🎯 Next Steps:")
            print("1. Open http://localhost:8001 in your browser")
            print("2. Check sidebar widgets are populated with data")
            print("3. Test responsive behavior on mobile")
            print("4. Verify hover effects on trending topics")
            print("5. Confirm Most Viewed articles show rank numbers")
            
        else:
            print(f"❌ Server returned status code: {response.status_code}")
            
    except requests.ConnectionError:
        print("❌ Could not connect to server on localhost:8001")
        print("   Make sure the server is running with: python3 -m http.server 8001")
    except Exception as e:
        print(f"❌ Error during testing: {e}")

if __name__ == "__main__":
    test_sidebar_implementation()