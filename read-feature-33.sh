#!/bin/bash
# Simple script to read feature 33 using pnpm exec
echo "SELECT json_object('id', id, 'category', category, 'name', name, 'description', description, 'steps', steps, 'passes', passes, 'in_progress', in_progress, 'dependencies', dependencies) FROM features WHERE id = 33;" | pnpm exec drizzle-kit introspect:pg 2>/dev/null || echo "Using fallback method..."

# Fallback: Try to grep from a dump
if [ -f "features.txt" ]; then
  grep -A 50 "^id: 33" features.txt | head -60
fi
