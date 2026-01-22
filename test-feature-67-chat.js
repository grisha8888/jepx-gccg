const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  try {
    console.log('Navigating to dashboard...');
    // Use 'load' event and wait longer for Next.js hydration
    await page.goto('http://127.0.0.1:3000/dashboard?dev=true', { waitUntil: 'load', timeout: 60000 });
    console.log('Page loaded, waiting for hydration...');
    await page.waitForTimeout(8000);

    // Take a debug screenshot to see current state
    await page.screenshot({ path: '.playwright-mcp/feature-67-debug.png' });
    console.log('Debug screenshot taken');

    // Check what's on the page
    const pageContent = await page.content();
    console.log('Page has content:', pageContent.length > 1000 ? 'YES (large)' : 'NO (small)');

    // Wait for the AI Assistant card to load - try different selectors
    console.log('Waiting for AI Assistant card...');
    try {
      await page.waitForSelector('text=AI Assistant', { timeout: 20000 });
      console.log('AI Assistant card found!');
    } catch (e) {
      console.log('Could not find "AI Assistant" text, trying alternative selectors...');
      // Try waiting for any card element
      await page.waitForSelector('[class*="Card"]', { timeout: 10000 }).catch(() => {});
    }

    // Look for "Explain JEPX trading basics" button and click it
    console.log('Looking for suggested prompt button...');
    const suggestedPromptBtn = page.locator('button:has-text("Explain JEPX trading basics")');
    const btnVisible = await suggestedPromptBtn.isVisible().catch(() => false);

    if (btnVisible) {
      console.log('Found "Explain JEPX trading basics" button, clicking...');
      await suggestedPromptBtn.click();
      await page.waitForTimeout(500);
    } else {
      console.log('Suggested prompt button not found, trying alternative approach...');
      // Try clicking any button with JEPX
      const jepxBtn = page.locator('button:has-text("JEPX")').first();
      if (await jepxBtn.isVisible().catch(() => false)) {
        await jepxBtn.click();
        await page.waitForTimeout(500);
      }
    }

    // Verify text appeared in the input field
    console.log('Checking if text appeared in input...');
    const inputField = page.locator('input[placeholder*="Ask about"], input[placeholder*="prices"]');
    const inputVisible = await inputField.isVisible().catch(() => false);

    if (inputVisible) {
      const inputValue = await inputField.inputValue();
      console.log('Input field value:', inputValue);

      if (inputValue.includes('JEPX') || inputValue.includes('Explain')) {
        console.log('SUCCESS: Prompt text appeared in input field!');
      } else {
        console.log('Filling input manually...');
        await inputField.fill('Explain JEPX trading basics');
      }
    } else {
      console.log('Input field not visible');
    }

    // Click the send button
    console.log('Looking for send button...');
    const sendButton = page.locator('button[type="submit"]');
    const sendVisible = await sendButton.isVisible().catch(() => false);

    if (sendVisible) {
      console.log('Clicking send button...');
      await sendButton.click();

      // Wait for AI response
      console.log('Waiting for AI response...');
      await page.waitForTimeout(6000);

      // Check for response elements
      const hasMessages = await page.locator('.prose').count();
      const hasError = await page.locator('text=Connection Error').count();
      console.log('Messages count:', hasMessages);
      console.log('Error count:', hasError);

      if (hasError > 0) {
        console.log('Note: Connection error displayed (expected if no API key configured)');
      }
    } else {
      console.log('Send button not visible');
    }

    // Take final screenshot
    console.log('Taking final screenshot...');
    await page.screenshot({ path: '.playwright-mcp/feature-67-chat-response.png', fullPage: false });
    console.log('Screenshot saved to .playwright-mcp/feature-67-chat-response.png');

    console.log('\nTest completed!');

  } catch (error) {
    console.error('Error:', error.message);
    await page.screenshot({ path: '.playwright-mcp/feature-67-chat-error.png' }).catch(() => {});
    console.log('Error screenshot saved');
  } finally {
    await browser.close();
  }
})();
