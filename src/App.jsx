import React, { useMemo, useState, useEffect } from "react";
import "./App.css";

/* =====================================
   🕹️ GenVar — GAME MODE (React + CSS)
   v6.1 — Punnett interactivo + predicción + bonus XP + LOGOS
   ===================================== */

const DISEASES = [
  { key: "S", name: "Sindactilia", recessive: "ss", dom: "SS", het: "Ss", emoji: "🖐️" },
  { key: "L", name: "Labio leporino", recessive: "ll", dom: "LL", het: "Ll", emoji: "🙂" },
  { key: "E", name: "Leucemia", recessive: "ee", dom: "EE", het: "Ee", emoji: "🩸" },
  { key: "Z", name: "Alzheimer", recessive: "zz", dom: "ZZ", het: "Zz", emoji: "🧠" },
  { key: "M", name: "Malformación", recessive: "mm", dom: "MM", het: "Mm", emoji: "🧬" },
];

const MEN_PRESET = [
  { id: "m1", name: "Julián", diseaseKey: "S", gt: "Ss" },
  { id: "m2", name: "Mateo", diseaseKey: "L", gt: "Ll" },
  { id: "m3", name: "Andrés", diseaseKey: "E", gt: "Ee" },
  { id: "m4", name: "Carlos", diseaseKey: "Z", gt: "ZZ" },
  { id: "m5", name: "Santiago", diseaseKey: "M", gt: "mm" },
];

const WOMEN_PRESET = [
  { id: "w1", name: "Valeria", diseaseKey: "S", gt: "SS" },
  { id: "w2", name: "Mariana", diseaseKey: "L", gt: "Ll" },
  { id: "w3", name: "Camila", diseaseKey: "E", gt: "EE" },
  { id: "w4", name: "Laura", diseaseKey: "Z", gt: "Zz" },
  { id: "w5", name: "Daniela", diseaseKey: "M", gt: "MM" },
];

/* ========================= Utils ========================= */
const sortGt = (gt) => gt.split("").sort().join("");
const gametes = (gt) => gt.split("");

function crossGenotypes(gt1, gt2) {
  const g1 = gametes(gt1);
  const g2 = gametes(gt2);
  const out = {};
  for (const a of g1) for (const b of g2) {
    const child = sortGt(a + b);
    out[child] = (out[child] || 0) + 1;
  }
  const total = g1.length * g2.length; // 4
  for (const k in out) out[k] = (out[k] / total) * 100;
  return out;
}

function sampleFromDistribution(dist) {
  const items = Object.entries(dist);
  const r = Math.random() * 100;
  let acc = 0;
  for (const [gt, pct] of items) {
    acc += pct;
    if (r <= acc) return gt;
  }
  return items.at(-1)[0];
}

function buildFullGenotypeWithCarrier(person, carrierRate) {
  const full = {};
  DISEASES.forEach(({ key, dom, het }) => {
    full[key] = Math.random() < carrierRate ? het : dom; // portador segun tasa
  });
  full[person.diseaseKey] = person.gt; // activa se respeta
  return full;
}

function punnett2x2(gt1, gt2) {
  const g1 = gametes(gt1);
  const g2 = gametes(gt2);
  return [
    [sortGt(g2[0] + g1[0]), sortGt(g2[0] + g1[1])],
    [sortGt(g2[1] + g1[0]), sortGt(g2[1] + g1[1])],
  ];
}

function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
function randUniform(a, b) { return a + Math.random() * (b - a); }

