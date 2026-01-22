import sqlite3
import json

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

cursor.execute("SELECT id, category, name, description, steps, passes, in_progress FROM features WHERE id = 107")
result = cursor.fetchone()

if result:
    id, category, name, description, steps, passes, in_progress = result
    print(f"Feature #{id}")
    print(f"Category: {category}")
    print(f"Name: {name}")
    print(f"Description: {description}")
    print(f"Steps: {steps}")
    print(f"Passes: {passes}")
    print(f"In Progress: {in_progress}")
else:
    print("Feature #107 not found")

conn.close()
