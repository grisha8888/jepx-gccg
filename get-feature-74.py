import sqlite3
import json

db = sqlite3.connect('features.db')
cursor = db.cursor()

cursor.execute("""
    SELECT id, category, name, description, steps, passes, in_progress, dependencies
    FROM features
    WHERE id = 74
""")

result = cursor.fetchone()

if result:
    feature = {
        'id': result[0],
        'category': result[1],
        'name': result[2],
        'description': result[3],
        'steps': json.loads(result[4]) if result[4] else [],
        'passes': result[5],
        'in_progress': result[6],
        'dependencies': json.loads(result[7]) if result[7] else []
    }
    print(json.dumps(feature, indent=2))
else:
    print("Feature #74 not found")

db.close()
