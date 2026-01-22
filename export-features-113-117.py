import sqlite3
import json

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

# Get features 113-117
cursor.execute("""
    SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
    FROM features
    WHERE id BETWEEN 113 AND 117
    ORDER BY id
""")

rows = cursor.fetchall()

print(f"Features 113-117:")
print("=" * 80)
for row in rows:
    feature = dict(row)
    print(f"\n{'='*80}")
    print(f"ID: {feature['id']}")
    print(f"Priority: {feature['priority']}")
    print(f"Category: {feature['category']}")
    print(f"Name: {feature['name']}")
    print(f"Description: {feature['description']}")
    steps = json.loads(feature['steps']) if feature['steps'] else []
    print(f"Steps ({len(steps)}):")
    for i, step in enumerate(steps, 1):
        print(f"  {i}. {step}")
    print(f"Passes: {feature['passes']}")
    print(f"In Progress: {feature['in_progress']}")

conn.close()
