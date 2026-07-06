import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getStats, searchCities } from '../utils/api'

export default function Landing() {
  const [stats, setStats]   = useState(null)
  const [query, setQuery]   = useState('')
  const [results, setResults] = useState([])
  const navigate = useNavigate()

  useEffect(() => { getStats().then(r => setStats(r.data)).catch(() => {}) }, [])

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return }
    const id = setTimeout(() => searchCities(query).then(r => setResults(r.data)).catch(() => {}), 150)
    return () => clearTimeout(id)
  }, [query])

  const goTo = (district) => navigate('/predict', { state: { prefill: district } })

  const S = stats

  return (
    <main>
      {/* HERO */}
      <section style={{padding:'72px 0 60px',borderBottom:'1px solid var(--border)'}}>
        <div className="container">
          <div className="fade-up" style={{maxWidth:660}}>
            <span className="eyebrow">District-level crime risk assessment — India</span>
            <h1 style={{fontSize:'clamp(30px,4.2vw,48px)',fontWeight:700,lineHeight:1.12,margin:'14px 0 18px'}}>
              Statistical crime risk for{' '}
              <span style={{color:'var(--accent)'}}>784 Indian districts</span>
            </h1>
            <p style={{fontSize:16,color:'var(--ink2)',lineHeight:1.75,maxWidth:540}}>
              An XGBoost classifier trained on twelve years of National Crime Records Bureau data
              estimates the relative risk level, safety score, and crime composition for any
              district in India. Built as an academic machine learning project on real government crime statistics.
            </p>
            <div style={{marginTop:32,maxWidth:480,position:'relative'}}>
              <label>Search any district or city</label>
              <input value={query} onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key==='Enter' && results[0] && goTo(results[0].district)}
                placeholder="e.g. Pune, Lucknow, Coimbatore, Ranchi..." style={{fontSize:16,padding:'13px 16px'}}/>
              {results.length > 0 && (
                <div style={{position:'absolute',top:'100%',left:0,right:0,marginTop:4,background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:'var(--radius)',overflow:'hidden',zIndex:10,boxShadow:'0 8px 24px rgba(30,27,46,0.08)'}}>
                  {results.map(r => (
                    <button key={r.district} onClick={() => goTo(r.district)}
                      style={{display:'flex',justifyContent:'space-between',alignItems:'center',width:'100%',textAlign:'left',padding:'11px 16px',background:'none',border:'none',borderBottom:'1px solid var(--border)',cursor:'pointer'}}>
                      <span>
                        <strong style={{fontSize:14}}>{r.district}</strong>
                        <span style={{fontSize:12,color:'var(--ink3)',marginLeft:8}}>{r.state}</span>
                      </span>
                      <span className={`badge badge-${r.risk_level.toLowerCase()}`}>{r.risk_level}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p style={{fontSize:13,color:'var(--ink3)',marginTop:10}}>
              or <Link to="/predict" style={{color:'var(--accent)',fontWeight:600}}>open the full assessment tool</Link>
            </p>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section style={{padding:'40px 0',borderBottom:'1px solid var(--border)'}}>
        <div className="container">
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:1,background:'var(--border)'}}>
            {[
              ['Districts indexed', S?.total_districts ?? 784],
              ['States covered',    S?.total_states ?? 35],
              ['Years of data',     '2001–2012'],
              ['CV accuracy',       S ? `${S.cv_accuracy}%` : '99.1%'],
            ].map(([label, value]) => (
              <div key={label} style={{background:'var(--bg)',padding:'20px 24px'}}>
                <div className="mono" style={{fontSize:26,fontWeight:600,color:'var(--ink)'}}>{value}</div>
                <div style={{fontSize:12.5,color:'var(--ink3)',marginTop:4}}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{padding:'64px 0'}}>
        <div className="container">
          <div style={{display:'grid',gridTemplateColumns:'1fr 1.4fr',gap:56}}>
            <div>
              <span className="eyebrow">How it works</span>
              <h2 style={{fontSize:26,fontWeight:700,margin:'12px 0 0',lineHeight:1.25}}>
                Risk is estimated from historical patterns, not predicted in real time
              </h2>
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:28}}>
              {[
                ['Real government data','Each district pulls from 12 years of NCRB IPC crime records — murder, rape, kidnapping, dowry deaths, robbery, theft, and more.'],
                ['Feature engineering','10 indicators are computed per district — per-year averages, composite violence and women-crime indices, a property-crime index, and a 12-year trend slope.'],
                ['XGBoost classification','The model learns the relationship between these indicators and risk level. It generalises from patterns — not a lookup table.'],
                ['Explainable output','Every result shows which features drove the prediction, so you can understand why a district is classified as it is.'],
              ].map(([title,body]) => (
                <div key={title} style={{paddingLeft:20,borderLeft:'2px solid var(--border)'}}>
                  <h3 style={{fontSize:15,fontWeight:700,marginBottom:6,fontFamily:"'IBM Plex Sans',sans-serif"}}>{title}</h3>
                  <p style={{fontSize:14,color:'var(--ink2)',lineHeight:1.65}}>{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{padding:'52px 0',borderTop:'1px solid var(--border)'}}>
        <div className="container" style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:20}}>
          <div>
            <h2 style={{fontSize:22,fontWeight:700}}>Run an assessment</h2>
            <p style={{fontSize:14,color:'var(--ink2)',marginTop:4}}>Search any Indian district to see its full crime risk profile.</p>
          </div>
          <Link to="/predict" className="btn">Open assessment tool</Link>
        </div>
      </section>

      <footer style={{borderTop:'1px solid var(--border)',padding:'24px 0'}}>
        <div className="container" style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:12}}>
          <span style={{fontSize:13,color:'var(--ink3)'}}>Bharat Crime Index — academic project, GRIET</span>
          <span style={{fontSize:13,color:'var(--ink3)'}}>Data: National Crime Records Bureau, Government of India</span>
        </div>
      </footer>
    </main>
  )
}
