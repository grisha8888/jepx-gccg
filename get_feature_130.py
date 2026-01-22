import sqlite3
import json

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

cursor.execute('''
  SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
  FROM features
  WHERE id = ?
''', (130,))

row = cursor.fetchone()

if row:
    print(f'Feature #130 Details:')
    print(f'ID: {row[0]}')
    print(f'Priority: {row[1]}')
    print(f'Category: {row[2]}')
    print(f'Name: {row[3]}')
    print(f'Description: {row[4]}')
    print(f'Passes: {"YES" if row[5] else "NO"}')
    print(f'In Progress: {"YES" if row[6] else "NO"}')
    print(f'Dependencies: {row[8] or "none"}')
    print('\nSteps:')
    steps = json.loads(row[5]) if isinstance(row[5], str) else row[5]
    if row[5]:
        for i, step in enumerate(json.loads(row[5]), 1):
            print(f'{i}. {step}')
else:
    print('Feature #130 not found!')

conn.close()
