#!/usr/bin/env python3
import sqlite3
import json

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

# Get feature 78
cursor.execute('SELECT * FROM features WHERE id = 78')
row = cursor.fetchone()

if row:
    print(json.dumps(dict(row), indent=2))
else:
    print("Feature #78 not found")

conn.close()
