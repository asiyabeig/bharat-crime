import { useState } from 'react'

export default function Contact() {
  const [form, setForm]     = useState({ name:'', email:'', message:'' })
  const [sent, setSent]     = useState(false)
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const submit = async () => {
    if (!form.name || !form.email || !form.message) { setError('Please fill in all fields.'); return }
    setLoading(true); setError('')
    try {
      const res = await fetch('https://formspree.io/f/xqevepvb', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ name:form.name, email:form.email, message:form.message }),
      })
      if (res.ok) setSent(true)
      else setError('Submission failed. Please try again.')
    } catch { setError('Network error. Check your connection.') }
    finally { setLoading(false) }
  }

  return (
    <div style={{padding:'48px 0 80px'}}>
      <div className="container" style={{maxWidth:760}}>
        <div className="fade-up" style={{marginBottom:36}}>
          <span className="eyebrow">Contact</span>
          <h1 style={{fontSize:30,fontWeight:700,margin:'10px 0 8px'}}>Get in touch</h1>
          <p style={{fontSize:14.5,color:'var(--ink2)'}}>Questions about the project, dataset, or methodology are welcome.</p>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1.4fr 1fr',gap:24}}>
          <div className="panel">
            {sent ? (
              <div style={{padding:'32px 0',textAlign:'center'}}>
                <div style={{fontSize:18,fontWeight:700,color:'var(--low)',marginBottom:8}}>Message sent</div>
                <p style={{fontSize:14,color:'var(--ink2)'}}>Thank you. We will get back to you shortly.</p>
              </div>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:16}}>
                <div>
                  <label>Name</label>
                  <input value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Your name"/>
                </div>
                <div>
                  <label>Email</label>
                  <input type="email" value={form.email} onChange={e=>set('email',e.target.value)} placeholder="you@example.com"/>
                </div>
                <div>
                  <label>Message</label>
                  <textarea rows={5} value={form.message} onChange={e=>set('message',e.target.value)} placeholder="Your message"
                    style={{fontFamily:'inherit',fontSize:15,color:'var(--ink)',background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:'var(--radius)',padding:'11px 14px',width:'100%',outline:'none',resize:'vertical'}}/>
                </div>
                {error && <p style={{fontSize:13,color:'var(--high)',marginTop:-4}}>{error}</p>}
                <button className="btn" onClick={submit} disabled={loading} style={{alignSelf:'flex-start'}}>
                  {loading ? 'Sending...' : 'Send message'}
                </button>
              </div>
            )}
          </div>

          <div className="panel">
            <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.04em',color:'var(--ink3)'}}>Project details</span>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13.5,marginTop:14}}>
              <tbody>
                {[
                  ['Institution','GRIET, Hyderabad'],
                  ['Department','Data Science'],
                  ['Type','Mini project — CSBS'],
                  ['Dataset','NCRB, Govt of India'],
                  ['Model','XGBoost classifier'],
                  ['Guide','Ms. Dr Aruna Kumari'],
                ].map(([k,v])=>(
                  <tr key={k}>
                    <td style={{padding:'8px 0',borderBottom:'1px solid var(--border)',color:'var(--ink3)'}}>{k}</td>
                    <td style={{padding:'8px 0',borderBottom:'1px solid var(--border)'}}>{v}</td>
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
