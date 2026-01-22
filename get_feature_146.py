import sqlite3
import json

conn = sqlite3.connect('/Users/nvb/git/shadow-trading-poc/features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()
cursor.execute("SELECT * FROM features WHERE id = 146")
row = cursor.fetchone()
if row:
    result = dict(row)
    print(json.dumps(result, indent=2))
else:
    print("Feature not found")
conn.close()
