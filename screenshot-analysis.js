const { chromium } = require('playwright');
const fs = require('fs');

async function analyzePages() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    // Enable console logging
    page.on('console', msg => {
        console.log(`[BROWSER ${msg.type().toUpperCase()}]:`, msg.text());
    });

    // Enable error logging
    page.on('pageerror', err => {
        console.log(`[PAGE ERROR]:`, err.message);
    });

    console.log('=== ANALYZING MAIN PAGE (/) ===');
    
    // Navigate to main page
    await page.goto('http://localhost:8001/');
    await page.waitForLoadState('networkidle');
    
    // Take screenshot of main page
    await page.screenshot({ path: 'main-page-screenshot.png', fullPage: true });
    
    // Check articles grid
    const articlesGrid = await page.locator('#articles-grid');
    const gridExists = await articlesGrid.count() > 0;
    console.log('Articles grid exists:', gridExists);
    
    if (gridExists) {
        const gridHTML = await articlesGrid.innerHTML();
        console.log('Articles grid HTML length:', gridHTML.length);
        console.log('Articles grid content preview:', gridHTML.substring(0, 200));
        
        const childCount = await articlesGrid.locator('> *').count();
        console.log('Articles grid child elements count:', childCount);
        
        const gridClasses = await articlesGrid.getAttribute('class');
        console.log('Articles grid classes:', gridClasses);
    }
    
    console.log('\n=== ANALYZING DEBUG PAGE ===');
    
    // Navigate to debug page
    await page.goto('http://localhost:8001/debug-js.html');
    await page.waitForLoadState('networkidle');
    
    // Take screenshot of debug page
    await page.screenshot({ path: 'debug-page-screenshot.png', fullPage: true });
    
    // Check articles grid on debug page
    const debugArticlesGrid = await page.locator('#articles-grid');
    const debugGridExists = await debugArticlesGrid.count() > 0;
    console.log('Debug articles grid exists:', debugGridExists);
    
    if (debugGridExists) {
        const debugGridHTML = await debugArticlesGrid.innerHTML();
        console.log('Debug articles grid HTML length:', debugGridHTML.length);
        console.log('Debug articles grid content preview:', debugGridHTML.substring(0, 200));
        
        const debugChildCount = await debugArticlesGrid.locator('> *').count();
        console.log('Debug articles grid child elements count:', debugChildCount);
        
        const debugGridClasses = await debugArticlesGrid.getAttribute('class');
        console.log('Debug articles grid classes:', debugGridClasses);
    }
    
    console.log('\n=== COMPARING JAVASCRIPT LOADING ===');
    
    // Check which scripts are loaded on main page
    await page.goto('http://localhost:8001/');
    await page.waitForLoadState('networkidle');
    
    const mainPageScripts = await page.locator('script').evaluateAll(scripts => 
        scripts.map(script => script.src || 'inline').filter(src => src !== 'inline')
    );
    console.log('Main page scripts:', mainPageScripts);
    
    // Check which scripts are loaded on debug page
    await page.goto('http://localhost:8001/debug-js.html');
    await page.waitForLoadState('networkidle');
    
    const debugPageScripts = await page.locator('script').evaluateAll(scripts => 
        scripts.map(script => script.src || 'inline').filter(src => src !== 'inline')
    );
    console.log('Debug page scripts:', debugPageScripts);
    
    console.log('\n=== CHECKING NETWORK REQUESTS ===');
    
    // Go back to main page and monitor network
    const requests = [];
    page.on('request', request => {
        requests.push({
            url: request.url(),
            method: request.method(),
            resourceType: request.resourceType()
        });
    });
    
    await page.goto('http://localhost:8001/');
    await page.waitForLoadState('networkidle');
    
    console.log('Network requests on main page:');
    requests.forEach(req => {
        if (req.url.includes('localhost') || req.resourceType === 'script' || req.resourceType === 'stylesheet') {
            console.log(`  ${req.method} ${req.resourceType}: ${req.url}`);
        }
    });
    
    await browser.close();
    
    console.log('\n=== ANALYSIS COMPLETE ===');
    console.log('Screenshots saved:');
    console.log('- main-page-screenshot.png');
    console.log('- debug-page-screenshot.png');
}

analyzePages().catch(console.error);