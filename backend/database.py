import psycopg2

# PostgreSQL database se connection bana rahe hain
def get_connection():
    return psycopg2.connect(
        host="localhost",
        port=5432,
        database="aiova_qms",
        user="postgres",
        password="0619"
    )