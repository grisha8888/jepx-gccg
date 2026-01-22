#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('/Users/nvb/git/shadow-trading-poc/features.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

cursor.execute("SELECT * FROM features WHERE id = 43")
row = cursor.fetchone()

if row:
    print(f"Feature #{row['id']}")
    print(f"Name: {row['name']}")
    print(f"Category: {row['category']}")
    print(f"Description: {row['description']}")
    print(f"Steps: {row['steps']}")
    print(f"Passes: {row['passes']}")
    print(f"In Progress: {row['in_progress']}")
    print(f"Dependencies: {row['dependencies']}")
else:
    print("Feature not found")

conn.close()
