import sqlite3
import json

conn = sqlite3.connect('features.db')
cur = conn.cursor()

cur.execute('SELECT id, name, description, steps FROM features WHERE id = 149')
row = cur.fetchone()

if row:
    print(f"ID: {row[0]}")
    print(f"Name: {row[1]}")
    print(f"Description: {row[2]}")
    print(f"Steps: {row[3]}")
else:
    print("Feature #149 not found")

conn.close()
