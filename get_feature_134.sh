#!/bin/bash

# Use sqlite3 to query the database
sqlite3 features.db "SELECT * FROM features WHERE id = 134;"
