#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

# Get Feature #45
cursor.execute('SELECT * FROM features WHERE id = 45')
feature = cursor.fetchone()

if feature:
    # Get column names
    cursor.execute('PRAGMA table_info(features)')
    columns = [col[1] for col in cursor.fetchall()]

    # Print as dict
    feature_dict = dict(zip(columns, feature))
    print(json.dumps(feature_dict, indent=2, default=str))
else:
    print("Feature #45 not found")

conn.close()
