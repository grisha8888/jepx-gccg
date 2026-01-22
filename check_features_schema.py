import sqlite3

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

# Get table schema
cursor.execute("PRAGMA table_info(features)")
columns = cursor.fetchall()
print("Features table schema:")
for col in columns:
    print(f"  {col[1]} ({col[2]})")

# Get all feature IDs and names
cursor.execute("SELECT id, name FROM features ORDER BY id")
features = cursor.fetchall()
print("\nAll features:")
for feature in features:
    status = ""
    if feature[0] == 95:
        status = " <<<< FEATURE 95"
    print(f"  ID {feature[0]}: {feature[1]}{status}")

conn.close()