import sqlite3

conn = sqlite3.connect('features.db')
cursor = conn.cursor()

cursor.execute('SELECT * FROM features WHERE id = 7')
feature = cursor.fetchone()

if feature:
    print('Feature #7 Details:')
    print('==================')
    print(f'ID: {feature[0]}')
    print(f'Priority: {feature[1]}')
    print(f'Category: {feature[2]}')
    print(f'Name: {feature[3]}')
    print(f'Description: {feature[4]}')
    print(f'\nVerification Steps:')
    print(feature[5])

conn.close()
