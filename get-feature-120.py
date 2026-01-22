#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

cursor.execute("""
    SELECT id, priority, category, name, description, steps, passes, in_progress
    FROM features
    WHERE id = 120
""")

result = cursor.fetchone()

if result:
    id, priority, category, name, description, steps, passes, in_progress = result
    print(f"ID: {id}")
    print(f"Priority: {priority}")
    print(f"Category: {category}")
    print(f"Name: {name}")
    print(f"Description: {description}")
    print(f"Steps: {steps}")
    print(f"Passes: {passes}")
    print(f"In Progress: {in_progress}")
else:
    print("Feature #120 not found")

conn.close()
