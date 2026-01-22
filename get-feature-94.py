import sqlite3

conn = sqlite3.connect('features.db')
cursor = conn.cursor()
cursor.execute('SELECT * FROM features WHERE id = 94')
result = cursor.fetchone()
columns = [desc[0] for desc in cursor.description]
row = dict(zip(columns, result))
import json
print(json.dumps(row, indent=2))
conn.close()
