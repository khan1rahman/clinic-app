import sqlite3
import os
from pathlib import Path

DATABASE_PATH = os.environ.get(
    "CLINIC_DATABASE_PATH",
    str(Path(__file__).resolve().parent.parent / "database" / "clinic.db"),
)


def get_db():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection
