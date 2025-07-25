#!/usr/bin/env python3
from playwright.sync_api import sync_playwright
import time

def detailed_analysis():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()
        
        try:
            page.goto('http://localhost:8000', wait_until='networkidle', timeout=30000)
            page.set_viewport_size({'width': 1400, 'height': 900})
            time.sleep(2)
            
            print('=== DETAILED WEBSITE ANALYSIS ===')
            
            # 1. Page Structure Analysis
            print('\n1. PAGE STRUCTURE:')
            print(f'   Title: {page.title()}')
            print(f'   URL: {page.url}')
            
            # 2. Visual Elements Analysis
            print('\n2. VISUAL ELEMENTS:')
            
            # Hero section
            hero = page.query_selector('.hero, .hero-section, .banner, header')
            if hero:
                hero_text = hero.inner_text()[:100] + '...' if len(hero.inner_text()) > 100 else hero.inner_text()
                print(f'   Hero: ✅ Found - "{hero_text}"')
            else:
                print('   Hero: ❌ Not found')
            
            # Navigation
            nav = page.query_selector('nav, .navbar, .navigation, .header-nav')
            if nav:
                nav_links = page.query_selector_all('nav a, .nav-link, .navbar a')
                print(f'   Navigation: ✅ Found with {len(nav_links)} links')
                if nav_links:
                    link_texts = [link.inner_text().strip() for link in nav_links[:5]]
                    print(f'   Nav items: {link_texts}')
            else:
                print('   Navigation: ❌ Not found')
            
            # Articles - try different selectors
            article_selectors = [
                '.article', '.news-item', '.post', '.card',
                '[class*="article"]', '[class*="news"]', '[class*="post"]',
                '.content-item', '.story', '.item'
            ]
            
            articles_found = []
            for selector in article_selectors:
                articles = page.query_selector_all(selector)
                if articles:
                    articles_found.append((selector, len(articles)))
            
            print(f'   Articles: {len(articles_found)} different selectors found articles')
            for selector, count in articles_found:
                print(f'     {selector}: {count} items')
            
            # 3. Category Filters Analysis
            print('\n3. CATEGORY FILTERS:')
            filter_selectors = [
                '.filter', '.category', '.tab', '[data-filter]',
                '.btn', 'button', '.category-btn', '.filter-btn',
                '[class*="filter"]', '[class*="category"]'
            ]
            
            filters_found = []
            for selector in filter_selectors:
                filters = page.query_selector_all(selector)
                if filters:
                    filters_found.append((selector, len(filters)))
            
            print(f'   Filters: {len(filters_found)} different selectors found filters')
            for selector, count in filters_found:
                print(f'     {selector}: {count} items')
            
            # Test clicking on buttons/filters if found
            buttons = page.query_selector_all('button, .btn, [role="button"]')
            if buttons:
                print(f'   Interactive elements: {len(buttons)} buttons/clickable items found')
                
                # Try to click the first few buttons to test functionality
                for i, button in enumerate(buttons[:3]):
                    try:
                        button_text = button.inner_text().strip()
                        if button_text:
                            print(f'   Testing button {i+1}: "{button_text}"')
                            
                            # Get page state before click
                            before_html = page.inner_html('body')
                            before_hash = hash(before_html)
                            
                            # Click the button
                            button.click()
                            time.sleep(1)
                            
                            # Get page state after click
                            after_html = page.inner_html('body')
                            after_hash = hash(after_html)
                            
                            if before_hash != after_hash:
                                print(f'     ✅ Button "{button_text}" caused page changes')
                            else:
                                print(f'     ⚠️ Button "{button_text}" - no visible changes')
                    except Exception as e:
                        print(f'     ❌ Error testing button {i+1}: {str(e)}')
            
            # 4. Responsive Elements Analysis
            print('\n4. RESPONSIVE BEHAVIOR:')
            viewports = [
                {'name': 'Mobile', 'width': 375, 'height': 667},
                {'name': 'Tablet', 'width': 768, 'height': 1024},
                {'name': 'Desktop', 'width': 1400, 'height': 900}
            ]
            
            for viewport in viewports:
                page.set_viewport_size({'width': viewport['width'], 'height': viewport['height']})
                time.sleep(0.5)
                
                mobile_menu = page.query_selector('.mobile-menu, .hamburger, .menu-toggle, .navbar-toggler, .btn-menu')
                sidebar = page.query_selector('.sidebar, .offcanvas, .drawer')
                
                print(f'   {viewport["name"]} ({viewport["width"]}px):')
                print(f'     Mobile menu toggle: {"✅" if mobile_menu else "❌"}')
                print(f'     Sidebar/drawer: {"✅" if sidebar else "❌"}')
            
            # 5. Color Scheme Analysis
            print('\n5. VISUAL STYLING:')
            page.set_viewport_size({'width': 1400, 'height': 900})
            
            body_bg = page.evaluate('getComputedStyle(document.body).backgroundColor')
            body_color = page.evaluate('getComputedStyle(document.body).color')
            
            print(f'   Body background: {body_bg}')
            print(f'   Body text color: {body_color}')
            
            # Check for animations/transitions
            print('\n6. ANIMATIONS & INTERACTIONS:')
            elements_with_transitions = page.evaluate('''
                Array.from(document.querySelectorAll('*'))
                    .slice(0, 100)
                    .filter(el => {
                        const transition = getComputedStyle(el).transition;
                        return transition && transition !== 'all 0s ease 0s';
                    }).length;
            ''')
            
            print(f'   Elements with transitions: {elements_with_transitions}')
            
            # Check for hover effects
            hover_elements = page.evaluate('''
                Array.from(document.styleSheets)
                    .map(sheet => {
                        try {
                            return Array.from(sheet.cssRules || sheet.rules || [])
                                .filter(rule => rule.selectorText && rule.selectorText.includes(':hover'))
                                .length;
                        } catch(e) { return 0; }
                    })
                    .reduce((a, b) => a + b, 0);
            ''')
            
            print(f'   CSS hover rules: {hover_elements}')
            
            print('\n=== ANALYSIS COMPLETE ===')
            
        except Exception as e:
            print(f'Error during detailed analysis: {str(e)}')
        
        finally:
            browser.close()

if __name__ == "__main__":
    detailed_analysis()