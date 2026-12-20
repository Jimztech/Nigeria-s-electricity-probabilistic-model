import { useState } from 'react';
import { ResponsiveContainer, LineChart, Line, ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, ReferenceLine } from 'recharts';
import { results } from '../lib/data';
import { ANCHORS } from '../lib/scenarios';
import { SimResult } from '../lib/simulate';
import { Figure, Legend, Tip, pct, fmt } from './ui';

export const SC_COLOR = ['var(--c2)', 'var(--c1)', 'var(--c3)'];

export function CumChart({ res, names, outcome, height = 280 }: { res: SimResult[]; names: string[]; outcome: 'cumAccess' | 'cumReliable' | 'cumBoth'; height?: number }) {
  const data = res[0].years.map((y, t) => ({ year: y, ...Object.fromEntries(res.map((r, i) => [names[i], r[outcome][t] * 100])) }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} /><XAxis dataKey="year" type="number" domain={[2025, 2076]} ticks={[2025, 2040, 2050, 2060, 2076]} /><YAxis domain={[0, 100]} unit="%" />
        <Tooltip content={<Tip f={(v: number) => fmt(v, 1)} unit="%" />} />
        {names.map((n, i) => <Line key={n} dataKey={n} stroke={SC_COLOR[i % 3]} strokeWidth={2} dot={false} isAnimationActive={false} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Fan({ res, k, unit, digits = 0, refY, domain }: { res: SimResult; k: 'accessQ' | 'demandPcQ' | 'demandTwhQ' | 'hoursQ'; unit: string; digits?: number; refY?: number; domain?: any }) {
  const data = res.years.map((y, t) => ({ year: y, band: [res[k][t][0], res[k][t][4]], iqr: [res[k][t][1], res[k][t][3]], med: res[k][t][2] }));
  return (
    <ResponsiveContainer width="100%" height={210}>
      <ComposedChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -6 }}>
        <CartesianGrid vertical={false} /><XAxis dataKey="year" type="number" domain={[2025, 2076]} ticks={[2025, 2050, 2076]} /><YAxis domain={domain ?? ['auto', 'auto']} width={50} />
        {refY != null && <ReferenceLine y={refY} stroke="var(--ink)" strokeDasharray="4 4" />}
        <Tooltip content={({ active, payload, label }: any) => active && payload?.length ? <div className="tt"><b>{label}</b>
          <div className="row"><span>Median</span><span className="num">{fmt(payload[0].payload.med, digits)}{unit}</span></div>
          <div className="row"><span>25th–75th</span><span className="num">{fmt(payload[0].payload.iqr[0], digits)}–{fmt(payload[0].payload.iqr[1], digits)}</span></div>
          <div className="row"><span>10th–90th</span><span className="num">{fmt(payload[0].payload.band[0], digits)}–{fmt(payload[0].payload.band[1], digits)}</span></div></div> : null} />
        <Area dataKey="band" stroke="none" fill="var(--c1)" fillOpacity={0.16} isAnimationActive={false} />
        <Area dataKey="iqr" stroke="none" fill="var(--c1)" fillOpacity={0.3} isAnimationActive={false} />
        <Line dataKey="med" stroke="var(--c1)" strokeWidth={2} dot={false} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function Histogram({ res }: { res: SimResult }) {
  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={res.access2076Hist.map((b) => ({ ...b, share: (b.count / res.n) * 100 }))} margin={{ top: 6, right: 8, bottom: 0, left: -12 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} /><XAxis dataKey="bin" interval={1} tick={{ fontSize: 11 }} tickFormatter={(b: string) => b.split('–')[0]} /><YAxis unit="%" />
        <Tooltip content={<Tip f={(v: number) => fmt(v, 1)} unit="% of paths" />} cursor={{ fill: 'var(--grid)' }} />
        <Bar dataKey="share" name="Paths" fill="var(--c1)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function Scenarios() {
  const sims = results.sims as { scenario: any; result: SimResult }[];
  const names = sims.map((s) => s.scenario.name);
  const res = sims.map((s) => s.result);
  const [sel, setSel] = useState(1);
  const [outcome, setOutcome] = useState<'cumAccess' | 'cumReliable' | 'cumBoth'>('cumAccess');
  const cur = res[sel];
  const ao = results.accessOnlySims as any[];
  return (
    <section id="scenarios">
      <div className="wrap">
        <h2>Whether Nigeria gets there depends mostly on how fast it closes the gap</h2>
        <p className="lede">Each scenario runs 10,000 simulated futures from Nigeria's 2024 position to 2076. At Nigeria's own historical pace, near-universal access is unlikely. At the pace of an upper-quartile peer, it becomes near-certain. The scenario labels are not probabilities: nothing here says how likely each scenario is.</p>

        <div className="scroll" style={{ marginTop: 18 }}><table>
          <thead><tr><th>Scenario</th><th className="r">A: ≥99% access</th><th className="r">B: ≥22 h/day</th><th className="r">A and B</th><th className="r">A, access-only model</th><th className="r">A, mechanical rule</th></tr></thead>
          <tbody>{sims.map((s, i) => (
            <tr key={s.scenario.name}><td><span className="sw" style={{ background: SC_COLOR[i] }} />{s.scenario.name}</td>
              <td className="r num"><b>{pct(s.result.pAccess)}</b> <span className="muted small">±{(s.result.se.access * 196).toFixed(1)}</span></td>
              <td className="r num">{pct(s.result.pReliable)} <span className="muted small">±{(s.result.se.reliable * 196).toFixed(1)}</span></td>
              <td className="r num">{pct(s.result.pBoth)} <span className="muted small">±{(s.result.se.both * 196).toFixed(1)}</span></td>
              <td className="r num">{pct(ao[i].pAccess)}</td>
              <td className="r num">{pct(s.result.pAccessMechanical)}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="small muted">"±" is the 95% Monte Carlo error (1.96 standard errors) from using 10,000 paths. It does not cover uncertainty in the assumptions. Model coefficients are redrawn from their estimated sampling distribution on every path; holding them fixed changes baseline A from {pct(sims[1].result.pAccess)} to {pct(results.sensitivityFixedBeta.pAccess)}.</p>
        <div className="note"><b>Why three different answers for outcome A?</b> The headline uses the fitted model. Each simulated year, Nigeria's state goes into the model, which gives the chance that countries in that state arrived at 99% the next year; a path also counts as arriving if its measured access stays at ≥99% two years running, the same definition used for the training labels. The <b>access-only model</b>, which validated slightly better, gives higher numbers. The <b>mechanical rule</b> only asks whether the smooth simulated path itself ends above 99% in 2076, ignoring the abrupt last-mile jumps seen in real data, so it is a lower bound. The spread between them is model uncertainty and should be read as part of the result.</div>

        <h3>Probability of having reached each target by a given year</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '0 0 8px' }} role="group" aria-label="Outcome">
          {[['cumAccess', 'A: ≥99% access'], ['cumReliable', 'B: ≥22 h/day'], ['cumBoth', 'A and B']].map(([k, l]) => <button key={k} className="ghost" aria-pressed={outcome === k} onClick={() => setOutcome(k as any)}>{l}</button>)}
        </div>
        <Legend items={names.map((n, i) => ({ label: n, color: SC_COLOR[i] }))} />
        <CumChart res={res} names={names} outcome={outcome} />

        <h3>Inside one scenario</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }} role="group" aria-label="Scenario">
          {names.map((n, i) => <button key={n} className="ghost" aria-pressed={sel === i} onClick={() => setSel(i)}>{n}</button>)}
        </div>
        <div className="grid3">
          <Figure title="Electricity access" sub="% of population; band 10th–90th, darker 25th–75th"><Fan res={cur} k="accessQ" unit="%" digits={1} refY={99} domain={[50, 100]} /></Figure>
          <Figure title="Grid demand per person" sub="kWh per year"><Fan res={cur} k="demandPcQ" unit=" kWh" /></Figure>
          <Figure title="Total grid demand" sub="TWh per year (demand per person × population)" caption="Population follows the scenario's growth assumption."><Fan res={cur} k="demandTwhQ" unit=" TWh" digits={0} /></Figure>
          <Figure title="Household supply (assumption-driven)" sub="Hours per day; target 22" caption="Not estimated from data; see note below."><Fan res={cur} k="hoursQ" unit=" h" digits={1} refY={22} domain={[0, 24]} /></Figure>
          <Figure title="Access in 2076 across all paths" sub="% of simulated paths in each access band"><Histogram res={cur} /></Figure>
          <Figure title="Milestone years" sub="Median year the simulated path first passes each level">
            <table><thead><tr><th>Milestone</th><th className="r">Median year</th><th className="r">Paths reaching by 2076</th></tr></thead>
              <tbody>{cur.milestones.map((m) => <tr key={m.label}><td>{m.label}</td><td className="r num">{m.medianYear ?? 'after 2076'}</td><td className="r num">{pct(m.share, 0)}</td></tr>)}
                <tr><td>99% access (model)</td><td className="r num">{(() => { const i = cur.cumAccess.findIndex((v) => v >= 0.5); return i >= 0 ? cur.years[i] : 'after 2076'; })()}</td><td className="r num">{pct(cur.pAccess, 0)}</td></tr>
              </tbody></table>
          </Figure>
        </div>

        <h3>Where each assumption comes from</h3>
        <div className="scroll"><table>
          <thead><tr><th>Assumption</th><th>Pessimistic</th><th>Baseline</th><th>Optimistic</th><th>Status</th></tr></thead>
          <tbody>{ANCHORS.map((a) => <tr key={a.param}><td>{a.param}</td><td className="small">{a.pess}</td><td className="small">{a.base}</td><td className="small">{a.opt}</td><td className="small">{a.kind}</td></tr>)}</tbody>
        </table></div>
        <p className="small muted">Every path also draws: a spread of κ across paths (log-SD 0.35), survey noise on measured access (SD 2.5 points), year-to-year GDP volatility (SD equal to Nigeria's historical 3.9 points), a decades-long growth deviation (SD 1 point), demand volatility (SD 6 points), and a reliability rate spread (log-SD 0.4). A shared factor links access progress, growth and reliability progress (ρ = 0.5), on the assumption that good institutions help all three. Normal and log-normal shapes were chosen for convenience and positivity. They are not estimated from data.</p>
        <div className="note"><b>Outcome B is a scenario model, not a fitted one.</b> No source measures average household hours of supply across countries and years. The simulation therefore assumes today's average lies somewhere in 8–16 h/day and lets the daily outage deficit shrink at an assumed rate. The probabilities for B, and for A and B together, are only as good as those assumptions. Change them in the simulator below.</div>
        <div className="note"><b>Structural change.</b> The coefficients summarise 2005–2022. Applying them for 50 years assumes the link between a country's state and its chance of arrival stays stable. Cheap solar, mini-grids or a sector collapse could break that link. Treat years beyond the 2040s as illustrative.</div>
      </div>
    </section>
  );
}
