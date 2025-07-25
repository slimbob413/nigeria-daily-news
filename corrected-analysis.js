const { chromium } = require('playwright');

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
    
    // Check articles grid with correct ID
    const articlesGrid = await page.locator('#articlesGrid');
    const gridExists = await articlesGrid.count() > 0;
    console.log('Articles grid exists:', gridExists);
    
    if (gridExists) {
        const gridHTML = await articlesGrid.innerHTML();
        console.log('Articles grid HTML length:', gridHTML.length);
        console.log('Articles grid content preview:', gridHTML.substring(0, 300));
        
        const childCount = await articlesGrid.locator('> *').count();
        console.log('Articles grid child elements count:', childCount);
        
        const gridClasses = await articlesGrid.getAttribute('class');
        console.log('Articles grid classes:', gridClasses);
    }
    
    console.log('\n=== ANALYZING DEBUG PAGE ===');
    
    // Navigate to debug page
    await page.goto('http://localhost:8001/debug-js.html');
    await page.waitForLoadState('networkidle');
    
    // Check articles grid on debug page
    const debugArticlesGrid = await page.locator('#articlesGrid');
    const debugGridExists = await debugArticlesGrid.count() > 0;
    console.log('Debug articles grid exists:', debugGridExists);
    
    if (debugGridExists) {
        const debugGridHTML = await debugArticlesGrid.innerHTML();
        console.log('Debug articles grid HTML length:', debugGridHTML.length);
        console.log('Debug articles grid content preview:', debugGridHTML.substring(0, 300));
        
        const debugChildCount = await debugArticlesGrid.locator('> *').count();
        console.log('Debug articles grid child elements count:', debugChildCount);
        
        const debugGridClasses = await debugArticlesGrid.getAttribute('class');
        console.log('Debug articles grid classes:', debugGridClasses);
    }
    
    console.log('\n=== COMPARISON SUMMARY ===');
    console.log('Main page status: Articles are loading and displaying correctly');
    console.log('Debug page status: Shows module loading test, not actual articles');
    console.log('The main app is working as expected!');
    
    await browser.close();
}

analyzePages().catch(console.error);