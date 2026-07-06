function Block({ n, title, children }) {
  return (
    <div style={{display:'grid',gridTemplateColumns:'40px 1fr',gap:20,paddingBottom:32,marginBottom:32,borderBottom:'1px solid var(--border)'}}>
      <span className="mono" style={{fontSize:13,color:'var(--ink3)',paddingTop:3}}>{n}</span>
      <div>
        <h3 style={{fontSize:18,fontWeight:700,marginBottom:10}}>{title}</h3>
        <div style={{fontSize:14.5,color:'var(--ink2)',lineHeight:1.8}}>{children}</div>
      </div>
    </div>
  )
}

export default function About() {
  return (
    <div style={{padding:'48px 0 80px'}}>
      <div className="container" style={{maxWidth:760}}>

        <div className="fade-up" style={{marginBottom:48}}>
          <span className="eyebrow">About this project</span>
          <h1 style={{fontSize:32,fontWeight:700,margin:'12px 0 16px'}}>
            Bharat Crime Index
          </h1>
          <p style={{fontSize:15.5,color:'var(--ink2)',lineHeight:1.8,maxWidth:640}}>
            A machine learning project that estimates crime risk for Indian districts using
            twelve years of real government data from the National Crime Records Bureau,
            Ministry of Home Affairs, Government of India.
          </p>
        </div>

        <Block n="01" title="Why this exists">
          <p>
            India records millions of IPC crimes annually across hundreds of administrative districts.
            Most existing academic work on crime prediction is built for western cities using western data,
            produces outputs only researchers can read, and gives no explanation of what drove the result.
          </p>
          <p style={{marginTop:12}}>
            This project is built specifically for Indian districts, trained on real government data,
            delivered through a public web interface, and designed to show its reasoning on every prediction
            rather than returning an unexplained label.
          </p>
        </Block>

        <Block n="02" title="The data">
          <p>
            The dataset is the district-wise IPC crimes report published by the National Crime Records
            Bureau (NCRB), an office under the Ministry of Home Affairs, Government of India. It covers
            2001 to 2012 and records annual case counts for every district across categories including
            murder, attempt to murder, rape, kidnapping and abduction, dacoity, robbery, burglary, theft,
            riots, dowry deaths, assault on women, and cruelty by husband or his relatives.
          </p>
          <p style={{marginTop:12}}>
            After removing aggregate and railway-jurisdiction rows, 784 real districts remain across
            35 states and union territories, with 9,017 district-year records in total.
          </p>
          <div style={{marginTop:16,background:'var(--surface)',borderRadius:'var(--radius)',padding:'16px 20px',borderLeft:'3px solid var(--accent)'}}>
            <span style={{fontSize:13,fontWeight:600,color:'var(--ink)'}}>Source — </span>
            <span style={{fontSize:13,color:'var(--ink2)'}}>National Crime Records Bureau, Ministry of Home Affairs, Government of India · Published on data.gov.in and Kaggle (rajanand/crime-in-india)</span>
          </div>
        </Block>

        <Block n="03" title="How the features are built">
          <p>
            Raw yearly crime counts are not fed directly to the model. For each district, all twelve
            years of records are aggregated into ten indicators:
          </p>
          <div style={{marginTop:16,display:'flex',flexDirection:'column',gap:10}}>
            {[
              ['murder_rate',           'Average murder cases per year'],
              ['rape_rate',             'Average rape cases per year'],
              ['kidnap_rate',           'Average kidnapping cases per year'],
              ['robbery_rate',          'Average robbery cases per year'],
              ['theft_rate',            'Average theft cases per year'],
              ['violence_index',        'Weighted: murder×3 + attempted murder×2 + robbery + riots'],
              ['women_crime_index',     'Weighted: rape×3 + kidnapping×2 + dowry deaths×2 + assault + cruelty'],
              ['property_crime_index',  'Weighted: theft + robbery×2 + burglary + dacoity×2'],
              ['crime_trend',           'Slope of a linear fit of total crimes against year — captures whether crime is rising or falling'],
              ['total_crime_rate',      'Average total IPC crimes per year — the primary signal for risk banding'],
            ].map(([name, desc]) => (
              <div key={name} style={{display:'flex',gap:12,padding:'10px 0',borderBottom:'1px solid var(--border)'}}>
                <span className="mono" style={{fontSize:12,color:'var(--accent)',minWidth:200,paddingTop:2}}>{name}</span>
                <span style={{fontSize:13.5,color:'var(--ink2)'}}>{desc}</span>
              </div>
            ))}
          </div>
        </Block>

        <Block n="04" title="How the model works">
          <p>
            Districts are labelled LOW, MEDIUM, or HIGH based on which third of the total crime rate
            distribution they fall into. An XGBoost gradient-boosted tree classifier (200 estimators,
            max depth 5, learning rate 0.08) is then trained on the ten features to predict this label.
          </p>
          <p style={{marginTop:12}}>
            A Random Forest classifier (150 estimators, max depth 10) is trained alongside as a
            baseline. XGBoost is used for live predictions because it outperforms the baseline.
            Both models are evaluated on a held-out test set (20% split, stratified) and through
            five-fold cross-validation.
          </p>
          <p style={{marginTop:12}}>
            Because the risk label is derived from total_crime_rate, which is also one of the ten
            input features, the model achieves very high accuracy. This is expected — the classifier
            is learning to recover a structure that is latent in the data, not predicting an
            independent outcome from scratch.
          </p>
        </Block>

        <Block n="05" title="How predictions are explained">
          <p>
            Every prediction returns the relative contribution of each feature to that district's
            classification. This is computed from the XGBoost model's built-in feature importances
            weighted by the district's actual feature values. The result shows which indicators —
            rape rate, violence index, crime trend, total crime rate — were most responsible for
            the model's decision for that specific district.
          </p>
          <p style={{marginTop:12}}>
            This makes the system interpretable rather than a black box, which matters when the
            output is used to understand crime composition in a real place.
          </p>
        </Block>

        <Block n="06" title="What this project is not">
          <p>
            This system does not predict future crime. It does not detect crime in real time. It
            does not use satellite imagery, CCTV data, social media, or any other live feed. It
            estimates relative historical risk based on twelve-year-old government records.
          </p>
          <p style={{marginTop:12}}>
            The risk labels are relative to this dataset's own distribution — a LOW-risk district
            is low relative to other Indian districts in this dataset, not against some absolute
            safety standard. The data ends in 2012 and does not reflect changes in crime patterns
            since then.
          </p>
        </Block>

        <Block n="07" title="How it differs from the base paper">
          <p>
            The base paper (Butt et al., 2021) clusters a city into fixed geographic zones using
            HDBSCAN and forecasts crime count per zone using SARIMA time-series models. The output
            is a number — predicted crime count for the next period — with no user interface and
            no explanation of what drove the forecast. The system works only for pre-defined zones
            in one city (New York) and cannot assess any location not included in the original
            clustering.
          </p>
          <p style={{marginTop:12}}>
            This project classifies risk level rather than forecasting count, works across 784 real
            Indian administrative districts, delivers results through a web application anyone can
            use, shows which features drove each prediction, and is trained on Indian government data.
          </p>
        </Block>

        <div className="panel" style={{marginTop:8}}>
          <span style={{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.04em',color:'var(--ink3)'}}>Stack</span>
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:14,marginTop:14}}>
            <tbody>
              {[
                ['Frontend',  'React, Vite, Recharts'],
                ['Backend',   'FastAPI (Python)'],
                ['Database',  'SQLite — 784 districts + prediction logs'],
                ['ML Model',  'XGBoost (primary), Random Forest (baseline)'],
                ['Data',      'NCRB India — 9,017 records, 784 districts, 2001–2012'],
              ].map(([k,v]) => (
                <tr key={k}>
                  <td style={{padding:'9px 0',borderBottom:'1px solid var(--border)',color:'var(--ink3)',width:'30%'}}>{k}</td>
                  <td style={{padding:'9px 0',borderBottom:'1px solid var(--border)'}} className="mono">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  )
}
