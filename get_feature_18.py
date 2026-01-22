import sqlite3
import json

conn = sqlite3.connect('/Users/nvb/git/shadow-trading-poc/features.db')
cursor = conn.cursor()
cursor.execute('SELECT id, name, description, steps FROM features WHERE id = 18')
row = cursor.fetchone()
if row:
    print(json.dumps({
        'id': row[0],
        'name': row[1],
        'description': row[2],
        'steps': row[3]
    }, indent=2))
conn.close()
