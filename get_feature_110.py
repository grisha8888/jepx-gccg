#!/usr/bin/env python3
import sqlite3
import json

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

cursor.execute("""
    SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
    FROM features
    WHERE id = 110
""")

row = cursor.fetchone()
if row:
    result = dict(row)
    result['steps'] = json.loads(result['steps']) if result['steps'] else []
    result['dependencies'] = json.loads(result['dependencies']) if result['dependencies'] else []
    print(json.dumps(result, indent=2))
else:
    print("Feature #110 not found")

conn.close()
