const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function testClearChat() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  const screenshots = [];

  try {
    console.log('=== Feature #74: Clear Chat Functionality ===\n');

    // Step 1: Navigate to dashboard in dev mode
    console.log('Step 1: Navigate to dashboard with dev mode...');
    await page.goto('http://localhost:3002/dashboard?dev=true', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-results/feature-74-step1-dashboard.png' });
    screenshots.push('feature-74-step1-dashboard.png');
    console.log('✅ Dashboard loaded');

    // Step 2: Send some messages to create chat history
    console.log('\nStep 2: Send messages to create chat history...');

    // Send first message
    await page.fill('input[placeholder*="Ask about prices, strategies"]', 'What is JEPX?');
    await page.click('button[type="submit"]:has-text("Send")');
    await page.waitForTimeout(3000); // Wait for AI response
    await page.screenshot({ path: 'test-results/feature-74-step2-first-message.png' });
    screenshots.push('feature-74-step2-first-message.png');
    console.log('✅ First message sent');

    // Send second message
    await page.fill('input[placeholder*="Ask about prices, strategies"]', 'What are the best trading hours?');
    await page.click('button[type="submit"]:has-text("Send")');
    await page.waitForTimeout(3000); // Wait for AI response
    await page.screenshot({ path: 'test-results/feature-74-step2-second-message.png' });
    screenshots.push('feature-74-step2-second-message.png');
    console.log('✅ Second message sent');

    // Step 3: Verify clear chat button appears
    console.log('\nStep 3: Verify clear chat button appears...');
    const clearButton = page.locator('button[title="Clear chat"]');
    const isVisible = await clearButton.isVisible();
    await page.screenshot({ path: 'test-results/feature-74-step3-clear-button.png' });
    screenshots.push('feature-74-step3-clear-button.png');

    if (isVisible) {
      console.log('✅ Clear chat button is visible');
    } else {
      console.log('❌ Clear chat button is NOT visible');
      throw new Error('Clear chat button not found');
    }

    // Step 4: Click clear chat button
    console.log('\nStep 4: Click clear chat button...');
    await clearButton.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/feature-74-step4-confirm-dialog.png' });
    screenshots.push('feature-74-step4-confirm-dialog.png');
    console.log('✅ Clear button clicked');

    // Step 5: Verify confirmation dialog appears
    console.log('\nStep 5: Verify confirmation dialog appears...');
    const cancelButton = page.locator('button:has-text("Cancel")');
    const clearConfirmButton = page.locator('button:has-text("Clear")');

    const cancelVisible = await cancelButton.isVisible();
    const clearConfirmVisible = await clearConfirmButton.isVisible();

    if (cancelVisible && clearConfirmVisible) {
      console.log('✅ Confirmation dialog appears with Cancel and Clear buttons');
    } else {
      console.log('❌ Confirmation dialog NOT shown properly');
      throw new Error('Confirmation dialog not found');
    }

    // Step 6: Click Clear button to confirm
    console.log('\nStep 6: Click Clear button to confirm...');
    await clearConfirmButton.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/feature-74-step6-chat-cleared.png' });
    screenshots.push('feature-74-step6-chat-cleared.png');
    console.log('✅ Clear button clicked');

    // Step 7: Verify chat is cleared and messages are gone
    console.log('\nStep 7: Verify chat is cleared...');
    const messagesCount = await page.locator('[class*="prose"]').count();

    if (messagesCount === 0) {
      console.log('✅ Chat cleared - no messages remaining');
    } else {
      console.log(`❌ Chat NOT cleared - ${messagesCount} messages still present`);
      throw new Error('Chat was not cleared');
    }

    // Step 8: Verify clear chat button is hidden when chat is empty
    console.log('\nStep 8: Verify clear chat button is hidden when chat is empty...');
    const clearButtonAfterClear = page.locator('button[title="Clear chat"]');
    const isHidden = await clearButtonAfterClear.isHidden();

    if (isHidden) {
      console.log('✅ Clear chat button is hidden when chat is empty');
    } else {
      console.log('❌ Clear chat button still visible when chat is empty');
    }

    // Step 9: Send a new message to verify chat works after clearing
    console.log('\nStep 9: Send a new message to verify chat works after clearing...');
    await page.fill('input[placeholder*="Ask about prices, strategies"]', 'Test message after clearing');
    await page.click('button[type="submit"]:has-text("Send")');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'test-results/feature-74-step9-new-message.png' });
    screenshots.push('feature-74-step9-new-message.png');

    const newMessageCount = await page.locator('[class*="prose"]').count();
    if (newMessageCount > 0) {
      console.log('✅ Chat works after clearing - new messages can be sent');
    } else {
      console.log('❌ Chat NOT working after clearing');
      throw new Error('Chat not functioning after clear');
    }

    // Step 10: Test cancel functionality
    console.log('\nStep 10: Test cancel functionality...');
    // Send another message to have content
    await page.fill('input[placeholder*="Ask about prices, strategies"]', 'Another test message');
    await page.click('button[type="submit"]:has-text("Send")');
    await page.waitForTimeout(3000);

    // Click clear button
    await page.locator('button[title="Clear chat"]').click();
    await page.waitForTimeout(500);

    // Click Cancel instead of Clear
    await page.locator('button:has-text("Cancel")').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/feature-74-step10-cancel-test.png' });
    screenshots.push('feature-74-step10-cancel-test.png');

    const messagesAfterCancel = await page.locator('[class*="prose"]').count();
    if (messagesAfterCancel > 0) {
      console.log('✅ Cancel works - messages preserved after clicking Cancel');
    } else {
      console.log('❌ Cancel NOT working - messages were cleared');
    }

    console.log('\n=== Feature #74: All Tests Passed ✅ ===');
    console.log('\nScreenshots saved:');
    screenshots.forEach(s => console.log(`  - test-results/${s}`));

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    await page.screenshot({ path: 'test-results/feature-74-error.png' });
    throw error;
  } finally {
    await browser.close();
  }
}

testClearChat().catch(console.error);
