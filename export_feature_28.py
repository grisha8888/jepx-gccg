import sqlite3
import json

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

# Get feature 28
cursor.execute("""
    SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
    FROM features
    WHERE id = 28
""")

row = cursor.fetchone()

if row:
    feature = dict(row)
    feature['steps'] = json.loads(feature['steps']) if feature['steps'] else []
    feature['dependencies'] = json.loads(feature['dependencies']) if feature['dependencies'] else []
    print(json.dumps(feature, indent=2))
else:
    print("Feature 28 not found")

conn.close()
