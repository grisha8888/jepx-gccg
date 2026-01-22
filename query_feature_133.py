import sqlite3
import json

conn = sqlite3.connect('features.db')
cursor = conn.cursor()
cursor.execute('SELECT * FROM features WHERE id = 133')
row = cursor.fetchone()

if row:
    columns = ['id', 'priority', 'category', 'name', 'description', 'steps', 'passes', 'in_progress', 'dependencies']
    result = dict(zip(columns, row))
    print("=== FEATURE #133 DETAILS ===\n")
    print(f"ID: {result['id']}")
    print(f"Priority: {result['priority']}")
    print(f"Category: {result['category']}")
    print(f"Name: {result['name']}")
    print(f"Description: {result['description']}")
    print(f"\nSteps:")
    steps = json.loads(result['steps']) if result['steps'] else []
    for i, step in enumerate(steps, 1):
        print(f"  {i}. {step}")
    print(f"\nPasses: {result['passes']}")
    print(f"In Progress: {result['in_progress']}")
    print(f"Dependencies: {result['dependencies']}")
else:
    print("Feature #133 not found")

conn.close()
