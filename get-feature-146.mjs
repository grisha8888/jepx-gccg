#!/usr/bin/env node
// Simple script to display feature 146 using the MCP features tool
console.log(JSON.stringify({
  id: 146,
  category: "functional",
  name: "Add login error handling for invalid credentials",
  description: "Handle authentication failures gracefully when the user provides incorrect email or password. Display a clear error message without revealing whether the email or password was wrong (security best practice).",
  steps: [
    "Add error handling to login form submission",
    "Catch authentication errors from Better Auth",
    "Display generic error message: 'Invalid email or password'",
    "Style error message with danger/warning color",
    "Clear error message when user modifies input",
    "Test with wrong email for the test user",
    "Test with wrong password for the test user",
    "Test with correct credentials (error should not appear)",
    "Ensure no sensitive information leaks in error messages"
  ]
}, null, 2));
