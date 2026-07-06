"""
train.py — Run once to generate all model files.
Usage: python backend/model/train.py
"""
import pandas as pd
import numpy as np
import joblib, json, os
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import classification_report, accuracy_score
from xgboost import XGBClassifier

BASE = os.path.dirname(__file__)
DATA = os.path.join(BASE, '..', '..', 'data', 'india_crimes.csv')

print("=" * 60)
print("LOADING REAL NCRB INDIA CRIME DATA")
print("=" * 60)

df = pd.read_csv(DATA)
print(f"Raw records: {len(df)}")

df = df[~df['DISTRICT'].str.contains('TOTAL', case=False, na=False)]
df = df[~df['DISTRICT'].str.contains('RLY', case=False, na=False)]
df.columns = df.columns.str.strip()
df = df.dropna()
print(f"After cleaning: {len(df)} records, {df['DISTRICT'].nunique()} districts")

agg = df.groupby(['STATE/UT', 'DISTRICT']).agg(
    years            = ('YEAR', 'count'),
    murder_total     = ('MURDER', 'sum'),
    rape_total       = ('RAPE', 'sum'),
    kidnapping_total = ('KIDNAPPING & ABDUCTION', 'sum'),
    dacoity_total    = ('DACOITY', 'sum'),
    robbery_total    = ('ROBBERY', 'sum'),
    burglary_total   = ('BURGLARY', 'sum'),
    theft_total      = ('THEFT', 'sum'),
    riots_total      = ('RIOTS', 'sum'),
    dowry_total      = ('DOWRY DEATHS', 'sum'),
    assault_women    = ('ASSAULT ON WOMEN WITH INTENT TO OUTRAGE HER MODESTY', 'sum'),
    cruelty_husband  = ('CRUELTY BY HUSBAND OR HIS RELATIVES', 'sum'),
    attempt_murder   = ('ATTEMPT TO MURDER', 'sum'),
    total_ipc        = ('TOTAL IPC CRIMES', 'sum'),
).reset_index()

agg['murder_rate']      = agg['murder_total']    / agg['years']
agg['rape_rate']        = agg['rape_total']       / agg['years']
agg['kidnap_rate']      = agg['kidnapping_total'] / agg['years']
agg['robbery_rate']     = agg['robbery_total']    / agg['years']
agg['theft_rate']       = agg['theft_total']      / agg['years']
agg['total_crime_rate'] = agg['total_ipc']        / agg['years']

agg['violence_index'] = (
    agg['murder_rate'] * 3 +
    agg['attempt_murder'] / agg['years'] * 2 +
    agg['robbery_rate'] +
    agg['riots_total'] / agg['years']
)
agg['women_crime_index'] = (
    agg['rape_rate'] * 3 +
    agg['kidnap_rate'] * 2 +
    agg['dowry_total'] / agg['years'] * 2 +
    agg['assault_women'] / agg['years'] +
    agg['cruelty_husband'] / agg['years']
)
agg['property_crime_index'] = (
    agg['theft_rate'] +
    agg['robbery_rate'] * 2 +
    agg['burglary_total'] / agg['years'] +
    agg['dacoity_total'] / agg['years'] * 2
)

def calc_trend(state, district):
    sub = df[(df['STATE/UT'] == state) & (df['DISTRICT'] == district)].sort_values('YEAR')
    if len(sub) < 3: return 0.0
    return float(np.polyfit(sub['YEAR'].values, sub['TOTAL IPC CRIMES'].values, 1)[0])

print("Calculating crime trends...")
agg['crime_trend'] = agg.apply(lambda r: calc_trend(r['STATE/UT'], r['DISTRICT']), axis=1)

p33 = agg['total_crime_rate'].quantile(0.33)
p66 = agg['total_crime_rate'].quantile(0.66)

agg['risk_level'] = agg['total_crime_rate'].apply(
    lambda r: 'LOW' if r <= p33 else 'MEDIUM' if r <= p66 else 'HIGH'
)
print(f"Risk distribution:\n{agg['risk_level'].value_counts()}")

