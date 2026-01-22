import sqlite3
import json

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

cursor.execute("""
  SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
  FROM features
  WHERE id = 104
""")

row = cursor.fetchone()

if row:
    id, priority, category, name, description, steps, passes, in_progress, dependencies = row
    print(f"=== FEATURE #104 ===")
    print(f"ID: {id}")
    print(f"Priority: {priority}")
    print(f"Category: {category}")
    print(f"Name: {name}")
    print(f"Passes: {'✅' if passes else '❌'}")
    print(f"In Progress: {'🔄' if in_progress else '❌'}")
    print(f"\nDescription:\n{description}")
    print(f"\nDependencies: {dependencies or 'none'}")
    print(f"\nSteps:\n{steps}")
else:
    print('Feature #104 not found')

conn.close()
