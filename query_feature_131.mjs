#!/usr/bin/env python3
import sqlite3
import json

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

cursor.execute('SELECT * FROM features WHERE id = ?', (131,))
row = cursor.fetchone()

if row:
    columns = ['id', 'priority', 'category', 'name', 'description', 'steps', 'passes', 'in_progress', 'dependencies']
    feature = dict(zip(columns, row))
    print(json.dumps(feature, indent=2))
else:
    print("Feature #131 not found")

conn.close()
