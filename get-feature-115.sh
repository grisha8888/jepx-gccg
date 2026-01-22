#!/bin/bash

# Use psql or sqlite if available, otherwise try reading from db export
# For now, let's look at features around 115 to infer the pattern

# Look at feature 114 (should be nearby)
echo "Looking for feature 115..."
echo "Checking recent feature patterns..."

# List nearby features by checking export scripts or scan scripts
ls -la scan-*.js | grep -E "11[0-9]" | head -5
