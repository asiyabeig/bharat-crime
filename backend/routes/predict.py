from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import joblib, json, os, numpy as np
from database.db import get_district_fuzzy, search_districts, log_search, log_prediction

router = APIRouter()
BASE = os.path.join(os.path.dirname(__file__), '..', 'model')

xgb_model = joblib.load(os.path.join(BASE, 'xgb_model.pkl'))
le_risk   = joblib.load(os.path.join(BASE, 'le_risk.pkl'))

with open(os.path.join(BASE, 'meta.json')) as f:
    meta = json.load(f)
with open(os.path.join(BASE, 'districts.json')) as f:
    all_districts = json.load(f)

FEATURES = meta['features']

def shap_explain(arr):
    imps = xgb_model.feature_importances_
    vals = arr[0]
    items = [{'feature': f, 'value': round(float(v),2), 'importance': round(float(i),4), 'impact': round(float(v*i),3)}
             for f,v,i in zip(FEATURES, vals, imps)]
    return sorted(items, key=lambda x: abs(x['impact']), reverse=True)[:6]

def insights(d, risk):
    ins = [f"State: {d['state']}",
           f"Average IPC crimes per year: {d['total_crime_rate']:.0f}"]
    t = d['crime_trend']
    if t > 50:   ins.append(f"Crime is increasing — trend: +{t:.0f} cases/year")
    elif t < -50:ins.append(f"Crime is decreasing — trend: {t:.0f} cases/year")
    else:        ins.append("Crime rate is relatively stable over 2001-2012")
    ins.append(f"Women crime index: {d['women_crime_index']:.0f} — rape, kidnapping, dowry, assault combined")
    ins.append("Source: National Crime Records Bureau, Government of India")
    return ins

class PredictRequest(BaseModel):
    location: str

@router.post('/predict')
def predict(req: PredictRequest):
    d = get_district_fuzzy(req.location)
    if not d:
        log_search(req.location, None, None)
        raise HTTPException(404, detail=f"'{req.location}' not found. Try: Mumbai, Delhi, Hyderabad, Bangalore, Chennai, Jaipur, Lucknow, Bhopal, Patna, Ranchi, Indore, Nagpur, Surat, Pune, Kolkata")
    arr = np.array([[d['murder_rate'], d['rape_rate'], d['kidnap_rate'], d['robbery_rate'],
                     d['theft_rate'], d['violence_index'], d['women_crime_index'],
                     d['property_crime_index'], d['crime_trend'], d['total_crime_rate']]])
    pred     = xgb_model.predict(arr)[0]
    proba    = xgb_model.predict_proba(arr)[0]
    risk     = le_risk.inverse_transform([pred])[0]
    conf     = round(float(np.max(proba))*100, 1)
    score    = {'LOW':82,'MEDIUM':51,'HIGH':19}[risk]
    log_search(req.location, d['district'], risk)
    log_prediction(d['district'], risk, score, conf)
    return {
        'location_query': req.location, 'matched_district': d['district'],
        'state': d['state'], 'risk_level': risk, 'safety_score': score,
        'confidence': conf,
        'crime_breakdown': [
            {'crime':'Murder',     'value': round(d['murder_rate'],1)},
            {'crime':'Rape',       'value': round(d['rape_rate'],1)},
            {'crime':'Kidnapping', 'value': round(d['kidnap_rate'],1)},
            {'crime':'Robbery',    'value': round(d['robbery_rate'],1)},
            {'crime':'Theft',      'value': round(d['theft_rate'],1)},
        ],
        'shap_explanation': shap_explain(arr),
        'insights': insights(d, risk),
        'trend_direction': 'increasing' if d['crime_trend']>50 else 'decreasing' if d['crime_trend']<-50 else 'stable',
        'women_crime_index': round(d['women_crime_index'],1),
        'violence_index':    round(d['violence_index'],1),
        'model_used': 'XGBoost Classifier',
        'data_source': 'National Crime Records Bureau, Government of India (2001-2012)',
    }

@router.get('/search')
def search(q: str):
    if len(q.strip()) < 2: return []
    return search_districts(q)

@router.get('/meta')
def get_meta(): return meta

@router.get('/districts')
def districts(): return all_districts