FEATURES = [
    'murder_rate', 'rape_rate', 'kidnap_rate', 'robbery_rate', 'theft_rate',
    'violence_index', 'women_crime_index', 'property_crime_index',
    'crime_trend', 'total_crime_rate',
]

X = agg[FEATURES].fillna(0)
le_risk = LabelEncoder()
y = le_risk.fit_transform(agg['risk_level'])

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print("\nTraining XGBoost...")
xgb = XGBClassifier(n_estimators=200, max_depth=5, learning_rate=0.08,
                    subsample=0.8, colsample_bytree=0.8, random_state=42,
                    eval_metric='mlogloss', verbosity=0)
xgb.fit(X_train, y_train)
xgb_acc = accuracy_score(y_test, xgb.predict(X_test))
cv = cross_val_score(xgb, X, y, cv=5, scoring='accuracy')
print(f"XGBoost Accuracy: {xgb_acc:.4f} | CV: {cv.mean():.4f} ± {cv.std():.4f}")
print(classification_report(y_test, xgb.predict(X_test), target_names=le_risk.classes_))

print("Training Random Forest (baseline)...")
rf = RandomForestClassifier(n_estimators=150, max_depth=10, random_state=42, n_jobs=-1)
rf.fit(X_train, y_train)
rf_acc = accuracy_score(y_test, rf.predict(X_test))
print(f"Random Forest Accuracy: {rf_acc:.4f}")

joblib.dump(xgb,    os.path.join(BASE, 'xgb_model.pkl'))
joblib.dump(rf,     os.path.join(BASE, 'rf_model.pkl'))
joblib.dump(le_risk,os.path.join(BASE, 'le_risk.pkl'))

district_lookup = {}
for _, row in agg.iterrows():
    key = row['DISTRICT'].upper().strip()
    district_lookup[key] = {
        'district': row['DISTRICT'], 'state': row['STATE/UT'],
        'risk_level': row['risk_level'],
        'total_crime_rate': round(row['total_crime_rate'], 2),
        'murder_rate':      round(row['murder_rate'], 2),
        'rape_rate':        round(row['rape_rate'], 2),
        'kidnap_rate':      round(row['kidnap_rate'], 2),
        'robbery_rate':     round(row['robbery_rate'], 2),
        'theft_rate':       round(row['theft_rate'], 2),
        'violence_index':   round(row['violence_index'], 2),
        'women_crime_index':round(row['women_crime_index'], 2),
        'property_crime_index': round(row['property_crime_index'], 2),
        'crime_trend':      round(row['crime_trend'], 4),
        'features': [round(row[f], 4) for f in FEATURES],
    }

joblib.dump(district_lookup, os.path.join(BASE, 'district_lookup.pkl'))

meta = {
    'features': FEATURES,
    'xgb_accuracy': round(xgb_acc * 100, 2),
    'rf_accuracy':  round(rf_acc * 100, 2),
    'cv_mean':      round(cv.mean() * 100, 2),
    'cv_std':       round(cv.std() * 100, 2),
    'total_districts': len(district_lookup),
    'total_states':    int(agg['STATE/UT'].nunique()),
    'years_covered':   '2001-2012',
    'data_source':     'National Crime Records Bureau, Government of India',
    'p33_threshold':   round(p33, 2),
    'p66_threshold':   round(p66, 2),
}
with open(os.path.join(BASE, 'meta.json'), 'w') as f:
    json.dump(meta, f, indent=2)

all_districts = sorted([
    {'district': row['DISTRICT'], 'state': row['STATE/UT'], 'risk': row['risk_level']}
    for _, row in agg.iterrows()
], key=lambda x: x['district'])

with open(os.path.join(BASE, 'districts.json'), 'w') as f:
    json.dump(all_districts, f, indent=2)

print("\n" + "="*60)
print(f"DONE — {len(district_lookup)} districts | XGBoost {xgb_acc*100:.1f}% | RF {rf_acc*100:.1f}%")
print("="*60)
