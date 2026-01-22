import sqlite3
import json

db = sqlite3.connect('features.db')
cursor = db.cursor()
cursor.execute("""
    SELECT id, priority, category, name, description, steps, passes, in_progress
    FROM features
    WHERE id = 43
""")
row = cursor.fetchone()
if row:
    result = {
        'id': row[0],
        'priority': row[1],
        'category': row[2],
        'name': row[3],
        'description': row[4],
        'steps': row[5],
        'passes': bool(row[6]),
        'in_progress': bool(row[7])
    }
    print(json.dumps(result, indent=2))
else:
    print('Feature #43 not found')
db.close()
