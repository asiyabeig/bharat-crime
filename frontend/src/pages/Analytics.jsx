import { useEffect, useState } from 'react'
import { getStats, getTopRisky, getSafest, getByState, getCrimeDist, getRiskDist } from '../utils/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts'

const COLORS = ['#B53A2E','#B5762E','#8C4221','#514C68','#2F7D4F']
const RC     = { HIGH:'#B53A2E', MEDIUM:'#B5762E', LOW:'#2F7D4F' }

function Panel({ label, sub, children }) {
  return (
    <div className="panel" style={{marginBottom:20}}>
      <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.04em',color:'var(--ink3)'}}>{label}</span>
      {sub && <p style={{fontSize:12,color:'var(--ink3)',marginTop:3}}>{sub}</p>}
      <div style={{marginTop:16}}>{children}</div>
    </div>
  )
}

export default function Analytics() {
  const [stats,setStats]   = useState(null)
  const [top,setTop]       = useState([])
  const [safe,setSafe]     = useState([])
  const [byState,setState] = useState([])
  const [cd,setCd]         = useState([])
  const [rd,setRd]         = useState([])

  useEffect(() => {
    getStats().then(r=>setStats(r.data))
    getTopRisky().then(r=>setTop(r.data))
    getSafest().then(r=>setSafe(r.data))
    getByState().then(r=>setState(r.data))
    getCrimeDist().then(r=>setCd(r.data))
    getRiskDist().then(r=>setRd(r.data))
  },[])

  if (!stats) return <div className="spinner" style={{marginTop:80}}/>

  return (
    <div style={{padding:'48px 0 80px'}}>
      <div className="container">
        <div className="fade-up" style={{maxWidth:620,marginBottom:36}}>
          <span className="eyebrow">Aggregate analytics</span>
          <h1 style={{fontSize:30,fontWeight:700,margin:'10px 0 8px'}}>National crime distribution</h1>
          <p style={{fontSize:14.5,color:'var(--ink2)'}}>
            Computed from {stats.total_districts} districts across {stats.total_states} states, 2001–2012.
          </p>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:1,background:'var(--border)',marginBottom:32}}>
          {[
            ['High risk districts', stats.high_risk_count,   RC.HIGH],
            ['Medium risk',         stats.medium_risk_count, RC.MEDIUM],
            ['Low risk',            stats.low_risk_count,    RC.LOW],
            ['Assessments run',     stats.predictions_made,  'var(--ink)'],
          ].map(([label,value,color]) => (
            <div key={label} style={{background:'var(--bg)',padding:'20px 24px'}}>
              <div className="mono" style={{fontSize:26,fontWeight:600,color}}>{value}</div>
              <div style={{fontSize:12,color:'var(--ink3)',marginTop:4}}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
          <Panel label="Risk level distribution" sub="Share of districts in each risk band">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={rd} dataKey="count" nameKey="level" cx="50%" cy="50%" outerRadius={75}
                  label={({level,percentage})=>`${level} ${percentage}%`}>
                  {rd.map((d,i)=><Cell key={i} fill={RC[d.level]}/>)}
                </Pie>
                <Tooltip formatter={(v,n,p)=>[`${v} districts`,p.payload.level]}/>
              </PieChart>
            </ResponsiveContainer>
          </Panel>
          <Panel label="Crime type share" sub="Proportion of total recorded incidents by category">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={cd} margin={{top:0,right:10,left:0,bottom:0}}>
                <XAxis dataKey="crime" tick={{fontSize:11}}/>
                <YAxis tick={{fontSize:11}} tickFormatter={v=>`${v}%`}/>
                <Tooltip formatter={v=>`${v}%`}/>
                <Bar dataKey="percentage" radius={[3,3,0,0]}>
                  {cd.map((_,i)=><Cell key={i} fill={COLORS[i]}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Panel>
        </div>

        <Panel label="Highest crime-rate districts" sub="Top 15 by total average annual IPC crimes">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={top} layout="vertical" margin={{top:0,right:50,left:10,bottom:0}}>
              <XAxis type="number" tick={{fontSize:11}}/>
              <YAxis type="category" dataKey="district" tick={{fontSize:10}} width={110}/>
              <Tooltip/>
              <Bar dataKey="total_crime_rate" radius={[0,3,3,0]}>
                {top.map((d,i)=><Cell key={i} fill={RC[d.risk_level]}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel label="Lowest crime-rate districts" sub="Bottom 15 — relatively safer districts">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={safe} layout="vertical" margin={{top:0,right:50,left:10,bottom:0}}>
              <XAxis type="number" tick={{fontSize:11}}/>
              <YAxis type="category" dataKey="district" tick={{fontSize:10}} width={110}/>
              <Tooltip/>
              <Bar dataKey="total_crime_rate" radius={[0,3,3,0]}>
                {safe.map((d,i)=><Cell key={i} fill={RC[d.risk_level]}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel label="States by average district crime rate" sub="Top 15 states averaged across their districts">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byState} margin={{top:0,right:10,left:0,bottom:50}}>
              <XAxis dataKey="state" tick={{fontSize:9.5,angle:-35,textAnchor:'end'}} interval={0}/>
              <YAxis tick={{fontSize:11}}/>
              <Tooltip/>
              <Bar dataKey="avg_crime_rate" fill="var(--accent)" radius={[3,3,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <div className="panel">
          <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.04em',color:'var(--ink3)'}}>
            Highest crime-rate districts — full detail
          </span>
          <div style={{overflowX:'auto',marginTop:16}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13.5}}>
              <thead>
                <tr>{['#','District','State','Risk','Crimes/yr','Women idx','Violence idx'].map(h=>(
                  <th key={h} style={{textAlign:'left',padding:'9px 12px',fontSize:11,fontWeight:700,color:'var(--ink3)',textTransform:'uppercase',letterSpacing:'0.03em',borderBottom:'1px solid var(--border)'}}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {top.map((d,i)=>(
                  <tr key={d.district}>
                    <td style={{padding:'10px 12px',borderBottom:'1px solid var(--border)',color:'var(--ink3)'}} className="mono">{i+1}</td>
                    <td style={{padding:'10px 12px',borderBottom:'1px solid var(--border)',fontWeight:600}}>{d.district}</td>
                    <td style={{padding:'10px 12px',borderBottom:'1px solid var(--border)',color:'var(--ink2)'}}>{d.state}</td>
                    <td style={{padding:'10px 12px',borderBottom:'1px solid var(--border)'}}><span className={`badge badge-${d.risk_level.toLowerCase()}`}>{d.risk_level}</span></td>
                    <td style={{padding:'10px 12px',borderBottom:'1px solid var(--border)'}} className="mono">{d.total_crime_rate}</td>
                    <td style={{padding:'10px 12px',borderBottom:'1px solid var(--border)'}} className="mono">{d.women_crime_index}</td>
                    <td style={{padding:'10px 12px',borderBottom:'1px solid var(--border)'}} className="mono">{d.violence_index}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
