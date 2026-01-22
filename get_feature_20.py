import sqlite3
import json

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()
cursor.execute('SELECT id, category, name, description, steps FROM features WHERE id = 20')
row = cursor.fetchone()
result = dict(row)
print(json.dumps(result, indent=2))
conn.close()
