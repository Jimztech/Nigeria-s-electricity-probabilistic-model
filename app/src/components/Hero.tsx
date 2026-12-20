import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, ReferenceLine, Tooltip } from 'recharts';
import { results, series, calib } from '../lib/data';
import { pct, fmt, Legend } from './ui';

const SC_COLOR = ['var(--c2)', 'var(--c1)', 'var(--c3)'];

export default function Hero() {
  const sims = results.sims as any[];
  const base = sims[1].result;
  const hist = series('NGA', 'EG.ELC.ACCS.ZS');
  const data: any[] = hist.map((h) => ({ year: h.year, hist: h.v }));
  base.years.forEach((y: number, t: number) => {
    data.push({ year: y, band: [base.accessQ[t][0], base.accessQ[t][4]], pess: sims[0].result.accessQ[t][2], base: base.accessQ[t][2], opt: sims[2].result.accessQ[t][2] });
  });
  const last = hist[hist.length - 1];
  return (
    <header style={{ background: 'var(--band)', color: 'var(--bandink)', padding: '48px 0 40px' }}>
      <div className="wrap">
        <p className="small" style={{ color: '#a9ada8', margin: '0 0 14px' }}>A probabilistic forecast to 2076 · Nigeria with seven African comparators · Data to 2024</p>
        <h1 style={{ maxWidth: '22ch' }}>Nigeria will probably not have universal, reliable electricity by 2076 unless its pace changes</h1>
        <p className="lede" style={{ color: '#c9ccc7', marginTop: 16 }}>
          Under baseline assumptions the fitted model gives Nigeria a <b style={{ color: '#fff' }}>{pct(base.pAccess, 0)}</b> chance of reaching 99% electricity access by 2076,
          and <b style={{ color: '#fff' }}>{pct(base.pBoth, 0)}</b> of also reaching 22 hours of daily supply. At its own historical pace the access figure falls to {pct(sims[0].result.pAccess, 0)}.
          These numbers depend on stated assumptions; they are not certainties.
        </p>
        <div className="grid3" style={{ margin: '28px 0 24px', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,170px),1fr))' }}>
          {[
            [`${fmt(last.v)}%`, `of Nigerians had electricity access in ${last.year}`],
            [pct(base.pAccess, 0), 'chance of ≥99% access by 2076 (baseline)'],
            [pct(base.pReliable, 0), 'chance of ≥22 h/day supply (assumption-driven)'],
            [pct(base.pBoth, 0), 'chance of both (baseline)'],
          ].map(([v, l]) => (
            <div key={l}><div className="num" style={{ fontFamily: 'var(--serif)', fontSize: 44, lineHeight: 1, color: '#fff' }}>{v}</div><div className="small" style={{ color: '#b7bbb5', marginTop: 6 }}>{l}</div></div>
          ))}
        </div>
        <div style={{ background: '#1f2124', padding: '16px 12px 6px', borderRadius: 3 }}>
          <p className="fig-title" style={{ color: '#fff', marginLeft: 8 }}>Electricity access, observed 2000–2024 and simulated median to 2076</p>
          <Legend items={[{ label: 'Observed (World Bank)', color: '#f1efe9' }, { label: 'Pessimistic', color: SC_COLOR[0] }, { label: 'Baseline (band: 10th–90th percentile)', color: SC_COLOR[1] }, { label: 'Optimistic', color: SC_COLOR[2] }]} />
          <ResponsiveContainer width="100%" height={340}>
            <ComposedChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -8 }}>
              <CartesianGrid vertical={false} stroke="#2e3135" />
              <XAxis dataKey="year" type="number" domain={[2000, 2076]} ticks={[2000, 2024, 2040, 2060, 2076]} tick={{ fill: '#a3a6ab' }} stroke="#3a3d42" />
              <YAxis domain={[40, 100]} ticks={[40, 60, 80, 99]} tick={{ fill: '#a3a6ab' }} stroke="#3a3d42" unit="%" />
              <ReferenceLine y={99} stroke="#f1efe9" strokeDasharray="4 4" label={{ value: '99% target', position: 'insideTopLeft', fill: '#f1efe9', fontSize: 12 }} />
              <ReferenceLine x={2024} stroke="#5d6066" />
              <Tooltip content={({ active, payload, label }: any) => active && payload?.length ? (
                <div className="tt"><b>{label}</b>{payload.filter((p: any) => p.dataKey !== 'band').map((p: any) => <div className="row" key={p.dataKey}><span>{p.name}</span><span className="num">{fmt(p.value)}%</span></div>)}</div>) : null} />
              <Area dataKey="band" name="Baseline 10–90%" stroke="none" fill="var(--c1)" fillOpacity={0.22} isAnimationActive={false} />
              <Line dataKey="hist" name="Observed" stroke="#f1efe9" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="pess" name="Pessimistic median" stroke={SC_COLOR[0]} strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="base" name="Baseline median" stroke={SC_COLOR[1]} strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="opt" name="Optimistic median" stroke={SC_COLOR[2]} strokeWidth={2} dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="small" style={{ color: '#a9ada8', marginTop: 10 }}>
          Simulated lines are medians of 10,000 paths per scenario (seed {results.seed}). Nigeria has closed its access gap at {fmt(calib.kappa_nga * 100)}% a year since 2000; the baseline assumes the peer median of {fmt(calib.kappa_peer_quantiles['0.5'] * 100)}%.
        </p>
      </div>
    </header>
  );
}
