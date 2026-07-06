import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { predict, searchCities } from '../utils/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const RISK_COLOR = { HIGH:'#B53A2E', MEDIUM:'#B5762E', LOW:'#2F7D4F' }

function Gauge({ score, risk }) {
  const color = RISK_COLOR[risk]
  const deg   = (score / 100) * 180
  return (
    <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:10}}>
      <svg viewBox="0 0 200 115" style={{width:180}}>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--border)" strokeWidth="14" strokeLinecap="round"/>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={`${(score/100)*251} 251`}/>
        <g transform={`rotate(${deg-90},100,100)`}>
          <line x1="100" y1="100" x2="100" y2="34" stroke={color} strokeWidth="2.5" strokeLinecap="round"/>
          <circle cx="100" cy="100" r="5" fill={color}/>
        </g>
        <text x="100" y="90" textAnchor="middle" fontSize="26" fontWeight="700" fill={color} fontFamily="'IBM Plex Mono',monospace">{score}</text>
        <text x="100" y="108" textAnchor="middle" fontSize="11" fill="var(--ink3)">safety score</text>
      </svg>
      <span className={`badge badge-${risk.toLowerCase()}`}>{risk} risk</span>
    </div>
  )
}

export default function Predict() {
  const routerLoc = useLocation()
  const [query, setQuery]     = useState('')
  const [results, setResults] = useState([])
  const [showDrop, setShowDrop] = useState(false)
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const boxRef = useRef(null)

  useEffect(() => {
    const prefill = routerLoc.state?.prefill
    if (prefill) { setQuery(prefill); runPredict(prefill) }
  }, [])

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return }
    const id = setTimeout(() => searchCities(query).then(r => setResults(r.data)).catch(() => {}), 150)
    return () => clearTimeout(id)
  }, [query])

  useEffect(() => {
    const fn = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setShowDrop(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  const runPredict = async (loc) => {
    setError(''); setLoading(true); setResult(null); setShowDrop(false)
    try {
      const res = await predict(loc)
      setResult(res.data)
      setTimeout(() => document.getElementById('results')?.scrollIntoView({behavior:'smooth'}), 80)
    } catch (e) {
  console.log("FULL ERROR:", e);
  console.log("RESPONSE:", e.response);
  console.log("DATA:", e.response?.data);

  setError(
    JSON.stringify(e.response?.data) ||
    e.message ||
    "Unknown error"
  );
} finally { setLoading(false) }
  }

  const riskColor = result ? RISK_COLOR[result.risk_level] : 'var(--accent)'

  return (
    <div style={{padding:'48px 0 80px'}}>
      <div className="container">
        <div className="fade-up" style={{maxWidth:620,marginBottom:36}}>
          <span className="eyebrow">Assessment tool</span>
          <h1 style={{fontSize:30,fontWeight:700,margin:'10px 0 8px'}}>Search a district</h1>
          <p style={{fontSize:14.5,color:'var(--ink2)'}}>
            Type any Indian city or district. All 784 districts from the NCRB dataset are searchable.
          </p>
        </div>

        <div className="panel fade-up" style={{maxWidth:560,marginBottom:44,position:'relative'}} ref={boxRef}>
          <label>District or city name</label>
          <div style={{display:'flex',gap:10}}>
            <div style={{position:'relative',flex:1}}>
              <input value={query}
                onChange={e => { setQuery(e.target.value); setShowDrop(true) }}
                onFocus={() => setShowDrop(true)}
                onKeyDown={e => e.key==='Enter' && runPredict(query.trim())}
                placeholder="Pune, Lucknow, Coimbatore, Ranchi..."/>
              {showDrop && results.length > 0 && (
                <div style={{position:'absolute',top:'100%',left:0,right:0,marginTop:4,background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:'var(--radius)',overflow:'hidden',zIndex:10,boxShadow:'0 8px 24px rgba(30,27,46,0.08)'}}>
                  {results.map(r => (
                    <button key={r.district} onClick={() => { setQuery(r.district); runPredict(r.district) }}
                      style={{display:'flex',justifyContent:'space-between',alignItems:'center',width:'100%',textAlign:'left',padding:'10px 14px',background:'none',border:'none',borderBottom:'1px solid var(--border)',cursor:'pointer'}}>
                      <span>
                        <strong style={{fontSize:13.5}}>{r.district}</strong>
                        <span style={{fontSize:12,color:'var(--ink3)',marginLeft:8}}>{r.state}</span>
                      </span>
                      <span className={`badge badge-${r.risk_level.toLowerCase()}`}>{r.risk_level}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button className="btn" onClick={() => runPredict(query.trim())} disabled={loading} style={{whiteSpace:'nowrap'}}>
              {loading ? 'Assessing…' : 'Assess'}
            </button>
          </div>
          {error && <p style={{color:'var(--high)',fontSize:13,marginTop:10}}>{error}</p>}
        </div>

        {loading && <div className="spinner"/>}

        {result && (
          <div id="results" className="fade-up">
            <div style={{marginBottom:28,display:'flex',justifyContent:'space-between',alignItems:'baseline',flexWrap:'wrap',gap:8}}>
              <div>
                <h2 style={{fontSize:24,fontWeight:700}}>{result.matched_district}</h2>
                <p style={{fontSize:13.5,color:'var(--ink3)',marginTop:2}}>{result.state}</p>
              </div>
              {result.location_query.toUpperCase() !== result.matched_district.toUpperCase() && (
                <span style={{fontSize:12.5,color:'var(--ink3)'}}>matched from "{result.location_query}"</span>
              )}
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,marginBottom:20}}>
              <div className="panel" style={{display:'flex',flexDirection:'column',alignItems:'center',gap:14}}>
                <span style={{alignSelf:'flex-start',fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.04em',color:'var(--ink3)'}}>Safety score</span>
                <Gauge score={result.safety_score} risk={result.risk_level}/>
                <div style={{width:'100%',marginTop:4}}>
                  {[['Model confidence',`${result.confidence}%`],['Classifier','XGBoost'],['Data','NCRB 2001-2012']].map(([k,v]) => (
                    <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'7px 0',borderTop:'1px solid var(--border)',fontSize:13}}>
                      <span style={{color:'var(--ink2)'}}>{k}</span>
                      <strong className="mono">{v}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel">
                <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.04em',color:'var(--ink3)'}}>Key indicators</span>
                <div style={{marginTop:14}}>
                  {result.insights.map((ins,i) => (
                    <div key={i} style={{fontSize:13.5,color:'var(--ink2)',lineHeight:1.7,paddingBottom:8,marginBottom:8,borderBottom:i<result.insights.length-1?'1px solid var(--border)':'none'}}>
                      {ins}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="panel" style={{marginBottom:20}}>
              <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.04em',color:'var(--ink3)'}}>
                Crime composition — average cases per year (real NCRB data)
              </span>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={result.crime_breakdown} margin={{top:16,right:10,left:0,bottom:0}}>
                  <XAxis dataKey="crime" tick={{fontSize:12}}/>
                  <YAxis tick={{fontSize:12}}/>
                  <Tooltip formatter={(v,n,p) => [`${v} cases/yr`,p.payload.crime]}/>
                  <Bar dataKey="value" radius={[3,3,0,0]}>
                    {result.crime_breakdown.map((_,i) => (
                      <Cell key={i} fill={['#B53A2E','#B5762E','#8C4221','#514C68','#2F7D4F'][i]}/>
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="panel" style={{marginBottom:20}}>
              <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.04em',color:'var(--ink3)'}}>
                Feature contribution — what drove this prediction
              </span>
              <p style={{fontSize:12.5,color:'var(--ink3)',marginTop:4,marginBottom:18}}>
                Relative weight each indicator carried in the XGBoost classifier's decision for this district.
              </p>
              {result.shap_explanation.map((s,i) => (
                <div key={i} style={{marginBottom:12}}>
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:12.5,marginBottom:4}}>
                    <span style={{fontWeight:600}}>{s.feature.replace(/_/g,' ')}</span>
                    <span className="mono" style={{color:'var(--ink3)'}}>{(s.importance*100).toFixed(1)}%</span>
                  </div>
                  <div style={{background:'var(--border)',height:6}}>
                    <div style={{background:riskColor,height:6,width:`${Math.min(100,s.importance*100*5)}%`,transition:'width 0.6s'}}/>
                  </div>
                </div>
              ))}
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
              <div className="panel" style={{textAlign:'center'}}>
                <div style={{fontSize:12,color:'var(--ink3)',marginBottom:8}}>Women crime index</div>
                <div className="mono" style={{fontSize:32,fontWeight:700}}>{result.women_crime_index}</div>
                <div style={{fontSize:11.5,color:'var(--ink3)',marginTop:6}}>rape + kidnapping + dowry deaths + assault</div>
              </div>
              <div className="panel" style={{textAlign:'center'}}>
                <div style={{fontSize:12,color:'var(--ink3)',marginBottom:8}}>Violence index</div>
                <div className="mono" style={{fontSize:32,fontWeight:700}}>{result.violence_index}</div>
                <div style={{fontSize:11.5,color:'var(--ink3)',marginTop:6}}>murder + attempted murder + robbery + riots</div>
              </div>
            </div>
            <p style={{fontSize:12,color:'var(--ink3)',marginTop:16}}>Source: {result.data_source}</p>
          </div>
        )}
      </div>
    </div>
  )
}
