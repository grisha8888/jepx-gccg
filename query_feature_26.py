import sqlite3
import json

conn = sqlite3.connect('/Users/nvb/git/shadow-trading-poc/features.db')
conn.row_factory = sqlite3.Row
cursor = conn.execute('SELECT * FROM features WHERE id = 26')
row = cursor.fetchone()

if row:
    result = dict(row)
    print(json.dumps(result, indent=2))
else:
    print('No feature found with id=26')

conn.close()
