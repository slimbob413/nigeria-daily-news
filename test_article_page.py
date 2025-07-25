#!/usr/bin/env python3
"""
Article Page Testing Script
Comprehensive testing of the Nigeria news website article page functionality
"""

import asyncio
import sys
import time
from datetime import datetime
from playwright.async_api import async_playwright, expect
import json
import os

class ArticlePageTester:
    def __init__(self):
        self.test_results = {
            'timestamp': datetime.now().isoformat(),
            'tests': [],
            'summary': {
                'total': 0,
                'passed': 0,
                'failed': 0,
                'warnings': 0
            },
            'screenshots': [],
            'performance': {}
        }
        self.base_url = "http://localhost:8003"
        self.article_url = f"{self.base_url}/article.html?id=naira-strengthens-against-dollar"
        
    def log_test(self, test_name, status, message="", details=None):
        """Log test result"""
        test_result = {
            'name': test_name,
            'status': status,
            'message': message,
            'timestamp': datetime.now().isoformat(),
            'details': details or {}
        }
        self.test_results['tests'].append(test_result)
        self.test_results['summary']['total'] += 1
        self.test_results['summary'][status] += 1
        
        status_icon = "✅" if status == "passed" else "❌" if status == "failed" else "⚠️"
        print(f"{status_icon} {test_name}: {message}")
        
    async def take_screenshot(self, page, name, device_type="desktop"):
        """Take and save screenshot"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"article_page_{device_type}_{name}_{timestamp}.png"
        filepath = os.path.join(os.getcwd(), filename)
        
        await page.screenshot(path=filepath, full_page=True)
        
        screenshot_info = {
            'name': name,
            'device_type': device_type,
            'filename': filename,
            'timestamp': timestamp
        }
        self.test_results['screenshots'].append(screenshot_info)
        print(f"📸 Screenshot saved: {filename}")
        return filename

    async def test_page_load_and_basic_structure(self, page):
        """Test basic page load and HTML structure"""
        try:
            # Navigate to article page
            response = await page.goto(self.article_url, wait_until="networkidle")
            
            if response.status != 200:
                self.log_test("Page Load", "failed", f"HTTP {response.status}")
                return False
                
            # Check page title
            title = await page.title()
            if "Nigeria Daily News" not in title:
                self.log_test("Page Title", "warning", f"Title: {title}")
            else:
                self.log_test("Page Title", "passed", f"Title: {title}")
            
            # Check main structure elements
            main_element = page.locator('main#article-content')
            await expect(main_element).to_be_visible()
            self.log_test("Main Content Area", "passed", "Article main container is visible")
            
            # Check header
            header = page.locator('header#mainHeader')
            await expect(header).to_be_visible()
            self.log_test("Header", "passed", "Header is visible")
            
            # Check footer
            footer = page.locator('footer#mainFooter')
            await expect(footer).to_be_visible()
            self.log_test("Footer", "passed", "Footer is visible")
            
            return True
            
        except Exception as e:
            self.log_test("Page Load", "failed", str(e))
            return False

    async def test_breadcrumb_navigation(self, page):
        """Test breadcrumb navigation functionality"""
        try:
            # Check breadcrumb presence
            breadcrumb = page.locator('nav.breadcrumb')
            await expect(breadcrumb).to_be_visible()
            
            # Check breadcrumb structure
            breadcrumb_items = page.locator('.breadcrumb-list li')
            count = await breadcrumb_items.count()
            
            if count >= 3:  # Home > Category > Current
                self.log_test("Breadcrumb Structure", "passed", f"Found {count} breadcrumb items")
            else:
                self.log_test("Breadcrumb Structure", "warning", f"Only {count} breadcrumb items found")
            
            # Test home link
            home_link = page.locator('.breadcrumb-link[href="index.html"]')
            if await home_link.count() > 0:
                self.log_test("Breadcrumb Home Link", "passed", "Home link present")
            else:
                self.log_test("Breadcrumb Home Link", "failed", "Home link not found")
                
            # Check category display
            category_element = page.locator('#articleCategory')
            await expect(category_element).to_be_visible()
            category_text = await category_element.text_content()
            
            if category_text and category_text != "Category":
                self.log_test("Breadcrumb Category", "passed", f"Category: {category_text}")
            else:
                self.log_test("Breadcrumb Category", "warning", "Category not loaded or using placeholder")
                
        except Exception as e:
            self.log_test("Breadcrumb Navigation", "failed", str(e))

    async def test_article_header(self, page):
        """Test article header content loading"""
        try:
            # Wait for content to load
            await page.wait_for_timeout(2000)
            
            # Test article title
            title_element = page.locator('#articleTitle')
            await expect(title_element).to_be_visible()
            title = await title_element.text_content()
            
            if title and title != "Article Title":
                self.log_test("Article Title", "passed", f"Title loaded: {title[:50]}...")
            else:
                self.log_test("Article Title", "warning", "Title not loaded or using placeholder")
            
            # Test article excerpt
            excerpt_element = page.locator('#articleExcerpt')
            await expect(excerpt_element).to_be_visible()
            excerpt = await excerpt_element.text_content()
            
            if excerpt and "will be loaded here" not in excerpt:
                self.log_test("Article Excerpt", "passed", "Excerpt loaded")
            else:
                self.log_test("Article Excerpt", "warning", "Excerpt not loaded")
            
            # Test category badge
            category_badge = page.locator('#articleCategoryBadge')
            await expect(category_badge).to_be_visible()
            category = await category_badge.text_content()
            
            if category and category != "Category":
                self.log_test("Category Badge", "passed", f"Category: {category}")
            else:
                self.log_test("Category Badge", "warning", "Category badge not loaded")
            
            # Test author information
            author_name = page.locator('#authorName')
            await expect(author_name).to_be_visible()
            author_text = await author_name.text_content()
            
            if author_text and author_text != "Author Name":
                self.log_test("Author Name", "passed", f"Author: {author_text}")
            else:
                self.log_test("Author Name", "warning", "Author name not loaded")
            
            # Test author avatar
            author_avatar = page.locator('#authorAvatar')
            await expect(author_avatar).to_be_visible()
            avatar_src = await author_avatar.get_attribute('src')
            
            if avatar_src and "avatar-placeholder.svg" not in avatar_src:
                self.log_test("Author Avatar", "passed", "Author avatar loaded")
            else:
                self.log_test("Author Avatar", "warning", "Using placeholder avatar")
            
            # Test publish date
            publish_date = page.locator('#publishDate')
            await expect(publish_date).to_be_visible()
            date_text = await publish_date.text_content()
            
            if date_text and date_text != "Date":
                self.log_test("Publish Date", "passed", f"Date: {date_text}")
            else:
                self.log_test("Publish Date", "warning", "Publish date not loaded")
            
            # Test read time and views
            read_time = page.locator('#readTime')
            views = page.locator('#articleViews')
            
            await expect(read_time).to_be_visible()
            await expect(views).to_be_visible()
            
            read_time_text = await read_time.text_content()
            views_text = await views.text_content()
            
            self.log_test("Read Time & Views", "passed", f"Read time: {read_time_text}, Views: {views_text}")
            
        except Exception as e:
            self.log_test("Article Header", "failed", str(e))

    async def test_article_body_content(self, page):
        """Test article body content loading"""
        try:
            # Wait for content to load
            await page.wait_for_timeout(2000)
            
            # Test featured image
            featured_image = page.locator('#articleImage')
            await expect(featured_image).to_be_visible()
            
            image_src = await featured_image.get_attribute('src')
            if image_src and "placeholder.svg" not in image_src:
                self.log_test("Featured Image", "passed", "Article image loaded")
            else:
                self.log_test("Featured Image", "warning", "Using placeholder image")
            
            # Test image caption
            image_caption = page.locator('#imageCaption')
            await expect(image_caption).to_be_visible()
            caption_text = await image_caption.text_content()
            
            if caption_text and "will be loaded here" not in caption_text:
                self.log_test("Image Caption", "passed", "Image caption loaded")
            else:
                self.log_test("Image Caption", "warning", "Image caption not loaded")
            
            # Test article body
            article_body = page.locator('#articleBody')
            await expect(article_body).to_be_visible()
            
            # Check for content presence
            paragraphs = page.locator('#articleBody p')
            paragraph_count = await paragraphs.count()
            
            if paragraph_count > 0:
                self.log_test("Article Body Content", "passed", f"Found {paragraph_count} paragraphs")
                
                # Check for rich content elements
                headings = await page.locator('#articleBody h2, #articleBody h3').count()
                lists = await page.locator('#articleBody ul, #articleBody ol').count()
                blockquotes = await page.locator('#articleBody blockquote').count()
                
                content_details = {
                    'paragraphs': paragraph_count,
                    'headings': headings,
                    'lists': lists,
                    'blockquotes': blockquotes
                }
                
                self.log_test("Rich Content Elements", "passed", 
                            f"Headings: {headings}, Lists: {lists}, Quotes: {blockquotes}",
                            content_details)
            else:
                self.log_test("Article Body Content", "failed", "No content paragraphs found")
                
        except Exception as e:
            self.log_test("Article Body Content", "failed", str(e))

    async def test_article_tags(self, page):
        """Test article tags display"""
        try:
            # Wait for tags to load
            await page.wait_for_timeout(2000)
            
            tags_container = page.locator('#articleTags')
            await expect(tags_container).to_be_visible()
            
            # Check for tag elements
            tags = page.locator('#articleTags .article-tag')
            tag_count = await tags.count()
            
            if tag_count > 0:
                self.log_test("Article Tags", "passed", f"Found {tag_count} tags")
                
                # Get tag texts
                tag_texts = []
                for i in range(min(tag_count, 5)):  # Limit to first 5 tags
                    tag_text = await tags.nth(i).text_content()
                    tag_texts.append(tag_text)
                
                self.log_test("Tag Content", "passed", f"Tags: {', '.join(tag_texts)}")
            else:
                self.log_test("Article Tags", "warning", "No tags found")
                
        except Exception as e:
            self.log_test("Article Tags", "failed", str(e))

    async def test_social_sharing_buttons(self, page):
        """Test social sharing functionality"""
        try:
            share_section = page.locator('.article-share')
            await expect(share_section).to_be_visible()
            
            # Test individual share buttons
            share_buttons = {
                'Facebook': '.share-facebook',
                'Twitter': '.share-twitter', 
                'WhatsApp': '.share-whatsapp',
                'Copy Link': '.share-copy'
            }
            
            working_buttons = 0
            for button_name, selector in share_buttons.items():
                button = page.locator(selector)
                if await button.count() > 0:
                    await expect(button).to_be_visible()
                    working_buttons += 1
                    
            if working_buttons == len(share_buttons):
                self.log_test("Social Share Buttons", "passed", f"All {working_buttons} share buttons present")
            else:
                self.log_test("Social Share Buttons", "warning", f"Only {working_buttons}/{len(share_buttons)} buttons found")
            
            # Test share button functionality (without actually clicking)
            facebook_btn = page.locator('.share-facebook')
            if await facebook_btn.count() > 0:
                self.log_test("Share Button Structure", "passed", "Share buttons properly structured")
            
        except Exception as e:
            self.log_test("Social Sharing", "failed", str(e))

    async def test_sidebar_content(self, page):
        """Test sidebar content loading"""
        try:
            # Wait for sidebar content to load
            await page.wait_for_timeout(3000)
            
            sidebar = page.locator('.article-sidebar')
            await expect(sidebar).to_be_visible()
            
            # Test Related Articles section
            related_section = page.locator('.sidebar-widget').first
            await expect(related_section).to_be_visible()
            
            related_articles = page.locator('#relatedArticles .related-article-item')
            related_count = await related_articles.count()
            
            if related_count > 0:
                self.log_test("Related Articles", "passed", f"Found {related_count} related articles")
            else:
                self.log_test("Related Articles", "warning", "No related articles loaded")
            
            # Test Most Viewed section
            most_viewed_section = page.locator('#mostViewedList')
            await expect(most_viewed_section).to_be_visible()
            
            most_viewed_items = page.locator('#mostViewedList li, #mostViewedList .most-viewed-item')
            most_viewed_count = await most_viewed_items.count()
            
            if most_viewed_count > 0:
                self.log_test("Most Viewed Articles", "passed", f"Found {most_viewed_count} most viewed articles")
            else:
                self.log_test("Most Viewed Articles", "warning", "No most viewed articles loaded")
            
            # Test Newsletter signup
            newsletter_section = page.locator('.sidebar-newsletter')
            if await newsletter_section.count() > 0:
                newsletter_input = page.locator('.newsletter-input')
                newsletter_btn = page.locator('.newsletter-btn')
                
                if await newsletter_input.count() > 0 and await newsletter_btn.count() > 0:
                    self.log_test("Newsletter Signup", "passed", "Newsletter form present")
                else:
                    self.log_test("Newsletter Signup", "warning", "Newsletter form incomplete")
            else:
                self.log_test("Newsletter Signup", "warning", "Newsletter section not found")
                
        except Exception as e:
            self.log_test("Sidebar Content", "failed", str(e))

    async def test_more_articles_section(self, page):
        """Test the more articles section below main content"""
        try:
            await page.wait_for_timeout(3000)
            
            more_articles_section = page.locator('.more-articles-section')
            if await more_articles_section.count() > 0:
                await expect(more_articles_section).to_be_visible()
                
                more_articles_grid = page.locator('#moreArticlesGrid')
                more_articles = page.locator('#moreArticlesGrid .figma-news-card')
                article_count = await more_articles.count()
                
                if article_count > 0:
                    self.log_test("More Articles Section", "passed", f"Found {article_count} additional articles")
                else:
                    self.log_test("More Articles Section", "warning", "More articles section empty")
            else:
                self.log_test("More Articles Section", "warning", "More articles section not found")
                
        except Exception as e:
            self.log_test("More Articles Section", "failed", str(e))

    async def test_responsive_design(self, page):
        """Test responsive design on different viewport sizes"""
        try:
            # Test tablet view
            await page.set_viewport_size({"width": 768, "height": 1024})
            await page.wait_for_timeout(1000)
            
            # Check if sidebar adapts
            sidebar = page.locator('.article-sidebar')
            sidebar_visible = await sidebar.is_visible()
            
            if sidebar_visible:
                self.log_test("Tablet Layout", "passed", "Sidebar visible on tablet")
            else:
                self.log_test("Tablet Layout", "warning", "Sidebar hidden on tablet")
            
            # Take tablet screenshot
            await self.take_screenshot(page, "tablet_view", "tablet")
            
            # Test mobile view
            await page.set_viewport_size({"width": 375, "height": 667})
            await page.wait_for_timeout(1000)
            
            # Check mobile menu button
            mobile_menu_btn = page.locator('#mobileMenuToggle')
            if await mobile_menu_btn.count() > 0:
                await expect(mobile_menu_btn).to_be_visible()
                self.log_test("Mobile Menu Button", "passed", "Mobile menu button visible")
            else:
                self.log_test("Mobile Menu Button", "warning", "Mobile menu button not found")
            
            # Check article content responsiveness
            article_content = page.locator('.article-content')
            await expect(article_content).to_be_visible()
            
            # Check if text is readable (not cut off)
            article_title = page.locator('#articleTitle')
            title_box = await article_title.bounding_box()
            
            if title_box and title_box['width'] > 0:
                self.log_test("Mobile Text Layout", "passed", "Article title properly sized")
            else:
                self.log_test("Mobile Text Layout", "warning", "Article title sizing issues")
            
            # Take mobile screenshot
            await self.take_screenshot(page, "mobile_view", "mobile")
            
            # Reset to desktop
            await page.set_viewport_size({"width": 1920, "height": 1080})
            
        except Exception as e:
            self.log_test("Responsive Design", "failed", str(e))

    async def test_performance_metrics(self, page):
        """Test page performance metrics"""
        try:
            # Measure page load performance
            start_time = time.time()
            
            # Navigate and wait for network idle
            await page.goto(self.article_url, wait_until="networkidle")
            
            load_time = time.time() - start_time
            
            # Get performance metrics
            try:
                metrics = await page.evaluate("""
                    () => {
                        const perfData = performance.getEntriesByType('navigation')[0];
                        return {
                            domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
                            loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
                            firstPaint: performance.getEntriesByType('paint').find(entry => entry.name === 'first-paint')?.startTime || 0,
                            firstContentfulPaint: performance.getEntriesByType('paint').find(entry => entry.name === 'first-contentful-paint')?.startTime || 0
                        };
                    }
                """)
                
                self.test_results['performance'] = {
                    'page_load_time': load_time,
                    'dom_content_loaded': metrics.get('domContentLoaded', 0),
                    'load_complete': metrics.get('loadComplete', 0),
                    'first_paint': metrics.get('firstPaint', 0),
                    'first_contentful_paint': metrics.get('firstContentfulPaint', 0)
                }
                
                if load_time < 3.0:
                    self.log_test("Page Load Performance", "passed", f"Load time: {load_time:.2f}s")
                elif load_time < 5.0:
                    self.log_test("Page Load Performance", "warning", f"Load time: {load_time:.2f}s (could be faster)")
                else:
                    self.log_test("Page Load Performance", "failed", f"Load time: {load_time:.2f}s (too slow)")
                    
            except Exception as perf_error:
                self.log_test("Performance Metrics", "warning", f"Could not measure: {str(perf_error)}")
                
        except Exception as e:
            self.log_test("Performance Testing", "failed", str(e))

    async def test_accessibility_features(self, page):
        """Test accessibility features"""
        try:
            # Check skip link
            skip_link = page.locator('.skip-link')
            if await skip_link.count() > 0:
                self.log_test("Skip Link", "passed", "Skip link present for accessibility")
            else:
                self.log_test("Skip Link", "warning", "Skip link not found")
            
            # Check ARIA labels
            elements_with_aria = await page.locator('[aria-label]').count()
            if elements_with_aria > 0:
                self.log_test("ARIA Labels", "passed", f"Found {elements_with_aria} elements with ARIA labels")
            else:
                self.log_test("ARIA Labels", "warning", "No ARIA labels found")
            
            # Check semantic HTML
            main_element = page.locator('main')
            nav_elements = page.locator('nav')
            article_element = page.locator('article')
            aside_element = page.locator('aside')
            
            semantic_count = 0
            if await main_element.count() > 0: semantic_count += 1
            if await nav_elements.count() > 0: semantic_count += 1
            if await article_element.count() > 0: semantic_count += 1
            if await aside_element.count() > 0: semantic_count += 1
            
            if semantic_count >= 4:
                self.log_test("Semantic HTML", "passed", f"Found {semantic_count} semantic elements")
            else:
                self.log_test("Semantic HTML", "warning", f"Only {semantic_count} semantic elements found")
            
        except Exception as e:
            self.log_test("Accessibility Testing", "failed", str(e))

    async def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting Article Page Testing Suite")
        print("=" * 60)
        
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            context = await browser.new_context(viewport={"width": 1920, "height": 1080})
            page = await context.new_page()
            
            try:
                # Take initial desktop screenshot
                await page.goto(self.article_url)
                await page.wait_for_timeout(3000)  # Wait for content to load
                await self.take_screenshot(page, "desktop_view", "desktop")
                
                # Run test suites
                test_suites = [
                    ("Basic Structure", self.test_page_load_and_basic_structure),
                    ("Breadcrumb Navigation", self.test_breadcrumb_navigation),
                    ("Article Header", self.test_article_header),
                    ("Article Body Content", self.test_article_body_content),
                    ("Article Tags", self.test_article_tags),
                    ("Social Sharing", self.test_social_sharing_buttons),
                    ("Sidebar Content", self.test_sidebar_content),
                    ("More Articles Section", self.test_more_articles_section),
                    ("Responsive Design", self.test_responsive_design),
                    ("Performance Metrics", self.test_performance_metrics),
                    ("Accessibility", self.test_accessibility_features)
                ]
                
                for suite_name, test_func in test_suites:
                    print(f"\n🔍 Testing {suite_name}...")
                    await test_func(page)
                
            except Exception as e:
                self.log_test("Test Suite Execution", "failed", str(e))
                
            finally:
                await browser.close()
        
        # Generate final report
        self.generate_report()

    def generate_report(self):
        """Generate comprehensive test report"""
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 60)
        
        summary = self.test_results['summary']
        total = summary['total']
        passed = summary['passed']
        failed = summary['failed']
        warnings = summary['warnings']
        
        print(f"Total Tests: {total}")
        print(f"✅ Passed: {passed} ({(passed/total*100):.1f}%)")
        print(f"❌ Failed: {failed} ({(failed/total*100):.1f}%)")
        print(f"⚠️  Warnings: {warnings} ({(warnings/total*100):.1f}%)")
        
        if failed == 0:
            print("\n🎉 All critical tests passed!")
        elif failed <= 2:
            print("\n⚠️  Minor issues detected - review failed tests")
        else:
            print("\n🚨 Multiple critical issues detected - requires attention")
        
        # Performance summary
        if 'page_load_time' in self.test_results['performance']:
            perf = self.test_results['performance']
            print(f"\n⚡ Performance Metrics:")
            print(f"   Page Load Time: {perf['page_load_time']:.2f}s")
            if perf['first_contentful_paint'] > 0:
                print(f"   First Contentful Paint: {perf['first_contentful_paint']:.0f}ms")
        
        # Screenshot summary
        screenshots = self.test_results['screenshots']
        if screenshots:
            print(f"\n📸 Screenshots captured: {len(screenshots)}")
            for screenshot in screenshots:
                print(f"   - {screenshot['device_type']}: {screenshot['filename']}")
        
        # Save detailed report
        report_filename = f"article_page_test_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(report_filename, 'w') as f:
            json.dump(self.test_results, f, indent=2)
        
        print(f"\n📄 Detailed report saved: {report_filename}")
        
        # Display critical failures
        failed_tests = [test for test in self.test_results['tests'] if test['status'] == 'failed']
        if failed_tests:
            print(f"\n🚨 Critical Issues:")
            for test in failed_tests:
                print(f"   - {test['name']}: {test['message']}")

async def main():
    """Main test execution"""
    tester = ArticlePageTester()
    await tester.run_all_tests()

if __name__ == "__main__":
    asyncio.run(main())