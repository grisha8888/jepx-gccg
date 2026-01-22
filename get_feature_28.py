import sqlite3
import json

conn = sqlite3.connect('features.db')
cursor = conn.cursor()
cursor.execute('SELECT * FROM features WHERE id = 28')
result = cursor.fetchone()
columns = [description[0] for description in cursor.description]
if result:
    print(json.dumps(dict(zip(columns, result)), indent=2))
else:
    print("Feature 28 not found")
conn.close()
