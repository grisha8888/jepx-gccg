import sqlite3
import json

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

# Get features 108-112
cursor.execute("""
    SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
    FROM features
    WHERE id BETWEEN 108 AND 112
    ORDER BY id
""")

rows = cursor.fetchall()

with open('features_108_112.json', 'w') as f:
    features = []
    for row in rows:
        feature = dict(row)
        feature['steps'] = json.loads(feature['steps']) if feature['steps'] else []
        feature['dependencies'] = json.loads(feature['dependencies']) if feature['dependencies'] else []
        features.append(feature)
    json.dump(features, f, indent=2)

print(f"Exported {len(features)} features to features_108_112.json")

conn.close()
