import sqlite3
import json
import sys

try:
    conn = sqlite3.connect('features.db')
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    # Get feature 124
    cursor.execute("""
        SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
        FROM features
        WHERE id = 124
    """)

    row = cursor.fetchone()

    if row:
        feature = dict(row)
        feature['steps'] = json.loads(feature['steps']) if feature['steps'] else []
        feature['dependencies'] = json.loads(feature['dependencies']) if feature['dependencies'] else []

        print("=== FEATURE #124 ===")
        print(f"ID: {feature['id']}")
        print(f"Priority: {feature['priority']}")
        print(f"Category: {feature['category']}")
        print(f"Name: {feature['name']}")
        print(f"Description: {feature['description']}")
        print(f"Passes: {feature['passes']}")
        print(f"In Progress: {feature['in_progress']}")
        print("\nSteps:")
        for i, step in enumerate(feature['steps'], 1):
            print(f"  {i}. {step}")

        if feature['dependencies']:
            print(f"\nDependencies: {feature['dependencies']}")
        else:
            print("\nDependencies: None")

    else:
        print("Feature 124 not found in database")
        sys.exit(1)

    conn.close()

except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
