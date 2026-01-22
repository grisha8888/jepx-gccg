#!/bin/bash
echo "Searching for feature 51 in recent logs and files..."
echo ""
echo "=== Recent progress mentions ==="
grep -i "feature.*51\|#51" claude-progress.txt | tail -10
echo ""
echo "=== Checking app spec for related features ==="
grep -i "delete.*simulation\|simulation.*delete" app_spec.txt | head -5
