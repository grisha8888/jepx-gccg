import sqlite3
import json

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

cursor.execute('SELECT id, priority, category, name, description, steps FROM features WHERE id = 40')
row = cursor.fetchone()

if row:
    feature = {
        'id': row[0],
        'priority': row[1],
        'category': row[2],
        'name': row[3],
        'description': row[4],
        'steps': row[5]
    }
    print(json.dumps(feature, indent=2))
else:
    print('Feature #40 not found')

conn.close()
