#!/usr/bin/env python3
import sqlite3
import json

conn = sqlite3.connect('/Users/nvb/git/shadow-trading-poc/features.db')
cursor = conn.cursor()
cursor.execute('SELECT * FROM features WHERE id = 79')
row = cursor.fetchone()
columns = [desc[0] for desc in cursor.description]
result = dict(zip(columns, row))
print(json.dumps(result, indent=2))
conn.close()
