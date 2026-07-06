import sqlite3, os
DB_PATH = os.path.join(os.path.dirname(__file__), '..', 'crimedata.db')

def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def search_districts(q, limit=8):
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT district,state,risk_level FROM districts WHERE district LIKE ? ORDER BY LENGTH(district) ASC LIMIT ?", (f"%{q.upper()}%", limit))
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

def get_district_fuzzy(query):
    conn = get_conn()
    c = conn.cursor()
    q = query.upper().strip()
    c.execute("SELECT * FROM districts WHERE UPPER(district)=?", (q,))
    row = c.fetchone()
    if row: conn.close(); return dict(row)
    c.execute("SELECT * FROM districts WHERE UPPER(district) LIKE ? ORDER BY LENGTH(district) ASC LIMIT 1", (f"%{q}%",))
    row = c.fetchone()
    if row: conn.close(); return dict(row)
    for word in q.split():
        if len(word) > 3:
            c.execute("SELECT * FROM districts WHERE UPPER(district) LIKE ? LIMIT 1", (f"%{word}%",))
            row = c.fetchone()
            if row: conn.close(); return dict(row)
    conn.close()
    return None

def log_search(query, matched, risk):
    conn = get_conn()
    conn.cursor().execute("INSERT INTO search_logs (query,matched_district,risk_level) VALUES (?,?,?)", (query, matched, risk))
    conn.commit(); conn.close()

def log_prediction(district, risk, score, conf):
    conn = get_conn()
    conn.cursor().execute("INSERT INTO predictions (district,risk_level,safety_score,confidence) VALUES (?,?,?,?)", (district, risk, score, conf))
    conn.commit(); conn.close()

def get_total_predictions():
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT COUNT(*) as n FROM predictions")
    n = c.fetchone()['n']; conn.close(); return n

def get_conn_direct():
    return get_conn()
