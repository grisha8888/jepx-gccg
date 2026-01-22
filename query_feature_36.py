#!/usr/bin/env python3
import sqlite3
import json

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

cursor.execute("SELECT * FROM features WHERE id = 36")
row = cursor.fetchone()

if row:
    feature = dict(row)
    print(json.dumps(feature, indent=2, default=str))
else:
    print("Feature #36 not found")

conn.close()
