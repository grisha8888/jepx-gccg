#!/usr/bin/env python3
import sqlite3
import json

db = sqlite3.connect('features.db')
db.row_factory = sqlite3.Row
cursor = db.cursor()

cursor.execute("""
  SELECT id, category, name, description, steps, dependencies, passes, in_progress
  FROM features
  WHERE id = 120
""")

row = cursor.fetchone()

if row:
  feature = {
    'id': row[0],
    'category': row[1],
    'name': row[2],
    'description': row[3],
    'steps': row[4],
    'dependencies': row[5],
    'passes': bool(row[6]),
    'in_progress': bool(row[7])
  }
  print(json.dumps(feature, indent=2))
else:
  print('Feature #120 not found')

db.close()
