import { useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Scatter, ComposedChart } from 'recharts';
import { wide, METRICS, latest, ISO } from '../lib/data';
import { COUNTRY, Figure, Legend, fmt } from './ui';

export default function Comparison() {
  const [metric, setMetric] = useState(METRICS[0].key);
  const [focus, setFocus] = useState('GHA');
  const m = METRICS.find((x) => x.key === metric)!;
  const data = wide(metric);
  const sparse = metric === 'IC.ELC.OUTG.ZS';
  const colorOf = (c: string) => (c === 'NGA' ? 'var(--nga)' : c === focus ? 'var(--c1)' : 'var(--other)');
  const ranked = ISO.map((c) => ({ c, l: latest(c, metric) })).filter((x) => x.l).sort((a, b) => b.l!.v - a.l!.v);
  const max = Math.max(...ranked.map((r) => r.l!.v));
  const gap = ISO.map((c) => ({ c, r: latest(c, 'EG.ELC.ACCS.RU.ZS')?.v ?? 0, u: latest(c, 'EG.ELC.ACCS.UR.ZS')?.v ?? 0 })).sort((a, b) => a.r - b.r);

  return (
    <section id="comparison">
      <div className="wrap">
        <h2>Nigeria has closed its access gap more slowly than every comparator</h2>
        <p className="lede">Since 2000 Nigeria has cut the share of people without access by 1.7% a year. Kenya managed 5.7% and Rwanda 4.2%: they started at 15% and 6% access and have both passed Nigeria. Morocco went from 70% to over 99% by 2017. Rwanda did it with less grid demand per person than Nigeria (86 vs 152 kWh in 2024), and South Africa's is 25 times Nigeria's. These comparisons describe differences; they do not prove what caused them.</p>
        <div className="grid3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,108px),1fr))', gap: '14px 16px', margin: '8px 0 20px' }}>
          {[['MAR', 18.4], ['EGY', 7.3], ['GHA', 7.2], ['KEN', 5.7], ['DZA', 4.7], ['RWA', 4.2], ['ZAF', 3.7], ['NGA', 1.7]].map(([c, k]) => (
            <div key={c as string}><div className="num" style={{ fontFamily: 'var(--serif)', fontSize: 30, color: c === 'NGA' ? 'var(--nga)' : 'var(--ink)' }}>{k}%</div><div className="small muted">{COUNTRY[c as string]}: gap closed per year</div></div>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: -8 }}>Gap-closing rate κ = ln(gap in 2000–02 ÷ gap in 2022–24) ÷ 22 years, where gap = 100 − access and each end is a 3-year average to damp survey noise. Algeria and Egypt started with gaps under 2.5 points, so their rates rest on tiny numbers.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'end', margin: '20px 0 8px' }}>
          <label className="small">Indicator<br /><select id="cmp-metric" value={metric} onChange={(e) => setMetric(e.target.value)}>{METRICS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
          <label className="small">Compare Nigeria with<br /><select id="cmp-focus" value={focus} onChange={(e) => setFocus(e.target.value)}>{ISO.filter((c) => c !== 'NGA').map((c) => <option key={c} value={c}>{COUNTRY[c]}</option>)}</select></label>
        </div>
        <div className="grid2">
          <Figure title={`${m.label}, 2000–2025`} sub={m.unit} caption={<>Source: {m.source}. Other comparators in grey; hover for values. {m.note}</>}>
            <Legend items={[{ label: 'Nigeria', color: 'var(--nga)' }, { label: COUNTRY[focus], color: 'var(--c1)' }, { label: 'Other comparators', color: 'var(--other)' }]} />
            <ResponsiveContainer width="100%" height={320}>
              {sparse ? (
                <ComposedChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -8 }}>
                  <CartesianGrid vertical={false} /><XAxis dataKey="year" type="number" domain={[2005, 2025]} /><YAxis domain={[0, 100]} />
                  <Tooltip content={({ active, payload, label }: any) => active && payload?.length ? <div className="tt"><b>{label}</b>{payload.filter((p: any) => p.value != null).map((p: any) => <div key={p.name} className="row"><span>{COUNTRY[p.name]}</span><span className="num">{fmt(p.value, 0)}%</span></div>)}</div> : null} />
                  {ISO.map((c) => <Scatter key={c} name={c} dataKey={c} fill={colorOf(c)} isAnimationActive={false} />)}
                </ComposedChart>
              ) : (
                <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -8 }}>
                  <CartesianGrid vertical={false} /><XAxis dataKey="year" type="number" domain={[2000, 2025]} ticks={[2000, 2005, 2010, 2015, 2020, 2025]} /><YAxis />
                  <Tooltip itemSorter={(i: any) => -i.value} content={({ active, payload, label }: any) => active && payload?.length ? <div className="tt"><b>{label}</b>{[...payload].filter((p: any) => p.value != null).sort((a: any, b: any) => b.value - a.value).map((p: any) => <div key={p.name} className="row"><span style={{ fontWeight: p.name === 'NGA' || p.name === focus ? 700 : 400 }}>{COUNTRY[p.name]}</span><span className="num">{fmt(p.value, m.digits)}</span></div>)}</div> : null} />
                  {ISO.filter((c) => c !== 'NGA' && c !== focus).map((c) => <Line key={c} dataKey={c} stroke="var(--other)" strokeWidth={1.25} dot={false} isAnimationActive={false} connectNulls={false} />)}
                  <Line dataKey={focus} stroke="var(--c1)" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line dataKey="NGA" stroke="var(--nga)" strokeWidth={3} dot={false} isAnimationActive={false} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </Figure>
          <Figure title="Latest available value" sub={m.unit} caption="Each country's most recent non-missing year, shown beside its value.">
            <div style={{ display: 'grid', gap: 7, marginTop: 8 }}>
              {ranked.map(({ c, l }) => (
                <div key={c} style={{ display: 'grid', gridTemplateColumns: '7.5em minmax(0,1fr) 6.5em', alignItems: 'center', gap: 10, fontSize: 14 }}>
                  <span style={{ fontWeight: c === 'NGA' ? 700 : 400 }}>{COUNTRY[c]}</span>
                  <span style={{ height: 14, background: 'var(--grid)', borderRadius: 2 }}><span style={{ display: 'block', height: '100%', width: `${(l!.v / max) * 100}%`, background: colorOf(c) === 'var(--other)' ? 'var(--muted)' : colorOf(c), borderRadius: '2px 4px 4px 2px' }} /></span>
                  <span className="num" style={{ textAlign: 'right' }}>{fmt(l!.v, m.digits)} <span className="muted small">{l!.year}</span></span>
                </div>
              ))}
            </div>
          </Figure>
        </div>
        <h3>Rural versus urban access, latest year</h3>
        <p className="muted small" style={{ marginTop: 0 }}>Each row runs from rural access (orange dot) to urban access (blue dot). The longer the line, the wider the gap.</p>
        <div style={{ display: 'grid', gap: 8, maxWidth: 760 }}>
          {gap.map(({ c, r, u }) => (
            <div key={c} style={{ display: 'grid', gridTemplateColumns: '7.5em minmax(0,1fr) 7.5em', alignItems: 'center', gap: 10, fontSize: 14 }}>
              <span style={{ fontWeight: c === 'NGA' ? 700 : 400 }}>{COUNTRY[c]}</span>
              <span style={{ position: 'relative', height: 16 }}>
                <span style={{ position: 'absolute', top: 7, height: 2, left: `${r}%`, width: `${u - r}%`, background: c === 'NGA' ? 'var(--nga)' : 'var(--other)' }} />
                <span title={`Rural ${fmt(r)}%`} style={{ position: 'absolute', top: 3, left: `calc(${r}% - 5px)`, width: 10, height: 10, borderRadius: 5, background: 'var(--c2)', boxShadow: '0 0 0 2px var(--bg)' }} />
                <span title={`Urban ${fmt(u)}%`} style={{ position: 'absolute', top: 3, left: `calc(${u}% - 5px)`, width: 10, height: 10, borderRadius: 5, background: 'var(--c1)', boxShadow: '0 0 0 2px var(--bg)' }} />
              </span>
              <span className="num small">{fmt(r, 0)}% → {fmt(u, 0)}%</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
