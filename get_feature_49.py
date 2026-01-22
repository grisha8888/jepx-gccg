import sqlite3

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

cursor.execute('SELECT * FROM features WHERE id = 49')
row = cursor.fetchone()

if row:
    columns = [desc[0] for desc in cursor.description]
    feature = dict(zip(columns, row))
    import json
    print(json.dumps(feature, indent=2, default=str))
else:
    print('Feature #49 not found')

conn.close()
