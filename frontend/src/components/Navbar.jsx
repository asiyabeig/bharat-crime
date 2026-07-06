import { Link, useLocation } from 'react-router-dom'
const links = [
  {path:'/',label:'Overview'},{path:'/predict',label:'Assess'},
  {path:'/analytics',label:'Analytics'},{path:'/about',label:'About'},
  {path:'/contact',label:'Contact'},
]
export default function Navbar() {
  const { pathname } = useLocation()
  return (
    <nav style={{position:'sticky',top:0,zIndex:100,background:'rgba(250,250,247,0.94)',backdropFilter:'blur(10px)',borderBottom:'1px solid var(--border)'}}>
      <div className="container" style={{height:60,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <Link to="/" style={{display:'flex',alignItems:'baseline',gap:6}}>
          <span style={{fontFamily:"'Source Serif 4',serif",fontSize:18,fontWeight:700,color:'var(--ink)'}}>Bharat Crime Index</span>
        </Link>
        <div style={{display:'flex',gap:2,alignItems:'center'}}>
          {links.map(l => (
            <Link key={l.path} to={l.path} style={{padding:'7px 14px',fontSize:13.5,fontWeight:500,
              color:pathname===l.path?'var(--ink)':'var(--ink2)',
              borderBottom:pathname===l.path?'2px solid var(--accent)':'2px solid transparent'}}>
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}
