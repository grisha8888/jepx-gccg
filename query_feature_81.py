import sqlite3
import json

conn = sqlite3.connect('/Users/nvb/git/shadow-trading-poc/features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

cursor.execute('SELECT * FROM features WHERE id = 81')
row = cursor.fetchone()

if row:
    feature = dict(row)
    print(json.dumps(feature, indent=2))
else:
    print("Feature #81 not found")

conn.close()
