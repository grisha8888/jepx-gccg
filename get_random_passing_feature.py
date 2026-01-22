import sqlite3
import json

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

cursor.execute('SELECT id, name, status, verification_steps FROM features WHERE status = ? ORDER BY RANDOM() LIMIT 1', ('passing',))
row = cursor.fetchone()

if row:
    feature = dict(row)
    print(json.dumps(feature, indent=2))
else:
    print("No passing features found")

conn.close()
