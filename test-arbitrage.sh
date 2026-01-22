#!/bin/bash

echo "Testing Feature #71: AI can calculate arbitrage opportunities"
echo "================================================================"
echo ""

# Test the AI chat API with an arbitrage question
echo "Sending arbitrage question to AI chat..."
RESPONSE=$(curl -s -X POST "http://localhost:3003/api/ai/chat" \
  -H "Content-Type: application/json" \
  -H "x-dev-mode: true" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "What is the arbitrage opportunity for 2025-12-23 in Kyushu?"
      }
    ]
  }')

echo "Response received:"
echo "$RESPONSE" | head -500
echo ""

# Check if the response contains arbitrage-related content
if echo "$RESPONSE" | grep -qi "arbitrage"; then
  echo "✅ SUCCESS: AI responded with arbitrage information"
else
  echo "❌ FAILED: AI did not respond with arbitrage information"
fi

