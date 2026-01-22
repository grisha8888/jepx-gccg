import sqlite3

conn = sqlite3.connect('features.db')
cursor = conn.cursor()
cursor.execute('SELECT * FROM features WHERE id = 134')
row = cursor.fetchone()

if row:
    columns = ['id', 'priority', 'category', 'name', 'description', 'steps', 'passes', 'in_progress', 'dependencies']
    result = dict(zip(columns, row))
    print(result)
else:
    print("Feature #134 not found")

conn.close()
