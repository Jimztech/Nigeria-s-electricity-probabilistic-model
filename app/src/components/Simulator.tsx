import { useEffect, useState } from 'react';
import { results, calib } from '../lib/data';
import { SCENARIOS } from '../lib/scenarios';
import { simulate, SimResult, Scenario, validateScenario } from '../lib/simulate';
import { Histogram, Fan } from './Scenarios';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Figure, Legend, Tip, pct, fmt } from './ui';

const PRIORS = { access: 0.3, reliable: 0.4, both: 0.3 };

function Slider({ id, label, value, min, max, step, onChange, show }: any) {
  return (
    <label className="small" style={{ display: 'block' }} htmlFor={id}>
      <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>{label}</span><b className="num">{show(value)}</b></span>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} style={{ width: '100%', accentColor: 'var(--nga)', minHeight: 32 }} />
    </label>
  );
}

export default function Simulator() {
  const [sc, setSc] = useState<Scenario>({ ...SCENARIOS[1], name: 'Custom' });
  const [n, setN] = useState(10000), [seed, setSeed] = useState(2076), [which, setWhich] = useState<'full' | 'access'>('full');
  const [res, setRes] = useState<SimResult | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const set = (k: keyof Scenario) => (v: any) => setSc((s) => ({ ...s, [k]: v }));

  const run = () => {
    const e = validateScenario(sc);
    if (e) { setErr(e); return; }
    setBusy(true); setErr('');
    setTimeout(() => {
      try {
        const m = which === 'full' ? { std: results.std, cov: results.cov, train: { beta: results.beta } } : { std: results.accessOnlyModel.std, cov: results.accessOnlyModel.cov, train: { beta: results.accessOnlyModel.beta } };
        setRes(simulate(m as any, calib.nigeria_start, sc, n, seed, 2076, which === 'full' ? [0, 1, 2, 3, 4] : [0]));
      } catch (e: any) { setErr(`Simulation failed: ${e.message}`); setRes(null); }
      setBusy(false);
    }, 20);
  };
  useEffect(run, []); // eslint-disable-line

  return (
    <section id="simulator">
      <div className="wrap">
        <h2>Probability simulator: change the assumptions and re-run</h2>
        <p className="lede">Start from any scenario, move the assumptions, and run up to 20,000 new simulated futures in your browser. The seed makes every run reproducible: the same settings and seed always give the same answer.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '14px 0' }}>
          {SCENARIOS.map((s) => <button key={s.name} className="ghost" onClick={() => setSc({ ...s, name: 'Custom' })}>Load {s.name.toLowerCase()}</button>)}
        </div>
        <div className="grid2">
          <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
            <Slider id="s-kappa" label="Access gap closed per year (κ median)" value={sc.kappaMedian} min={0.005} max={0.2} step={0.001} onChange={set('kappaMedian')} show={(v: number) => `${(v * 100).toFixed(1)}%`} />
            <p className="small muted" style={{ margin: '-8px 0 0' }}>Nigeria 2000–24: {(calib.kappa_nga * 100).toFixed(1)}% · peer median {(calib.kappa_peer_quantiles['0.5'] * 100).toFixed(1)}% · peer 75th percentile {(calib.kappa_peer_quantiles['0.75'] * 100).toFixed(1)}%</p>
            <Slider id="s-gdp" label="GDP per person growth" value={sc.gdpGrowthMean} min={-3} max={7} step={0.1} onChange={set('gdpGrowthMean')} show={(v: number) => `${v.toFixed(1)}%/yr`} />
            <Slider id="s-dem" label="Demand per person growth" value={sc.demandGrowthMean} min={-3} max={8} step={0.1} onChange={set('demandGrowthMean')} show={(v: number) => `${v.toFixed(1)}%/yr`} />
            <Slider id="s-hmin" label="Today's household supply, low end (assumption)" value={sc.hoursStartMin} min={0} max={24} step={0.5} onChange={(v: number) => setSc((s) => ({ ...s, hoursStartMin: v, hoursStartMax: Math.max(v, s.hoursStartMax) }))} show={(v: number) => `${v} h`} />
            <Slider id="s-hmax" label="Today's household supply, high end (assumption)" value={sc.hoursStartMax} min={0} max={24} step={0.5} onChange={(v: number) => setSc((s) => ({ ...s, hoursStartMax: v, hoursStartMin: Math.min(v, s.hoursStartMin) }))} show={(v: number) => `${v} h`} />
            <Slider id="s-lam" label="Outage deficit shrink rate (λ median)" value={sc.lambdaMedian} min={0.001} max={0.15} step={0.001} onChange={set('lambdaMedian')} show={(v: number) => `${(v * 100).toFixed(1)}%/yr`} />
            <Slider id="s-rho" label="Link between access and reliability progress (ρ)" value={sc.rho} min={-1} max={1} step={0.05} onChange={set('rho')} show={(v: number) => v.toFixed(2)} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'end' }}>
              <label className="small">Model<br /><select id="s-model" value={which} onChange={(e) => setWhich(e.target.value as any)}><option value="full">Full (5 features)</option><option value="access">Access-only</option></select></label>
              <label className="small">Simulations<br /><select id="s-n" value={n} onChange={(e) => setN(+e.target.value)}>{[1000, 5000, 10000, 20000].map((v) => <option key={v} value={v}>{v.toLocaleString()}</option>)}</select></label>
              <label className="small">Seed<br /><input id="s-seed" type="number" value={seed} onChange={(e) => setSeed(Math.floor(+e.target.value) || 1)} style={{ width: 110 }} /></label>
              <label className="small" style={{ display: 'flex', gap: 6, alignItems: 'center', minHeight: 44 }}><input id="s-pu" type="checkbox" checked={sc.paramUncertainty} onChange={(e) => set('paramUncertainty')(e.target.checked)} /> Coefficient uncertainty</label>
              <button onClick={run} disabled={busy}>{busy ? 'Running…' : 'Run simulation'}</button>
            </div>
            {err && <div className="note">{err}</div>}
          </div>
          <div>
            {res && <>
              <div className="grid3" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 12 }}>
                {[['A: ≥99% access', res.pAccess, PRIORS.access, res.se.access], ['B: ≥22 h/day', res.pReliable, PRIORS.reliable, res.se.reliable], ['A and B', res.pBoth, PRIORS.both, res.se.both]].map(([l, v, p, se]: any) => (
                  <div key={l} style={{ borderTop: '3px solid var(--nga)', paddingTop: 8 }}>
                    <div className="small muted">{l}</div>
                    <div className="num" style={{ fontFamily: 'var(--serif)', fontSize: 36, lineHeight: 1.1 }}>{pct(v)}</div>
                    <div className="small muted num">±{(se * 196).toFixed(1)} pts · your prior {pct(p, 0)}</div>
                  </div>
                ))}
              </div>
              <p className="small muted" style={{ marginTop: 10 }}>{res.n.toLocaleString()} paths, seed {seed}. The mechanical rule (simulated access path itself ≥99%) gives {pct(res.pAccessMechanical)}.</p>
              <Figure title="Probability of having reached each target, by year"><Legend items={[{ label: 'A', color: 'var(--c2)' }, { label: 'B', color: 'var(--c1)' }, { label: 'A and B', color: 'var(--c3)' }]} />
                <CumMulti res={res} />
              </Figure>
              <div className="grid2" style={{ marginTop: 14, gap: 16 }}>
                <Figure title="Access in 2076 across paths" sub="% of paths"><Histogram res={res} /></Figure>
                <Figure title="Access fan" sub="10th–90th and 25th–75th percentiles"><Fan res={res} k="accessQ" unit="%" digits={1} refY={99} domain={[50, 100]} /></Figure>
              </div>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}

function CumMulti({ res }: { res: SimResult }) {
  const data = res.years.map((y, t) => ({ year: y, A: res.cumAccess[t] * 100, B: res.cumReliable[t] * 100, 'A and B': res.cumBoth[t] * 100 }));
  return (
    <ResponsiveContainer width="100%" height={230}>
      <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} /><XAxis dataKey="year" type="number" domain={[2025, 2076]} ticks={[2025, 2040, 2060, 2076]} /><YAxis domain={[0, 100]} unit="%" />
        <Tooltip content={<Tip f={(v: number) => fmt(v, 1)} unit="%" />} />
        <Line dataKey="A" stroke="var(--c2)" strokeWidth={2} dot={false} isAnimationActive={false} />
        <Line dataKey="B" stroke="var(--c1)" strokeWidth={2} dot={false} isAnimationActive={false} />
        <Line dataKey="A and B" stroke="var(--c3)" strokeWidth={2} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
