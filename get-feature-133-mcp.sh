#!/bin/bash

# Try using any available Python
if command -v python &> /dev/null; then
    python query_feature_133.py
elif command -v python3 &> /dev/null; then
    python3 query_feature_133.py
else
    echo "No Python found. Trying node..."
    # Node doesn't work due to better-sqlite3 binding issues
    echo "Cannot query feature database without Python or working better-sqlite3"
    exit 1
fi