/* ========================= GAME MODE ========================= */
export default function App(){
  // Pareja
  const [men] = useState(MEN_PRESET);
  const [women] = useState(WOMEN_PRESET);
  const [manId, setManId] = useState(men[0].id);
  const [womanId, setWomanId] = useState(women[0].id);
  const man = useMemo(()=> men.find(m=>m.id===manId), [men,manId]);
  const woman = useMemo(()=> women.find(w=>w.id===womanId), [women,womanId]);

  // Realismo
  const [carrierRatePct, setCarrierRatePct] = useState(12);
  const carrierRate = carrierRatePct/100;
  const [penetrancePct, setPenetrancePct] = useState(100);
  const [exprMean, setExprMean] = useState(70);
  const [exprSpread, setExprSpread] = useState(20);

  // Game HUD
  const [xp, setXp] = useState(()=> Number(localStorage.getItem("genvar_xp")||0));
  const [streak, setStreak] = useState(0);
  const [round, setRound] = useState(0);
  const level = Math.floor(xp/120); // cada 120 XP sube nivel
  const nextLvl = (level+1)*120;
  const progress = clamp(((xp - level*120)/(nextLvl-level*120))*100,0,100);
  useEffect(()=>{ localStorage.setItem("genvar_xp", String(xp)); },[xp]);

  // Estado UI
  const [viewKey, setViewKey] = useState(MEN_PRESET[0].diseaseKey);
  const [baby, setBaby] = useState(null);
  const [flash, setFlash] = useState(false);
  const [prediction, setPrediction] = useState(null); // {row,col,gt}
  const [predResult, setPredResult] = useState(null); // {ok, bonus}

  const manFull = useMemo(()=> buildFullGenotypeWithCarrier(man, carrierRate), [man, carrierRate]);
  const womanFull = useMemo(()=> buildFullGenotypeWithCarrier(woman, carrierRate), [woman, carrierRate]);

  const grid = useMemo(()=> punnett2x2(manFull[viewKey], womanFull[viewKey]), [manFull, womanFull, viewKey]);
  const distView = useMemo(()=> crossGenotypes(manFull[viewKey], womanFull[viewKey]), [manFull, womanFull, viewKey]);

  function simulate(){
    const mf = buildFullGenotypeWithCarrier(man, carrierRate);
    const wf = buildFullGenotypeWithCarrier(woman, carrierRate);

    const childGts = {}; const expressed = [];
    for (const d of DISEASES){
      const dist = crossGenotypes(mf[d.key], wf[d.key]);
      const gt = sampleFromDistribution(dist);
      childGts[d.key] = gt;
      if (gt === d.recessive){
        const express = Math.random()*100 < penetrancePct;
        const severity = express ? Math.round(clamp(randUniform(exprMean-exprSpread, exprMean+exprSpread),0,100)) : 0;
        if (express) expressed.push({key:d.key, name:d.name, severity});
      }
    }

    // Scoring base por severidades expresadas
    const gained = expressed.reduce((s,x)=>s+x.severity,0);
    let bonus = 0; let ok = false;
    if (prediction) {
      const gtPred = prediction.gt;
      const gtReal = childGts[viewKey];
      ok = gtPred === gtReal;
      bonus = ok ? 50 : 0; // premio si acertaste el genotipo del tablero activo
    }

    setXp(x=>x+gained+bonus);
    setRound(r=>r+1);
    setStreak(s=> expressed.length>0 ? s+1 : 0);
    setBaby({ genotypes: childGts, expressed });
    setPredResult(prediction ? { ok, bonus } : null);

    setFlash(true); setTimeout(()=>setFlash(false), 300);
  }

  return (
    <div className="game-root">
      {/* HUD superior */}
      <header className="hud">
        <div className="hud-item">
          <div className="hud-label">Nivel</div>
          <div className="hud-value">{level}</div>
        </div>
        <div className="hud-bar">
          <div className="hud-label">XP</div>
          <div className="bar"><div className="bar-fill" style={{width:`${progress}%`}}/></div>
          <div className="hud-sub">{xp} / {nextLvl}</div>
        </div>
        <div className="hud-item">
          <div className="hud-label">Racha</div>
          <div className={`hud-value ${streak>=3? 'glow':''}`}>{streak}×</div>
        </div>
        <div className="hud-item">
          <div className="hud-label">Ronda</div>
          <div className="hud-value">{round}</div>
        </div>
      </header>

      {/* Hero */}
      <div className="hero-dark">
        <h1>La Boyacá <span>ARCADE</span></h1>
        <p>Elige la pareja, elige una <b>celda</b> del tablero para predecir el genotipo y presiona <b>¡SIMULAR!</b></p>
        <div className="logo-bar">
          <GenVarLogo />
          {/* Coloca el archivo en public/boyaca.png */}
          <img src="/boyaca.png" alt="I.E. Boyacá Pereira" className="logo-img"/>
        </div>
      </div>

      <main className="board">
        {/* Panel pareja */}
        <section className="card neon">
          <h2>👫 1) Pareja</h2>
          <div className="pair">
            <div>
              <label>Hombre</label>
              <select value={manId} onChange={e=>setManId(e.target.value)}>
                {men.map(m=> <option key={m.id} value={m.id}>{m.name} — {DISEASES.find(d=>d.key===m.diseaseKey).name}: {m.gt}</option>)}
              </select>
            </div>
            <div>
              <label>Mujer</label>
              <select value={womanId} onChange={e=>setWomanId(e.target.value)}>
                {women.map(w=> <option key={w.id} value={w.id}>{w.name} — {DISEASES.find(d=>d.key===w.diseaseKey).name}: {w.gt}</option>)}
              </select>
            </div>
          </div>
        </section>

        {/* Panel realismo */}
        <section className="card neon">
          <h2>🧪 2) Realismo</h2>
          <div className="controls">
            <div className="ctrl">
              <label>Portadores: <b>{carrierRatePct}%</b></label>
              <input type="range" min={0} max={30} value={carrierRatePct} onChange={e=>setCarrierRatePct(+e.target.value)} />
            </div>
            <div className="ctrl">
              <label>Penetrancia: <b>{penetrancePct}%</b></label>
              <input type="range" min={0} max={100} value={penetrancePct} onChange={e=>setPenetrancePct(+e.target.value)} />
            </div>
            <div className="ctrl">
              <label>Expresividad media: <b>{exprMean}%</b></label>
              <input type="range" min={0} max={100} value={exprMean} onChange={e=>setExprMean(+e.target.value)} />
            </div>
            <div className="ctrl">
              <label>Expresividad ±: <b>{exprSpread}</b></label>
              <input type="range" min={0} max={40} value={exprSpread} onChange={e=>setExprSpread(+e.target.value)} />
            </div>
          </div>
        </section>

        {/* Panel Punnett interactivo */}
        <section className="card neon">
          <h2>📊 3) Tablero de Punnett — haz tu predicción</h2>
          <div className="chipbar">
            {DISEASES.map(d=> (
              <button key={d.key} className={`chip ${viewKey===d.key?'chip-active':''}`} onClick={()=>{setViewKey(d.key); setPrediction(null);}}>{d.emoji} {d.name}</button>
            ))}
          </div>

          <div className="punnett">
            <div className="p-row p-head"><div></div><div>{manFull[viewKey][0]}</div><div>{manFull[viewKey][1]}</div></div>
            {[0,1].map(r=> (
              <div key={r} className="p-row">
                <div className="p-head-col">{womanFull[viewKey][r]}</div>
                {[0,1].map(c=> {
                  const gt = grid[r][c];
                  const active = prediction && prediction.row===r && prediction.col===c;
                  return (
                    <Cell key={`${r}-${c}`} v={gt} pct={25} active={!!active} onClick={()=> setPrediction({row:r, col:c, gt}) } />
                  );
                })}
              </div>
            ))}
          </div>

          <div className="prob-sum">
            {Object.entries(distView).sort((a,b)=>b[1]-a[1]).map(([gt,p])=> (
              <span key={gt} className="pill">{gt}: <b>{p.toFixed(0)}%</b></span>
            ))}
          </div>

          {prediction && <div className="tiny">Tu predicción: <b>{prediction.gt}</b>. Si aciertas, ganas <b>+50 XP</b> extra.</div>}
        </section>

        {/* Panel simulación / acción */}
        <section className="card neon center">
          <h2>🎮 4) ¡Juega!</h2>
          <button className={`play ${flash?'pop':''}`} onClick={simulate}>🎲 SIMULAR</button>

          {predResult && (
            <div className={`toast ${predResult.ok? 'ok':'bad'}`}>
              {predResult.ok ? '¡ACERTASTE la predicción! +' + predResult.bonus + ' XP 🎉' : 'No coincidió tu predicción 😅 — ¡sigue intentando!'}
            </div>
          )}

          {baby && (
            <div className="results">
              <h3>Resultado</h3>
              <div className="geno-grid">
                {DISEASES.map(({key,name,emoji})=> (
                  <div key={key} className={`geno-item ${prediction && key===viewKey && baby.genotypes[key]===prediction.gt ? 'glow':''}`}>
                    <span className="emoji">{emoji}</span>
                    <div className="name">{name}</div>
                    <div className="code">{baby.genotypes[key]}</div>
                  </div>
                ))}
              </div>

              <div className="diag">
                <h4>Diagnósticos expresados</h4>
                {baby.expressed.length===0 ? (
                  <div className="ok">Sin diagnóstico clínico</div>
                ) : (
                  <ul>
                    {baby.expressed.map(d=> (
                      <li key={d.key}>
                        <b>{d.name}</b>
                        <div className="sev"><span style={{width:`${d.severity}%`}}/></div>
                        <span className="sev-label">{d.severity}%</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="foot">© {new Date().getFullYear()} — Proyecto educativo I.E. Boyacá</footer>

      {/* ======= ESTILOS ARCADE NEON ======= */}
      <style>{`
        .game-root{--bg:#0b0c12; --panel:#141625; --ink:#e8e9ff; --muted:#a6a8c9; --neon:#7c5cff; --neon2:#00e0ff;
          font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu; background: radial-gradient(1200px 500px at 10% -10%, #1b1838 0%, transparent 60%),
          radial-gradient(900px 500px at 100% 0%, #072d3a 0%, transparent 60%), var(--bg); color:var(--ink); min-height:100vh}

        .hud{display:flex; gap:14px; align-items:center; justify-content:center; padding:10px 14px; position:sticky; top:0; z-index:5;
          background:linear-gradient(180deg, rgba(11,12,18,.95), rgba(11,12,18,.7)); backdrop-filter: blur(6px); border-bottom:1px solid #22233a}
        .hud-item{background:var(--panel); border:1px solid #262947; padding:8px 12px; border-radius:12px; text-align:center; min-width:80px}
        .hud-label{font-size:11px; color:var(--muted)}
        .hud-value{font-weight:900; font-size:18px}
        .glow{ text-shadow:0 0 12px var(--neon) }
        .hud-bar{display:flex; align-items:center; gap:8px}
        .bar{width:220px; height:12px; border-radius:999px; background:#0f1020; border:1px solid #2a2c4a; overflow:hidden}
        .bar-fill{height:100%; background:linear-gradient(90deg, var(--neon), var(--neon2))}
        .hud-sub{font-size:11px; color:var(--muted)}

        .hero-dark{text-align:center; padding:28px 16px}
        .hero-dark h1{font-size: clamp(28px, 4vw, 48px); letter-spacing:.08em}
        .hero-dark h1 span{color:var(--neon)}
        .hero-dark p{color:var(--muted)}
        .logo-bar{display:flex; align-items:center; justify-content:center; gap:24px; margin-top:12px}
        .logo-img{height:64px; border-radius:8px; background:#fff; padding:6px; box-shadow:0 0 0 1px #262947, 0 8px 24px rgba(0,0,0,.4)}

        .board{max-width:1100px; margin:0 auto; padding:12px; display:grid; gap:16px}
        .card{background:var(--panel); border:1px solid #262947; border-radius:18px; padding:16px; box-shadow:0 10px 40px rgba(0,0,0,.25)}
        .neon{box-shadow: 0 0 0 1px #262947, inset 0 0 40px rgba(124,92,255,.08)}
        .center{text-align:center}
        h2{margin:0 0 8px}

        .pair{display:grid; gap:12px}
        @media(min-width:860px){.pair{grid-template-columns:1fr 1fr}}
        label{font-size:12px; color:var(--muted)}
        select, input[type=range]{width:100%; background:#0f1020; color:var(--ink); border:1px solid #333658; border-radius:12px; padding:10px; margin-top:6px}
        .controls{display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px}
        @media(max-width:900px){.controls{grid-template-columns:1fr 1fr}}
        .ctrl{background:#0f1020; border:1px solid #333658; padding:10px; border-radius:12px}

        .chipbar{display:flex; gap:10px; flex-wrap:wrap; margin-bottom:10px}
        .chip{background:#0f1020; color:var(--ink); border:1px solid #333658; border-radius:999px; padding:6px 10px; cursor:pointer}
        .chip-active{box-shadow:0 0 12px rgba(124,92,255,.6); border-color:#7c5cff}

        .punnett{display:grid; gap:8px}
        .p-row{display:grid; grid-template-columns:80px 1fr 1fr; gap:8px}
        .p-head{color:#cdd0ff}
        .p-head-col{display:grid; place-items:center; background:#0f1020; border:1px solid #333658; border-radius:12px}

        .cell{position:relative; background:#0f1020; border:1px solid #333658; border-radius:12px; padding:12px; display:grid; place-items:center; overflow:hidden; cursor:pointer}
        .cell .gt{font-weight:800; font-size:18px}
        .cell .pct{position:absolute; bottom:6px; right:8px; font-size:12px; color:var(--muted)}
        .cell::after{content:""; position:absolute; inset:-40%; background:radial-gradient(circle at 30% 30%, rgba(124,92,255,.15), transparent 60%); transform:scale(0); transition: transform .25s ease}
        .cell.show::after{transform:scale(1)}
        .cell.active{outline:2px solid var(--neon); box-shadow:0 0 18px rgba(124,92,255,.6) inset}

        .play{margin-top:8px; border:none; padding:14px 22px; border-radius:14px; font-weight:900; letter-spacing:.08em; cursor:pointer; color:#0b0c12; background:linear-gradient(135deg, var(--neon), var(--neon2)); box-shadow:0 12px 40px rgba(124,92,255,.35)}
        .pop{transform:scale(1.04)}

        .prob-sum{display:flex; flex-wrap:wrap; gap:8px; margin-top:8px}
        .pill{display:inline-flex; gap:6px; align-items:center; background:#0f1020; border:1px solid #333658; border-radius:999px; padding:4px 10px}

        .toast{margin-top:10px; display:inline-block; padding:8px 12px; border-radius:10px; border:1px solid}
        .toast.ok{background:#0f231c; color:#9ff0c7; border-color:#1d3c31}
        .toast.bad{background:#2a1216; color:#ffc4c4; border-color:#4a1c24}

        .geno-grid{display:grid; gap:8px; grid-template-columns:repeat(5, minmax(0,1fr)); margin-top:12px}
        @media(max-width:980px){.geno-grid{grid-template-columns:repeat(2, minmax(0,1fr))}}
        .geno-item{background:#0f1020; border:1px solid #333658; border-radius:12px; padding:10px; text-align:center}
        .geno-item.glow{box-shadow:0 0 18px rgba(0,224,255,.5) inset}
        .geno-item .emoji{font-size:20px}
        .geno-item .name{font-size:12px; color:var(--muted)}
        .geno-item .code{font-weight:900; font-size:16px}

        .diag{margin-top:12px; text-align:left}
        .diag ul{margin:6px 0 0 18px}
        .sev{display:inline-block; width:160px; height:8px; border-radius:999px; background:#1e2138; border:1px solid #2a2c4a; margin:0 8px; vertical-align:middle; position:relative; overflow:hidden}
        .sev span{position:absolute; left:0; top:0; bottom:0; background:linear-gradient(90deg,#ff6aa5,#ffd166)}
        .ok{background:#0f231c; color:#9ff0c7; border:1px solid #1d3c31; padding:8px 10px; border-radius:12px; display:inline-block}

        .foot{text-align:center; color:#7b7ea6; font-size:12px; margin:22px 0}
      `}</style>
    </div>
  );
}

/* ======= LOGO VECTORIAL GENVAR (neón) ======= */
/* ======= LOGO VECTORIAL LA BOYACÁ (neón) ======= */
function GenVarLogo(){
  return (
    <svg className="gv-logo" viewBox="0 0 320 80" xmlns="http://www.w3.org/2000/svg" aria-label="La Boyacá">
      <defs>
        <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7c5cff"/>
          <stop offset="100%" stopColor="#00e0ff"/>
        </linearGradient>
      </defs>
      <g className="gv-glow">
        <text x="8" y="56" fontFamily="Inter, sans-serif" fontWeight="900" fontSize="52" fill="url(#g1)">
          LA BOYACÁ
        </text>
        {/* ADN decorativo */}
        <g transform="translate(230,8)">
          <path d="M0,12 C18,-4 36,28 54,12" stroke="url(#g1)" strokeWidth="4" fill="none"/>
          <path d="M0,36 C18,20 36,52 54,36" stroke="url(#g1)" strokeWidth="4" fill="none"/>
          <circle cx="0" cy="24" r="3" fill="#7c5cff"/>
          <circle cx="54" cy="24" r="3" fill="#00e0ff"/>
        </g>
      </g>
    </svg>
  );
}


function Cell({v, pct=25, onClick, active}){
  const [show,setShow] = useState(false);
  useEffect(()=>{ const t = setTimeout(()=>setShow(true), 80); return ()=>clearTimeout(t); },[v]);
  return (
    <div className={`cell ${show?'show':''} ${active?'active':''}`} onClick={onClick} title={`Probabilidad ~${pct}%`}>
      <div className="gt">{v}</div>
      <div className="pct">{pct}%</div>
    </div>
  );
}
