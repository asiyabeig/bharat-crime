from fastapi import APIRouter
import os
from database.db import get_conn_direct, get_total_predictions
import json

router = APIRouter()
BASE = os.path.join(os.path.dirname(__file__), '..', 'model')
with open(os.path.join(BASE, 'meta.json')) as f:
    meta = json.load(f)

@router.get('/analytics/stats')
def stats():
    conn = get_conn_direct()
    c = conn.cursor()
    c.execute("SELECT COUNT(*) as n FROM districts"); total = c.fetchone()['n']
    c.execute("SELECT COUNT(*) as n FROM districts WHERE risk_level='HIGH'"); high = c.fetchone()['n']
    c.execute("SELECT COUNT(*) as n FROM districts WHERE risk_level='MEDIUM'"); medium = c.fetchone()['n']
    c.execute("SELECT COUNT(*) as n FROM districts WHERE risk_level='LOW'"); low = c.fetchone()['n']
    c.execute("SELECT COUNT(DISTINCT state) as n FROM districts"); states = c.fetchone()['n']
    conn.close()
    return {'total_districts':total,'total_states':states,'years_covered':meta['years_covered'],
            'xgb_accuracy':meta['xgb_accuracy'],'cv_accuracy':meta['cv_mean'],
            'high_risk_count':high,'medium_risk_count':medium,'low_risk_count':low,
            'predictions_made':get_total_predictions(),'data_source':meta['data_source']}

@router.get('/analytics/top-risky')
def top_risky():
    conn = get_conn_direct()
    c = conn.cursor()
    c.execute("SELECT district,state,risk_level,total_crime_rate,violence_index,women_crime_index FROM districts ORDER BY total_crime_rate DESC LIMIT 15")
    rows = [dict(r) for r in c.fetchall()]; conn.close(); return rows

@router.get('/analytics/safest')
def safest():
    conn = get_conn_direct()
    c = conn.cursor()
    c.execute("SELECT district,state,risk_level,total_crime_rate,violence_index,women_crime_index FROM districts ORDER BY total_crime_rate ASC LIMIT 15")
    rows = [dict(r) for r in c.fetchall()]; conn.close(); return rows

@router.get('/analytics/by-state')
def by_state():
    conn = get_conn_direct()
    c = conn.cursor()
    c.execute("""SELECT state, COUNT(*) as districts, AVG(total_crime_rate) as avg_crime_rate,
        SUM(CASE WHEN risk_level='HIGH' THEN 1 ELSE 0 END) as high,
        SUM(CASE WHEN risk_level='MEDIUM' THEN 1 ELSE 0 END) as medium,
        SUM(CASE WHEN risk_level='LOW' THEN 1 ELSE 0 END) as low
        FROM districts GROUP BY state ORDER BY avg_crime_rate DESC LIMIT 15""")
    rows = [dict(r) for r in c.fetchall()]
    for r in rows: r['avg_crime_rate'] = round(r['avg_crime_rate'],1)
    conn.close(); return rows

@router.get('/analytics/crime-distribution')
def crime_dist():
    conn = get_conn_direct()
    c = conn.cursor()
    c.execute("SELECT SUM(murder_rate) as m,SUM(rape_rate) as r,SUM(kidnap_rate) as k,SUM(robbery_rate) as ro,SUM(theft_rate) as t,COUNT(*) as n FROM districts")
    row = c.fetchone(); conn.close()
    total = row['m']+row['r']+row['k']+row['ro']+row['t']; n = row['n']
    return [
        {'crime':'Theft',      'percentage':round(row['t']/total*100,1), 'avg_per_district':round(row['t']/n,1)},
        {'crime':'Robbery',    'percentage':round(row['ro']/total*100,1),'avg_per_district':round(row['ro']/n,1)},
        {'crime':'Kidnapping', 'percentage':round(row['k']/total*100,1), 'avg_per_district':round(row['k']/n,1)},
        {'crime':'Murder',     'percentage':round(row['m']/total*100,1), 'avg_per_district':round(row['m']/n,1)},
        {'crime':'Rape',       'percentage':round(row['r']/total*100,1), 'avg_per_district':round(row['r']/n,1)},
    ]

@router.get('/analytics/risk-distribution')
def risk_dist():
    conn = get_conn_direct()
    c = conn.cursor()
    c.execute("SELECT COUNT(*) as n FROM districts"); n = c.fetchone()['n']
    result = []
    for level in ['HIGH','MEDIUM','LOW']:
        c.execute("SELECT COUNT(*) as cnt FROM districts WHERE risk_level=?", (level,))
        cnt = c.fetchone()['cnt']
        result.append({'level':level,'count':cnt,'percentage':round(cnt/n*100,1)})
    conn.close(); return result
