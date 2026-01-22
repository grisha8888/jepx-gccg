import sqlite3

conn = sqlite3.connect('features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()
cursor.execute('SELECT * FROM features WHERE id = 104')
row = cursor.fetchone()
if row:
    print("Feature #104 Details:")
    print(f"ID: {row['id']}")
    print(f"Name: {row['name']}")
    print(f"Category: {row['category']}")
    print(f"Description: {row['description']}")
    print(f"Passes: {row['passes']}")
    print(f"In Progress: {row['in_progress']}")
else:
    print('Feature #104 not found')
conn.close()
