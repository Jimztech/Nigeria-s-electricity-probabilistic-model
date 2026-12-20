import { useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { results, training, trainingSummary } from '../lib/data';
import { FEATURES, FEATURE_LABELS, rowsFrom } from '../lib/model';
import { train, fitStandardiser, standardise, sigmoid } from '../lib/logistic';
import { Figure, Legend, Tip, fmt } from './ui';

const COEF_COLORS = ['var(--nga)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--warn)'];
const SHORT = ['Access level', 'Momentum', 'GDP per person', 'Demand per person', 'Population growth'];

function Sigmoid() {
  const d = Array.from({ length: 81 }, (_, i) => { const z = -8 + i * 0.2; return { z: +z.toFixed(1), p: sigmoid(z) }; });
  return (
    <ResponsiveContainer width="100%" height={170}>
      <LineChart data={d} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid vertical={false} /><XAxis dataKey="z" type="number" domain={[-8, 8]} ticks={[-8, -4, 0, 4, 8]} /><YAxis domain={[0, 1]} ticks={[0, 0.5, 1]} />
        <Tooltip content={<Tip f={(v: number) => v.toFixed(3)} />} />
        <Line dataKey="p" name="p = σ(z)" stroke="var(--nga)" strokeWidth={2} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export default function ModelSection() {
  const r = results;
  const rows = useMemo(() => rowsFrom(training), []);
  const [lr, setLr] = useState(0.5), [iters, setIters] = useState(20000), [l2, setL2] = useState(r.chosenL2);
  const [run, setRun] = useState<any>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const hist = (run?.history ?? r.history) as { iter: number; logLik: number; beta: number[] }[];
  const histData = hist.map((h) => ({ iter: h.iter, ll: h.logLik, ...Object.fromEntries(h.beta.slice(1).map((b, j) => [SHORT[j], b])) }));

  const retrain = () => {
    setBusy(true); setErr('');
    setTimeout(() => {
      try {
        const std = fitStandardiser(rows.map((x) => x.x));
        const t = train(standardise(rows.map((x) => x.x), std), rows.map((x) => x.y), { learningRate: lr, maxIterations: iters, l2, tolerance: 1e-10, recordEvery: Math.max(1, Math.floor(iters / 400)) });
        setRun(t);
      } catch (e: any) { setErr(e.message); setRun(null); }
      setBusy(false);
    }, 20);
  };

  const cvBest = r.cv.find((c: any) => c.l2 === r.chosenL2);
  const nga = r.ngaHazard.at(-1);
  return (
    <section id="model">
      <div className="wrap">
        <h2>The model: what predicts a country's arrival at 99% access?</h2>
        <p className="lede">A logistic regression, written and trained from first principles in TypeScript, learns from 95 countries how likely a country is to reach 99% access next year, given where it stands now. Current access level explains almost all of it. GDP, electricity demand and population growth add no measurable out-of-sample skill.</p>

        <div className="grid2" style={{ marginTop: 20 }}>
          <div>
            <h3 style={{ marginTop: 0 }}>How the prediction task is built</h3>
            <p>Each training row is one country in one year, <b>t</b>, while it is still below 99%. The label is 1 if the country first reaches ≥99% in year t+1 <i>and</i> stays there in t+2; otherwise 0. Requiring the second year stops a one-off survey blip from counting as arrival. Every feature uses only information available in year t, so nothing from the future leaks in.</p>
            <ul className="small" style={{ paddingLeft: 18 }}>
              <li>{trainingSummary.rows_used.toLocaleString()} rows from {trainingSummary.countries_used} countries, 2005–2022; {trainingSummary.events} arrivals at 99% (examples: Morocco, India, Indonesia, Viet Nam, Bangladesh).</li>
              <li>{trainingSummary.left_censored_countries} countries were dropped because they were already at 99% by 2005, so there is nothing to predict.</li>
              <li>{trainingSummary.rows_dropped_missing_feature} rows were dropped for a missing feature, mainly small states without historical GDP. Nothing was filled in.</li>
              <li>Rows end in 2022 because confirming a label needs years t+1 and t+2 (data run to 2024). Later years cannot be labelled yet.</li>
            </ul>
            <p>The model is then <b>p = σ(z) = 1 / (1 + e<sup>−z</sup>)</b>, with <b>z = β₀ + β₁x₁ + … + β₅x₅</b>. Features are standardised using training-row means and SDs. The coefficients maximise the log-likelihood <b>L(β) = Σ[yᵢ log pᵢ + (1−yᵢ) log(1−pᵢ)]</b> minus an L2 penalty, found by gradient ascent: <b>β ← β + α·[Xᵀ(y − p) − nλβ]/n</b>. The code computes log(1 + e<sup>z</sup>) in a form that cannot overflow, so log(0) never occurs.</p>
          </div>
          <Figure title="The sigmoid turns any score z into a probability" sub="p = 1 / (1 + e^−z)">
            <Sigmoid />
            <div className="key" style={{ marginTop: 18 }}>
              <b>Nigeria today:</b> on its {nga.year} features (access {fmt(nga.access)}%), the fitted model gives a <b>{(nga.p * 100).toFixed(3)}%</b> chance of arriving at 99% the following year. Countries 37 points short of the target almost never arrive within a year. The forecast therefore depends on how fast the gap shrinks, which is what the scenarios vary.
            </div>
          </Figure>
        </div>

        <h3>Fitted coefficients</h3>
        <p className="muted small" style={{ marginTop: 0 }}>Coefficients are per one standard deviation (SD) of each feature. The odds ratio says how much a 1-SD increase multiplies the odds of arriving next year, holding the other features fixed. 95% intervals come from the inverse of the penalised information matrix. These are associations, not causal effects.</p>
        <div className="scroll"><table>
          <thead><tr><th>Feature</th><th className="r">1 SD =</th><th className="r">β</th><th className="r">SE</th><th className="r">Odds ratio (95% CI)</th><th>Reading</th></tr></thead>
          <tbody>
            <tr><td>Intercept</td><td className="r">–</td><td className="r num">{fmt(r.beta[0], 2)}</td><td className="r num">{fmt(r.se[0], 2)}</td><td className="r num">–</td><td className="small">Log-odds of arriving for a country at the average of every feature: about {(sigmoid(r.beta[0]) * 100).toFixed(2)}% a year.</td></tr>
            {FEATURES.map((f, j) => {
              const b = r.beta[j + 1], s = r.se[j + 1], lo = Math.exp(b - 1.96 * s), hi = Math.exp(b + 1.96 * s);
              const reading = [
                'Dominant: countries closer to 99% are far more likely to arrive next year.',
                'Faster recent gains point the same way, but the interval includes no effect.',
                'Interval includes no effect: no separate signal once access is known.',
                'Interval includes no effect: no separate signal once access is known.',
                'Close to zero: no detectable association.',
              ][j];
              return <tr key={f}><td>{FEATURE_LABELS[f]}</td><td className="r num">{fmt(r.std.sd[j], 2)}</td><td className="r num">{fmt(b, 2)}</td><td className="r num">{fmt(s, 2)}</td><td className="r num">{fmt(Math.exp(b), 2)} ({fmt(lo, 2)}–{fmt(hi, 2)})</td><td className="small">{reading}</td></tr>;
            })}
          </tbody>
        </table></div>

        <h3>Training: watch gradient ascent converge</h3>
        <p className="muted small" style={{ marginTop: 0 }}>The saved run took {r.iterations.toLocaleString()} iterations at α = {r.options.learningRate}, λ = {r.chosenL2}, and {r.converged ? 'converged' : 'did not converge'} (the change in penalised log-likelihood per row fell below 10⁻¹⁰). Change the settings and re-run it here, in your browser. A learning rate that is too high makes training diverge.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'end', marginBottom: 12 }}>
          <label className="small">Learning rate α<br /><input id="tr-lr" type="number" step="0.05" min="0.01" max="20" value={lr} onChange={(e) => setLr(+e.target.value)} style={{ width: 110 }} /></label>
          <label className="small">Max iterations<br /><input id="tr-it" type="number" step="500" min="10" max="50000" value={iters} onChange={(e) => setIters(Math.min(50000, Math.max(10, +e.target.value)))} style={{ width: 120 }} /></label>
          <label className="small">L2 penalty λ<br /><select id="tr-l2" value={l2} onChange={(e) => setL2(+e.target.value)}>{r.cv.map((c: any) => <option key={c.l2} value={c.l2}>{c.l2}</option>)}</select></label>
          <button onClick={retrain} disabled={busy}>{busy ? 'Training…' : 'Re-run training'}</button>
          {run && <button className="ghost" onClick={() => setRun(null)}>Show saved run</button>}
        </div>
        {err && <div className="note">{err}</div>}
        {run && <p className="small">This run: {run.iterations.toLocaleString()} iterations, {run.converged ? 'converged' : 'stopped before converging'}, final log-likelihood {fmt(run.finalLogLik, 2)} (saved run: {fmt(r.finalLogLik, 2)}).</p>}
        <div className="grid2">
          <Figure title="Log-likelihood by iteration" sub="Higher is better; it should rise and flatten">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={histData} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} /><XAxis dataKey="iter" type="number" scale="log" domain={[1, 'dataMax']} ticks={[1, 10, 100, 1000, 10000]} allowDataOverflow /><YAxis domain={['auto', 'auto']} width={56} />
                <Tooltip content={<Tip f={(v: number) => fmt(v, 2)} />} labelFormatter={(l: any) => `Iteration ${l}`} />
                <Line dataKey="ll" name="Log-likelihood" stroke="var(--nga)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </Figure>
          <Figure title="Coefficient paths" sub="β for each standardised feature as training proceeds (log iteration scale)">
            <Legend items={SHORT.map((s, j) => ({ label: s, color: COEF_COLORS[j] }))} />
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={histData} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} /><XAxis dataKey="iter" type="number" scale="log" domain={[1, 'dataMax']} ticks={[1, 10, 100, 1000, 10000]} allowDataOverflow /><YAxis />
                <ReferenceLine y={0} stroke="var(--rule)" />
                <Tooltip content={<Tip f={(v: number) => fmt(v, 3)} />} />
                {SHORT.map((s, j) => <Line key={s} dataKey={s} stroke={COEF_COLORS[j]} strokeWidth={2} dot={false} isAnimationActive={false} />)}
              </LineChart>
            </ResponsiveContainer>
          </Figure>
        </div>

        <h3>Validation: scored only on data the model has not seen</h3>
        <p className="muted small" style={{ marginTop: 0 }}>Two checks that respect the data's structure. <b>Country-grouped 5-fold cross-validation</b> keeps all of a country's years in one fold, so each country is scored by a model that never saw it. The <b>time-based holdout</b> trains on 2005–2014 and scores 2015–2022. "Base rate" always predicts the training arrival rate. Lower log loss and Brier score are better; an AUC of 0.5 is chance.</p>
        <div className="scroll"><table>
          <thead><tr><th>Model and check</th><th className="r">Rows</th><th className="r">Arrivals</th><th className="r">Log loss</th><th className="r">Base-rate log loss</th><th className="r">Brier</th><th className="r">AUC</th></tr></thead>
          <tbody>
            {[
              ['Full model, grouped CV', cvBest], ['Full model, 2015–22 holdout', r.temporal.scores],
              ['Access-only, grouped CV', r.accessOnly], ['Access-only, 2015–22 holdout', r.accessOnlyTemporal],
            ].map(([n, s]: any) => (
              <tr key={n}><td>{n}</td><td className="r num">{s.n}</td><td className="r num">{s.events}</td><td className="r num">{fmt(s.logLoss, 4)}</td><td className="r num">{fmt(s.baseLogLoss, 4)}</td><td className="r num">{fmt(s.brier, 4)}</td><td className="r num">{fmt(s.auc, 3)}</td></tr>
            ))}
          </tbody>
        </table></div>
        <div className="key">Both models beat the base rate by a wide margin (log loss roughly halved). But the <b>access-only model scores as well or better</b> on both checks, so the economic features do not earn their place on predictive grounds. They stay in the headline model because the brief asks for them and they let scenarios vary growth, but Section 5 also reports every scenario under the access-only model.</div>

        <div className="grid2" style={{ marginTop: 18 }}>
          <Figure title="Choosing the L2 penalty" sub="Grouped-CV log loss for each λ; the lowest is used" caption={`Chosen λ = ${r.chosenL2}.`}>
            <div style={{ display: 'grid', gap: 6 }}>
              {r.cv.map((c: any) => {
                const lo = Math.min(...r.cv.map((x: any) => x.logLoss)), hi = Math.max(...r.cv.map((x: any) => x.logLoss));
                return (<div key={c.l2} style={{ display: 'grid', gridTemplateColumns: '4.5em minmax(0,1fr) 4.5em', gap: 10, alignItems: 'center', fontSize: 14 }}>
                  <span className="num">λ {c.l2}</span>
                  <span style={{ height: 12, background: 'var(--grid)' }}><span style={{ display: 'block', height: '100%', width: `${30 + 70 * (c.logLoss - lo) / (hi - lo)}%`, background: c.l2 === r.chosenL2 ? 'var(--nga)' : 'var(--muted)', borderRadius: '0 3px 3px 0' }} /></span>
                  <span className="num">{fmt(c.logLoss, 4)}</span></div>);
              })}
            </div>
          </Figure>
          <Figure title="Calibration of out-of-fold predictions" sub="Do predicted probabilities match how often arrivals actually happened?" caption="Bins with few rows are noisy. Arrivals are rare (2.6% of rows), so most rows sit in the lowest bin.">
            <table>
              <thead><tr><th>Predicted bin</th><th className="r">Rows</th><th className="r">Mean predicted</th><th className="r">Observed rate</th></tr></thead>
              <tbody>{r.calibration.map((b: any) => <tr key={b.bin}><td>{b.bin}</td><td className="r num">{b.n}</td><td className="r num">{b.n ? (b.predicted * 100).toFixed(1) + '%' : '–'}</td><td className="r num">{b.n ? (b.observed * 100).toFixed(1) + '%' : '–'}</td></tr>)}</tbody>
            </table>
          </Figure>
        </div>

        <h3>Independence assumptions and multicollinearity</h3>
        <div className="grid2">
          <div>
            <p>Logistic regression does <b>not</b> require the predictors to be independent of each other. It does assume that rows are independent given the features, and that assumption is strained here:</p>
            <ul className="small" style={{ paddingLeft: 18 }}>
              <li>The same country appears in many consecutive years, so rows are serially dependent. The standard errors above are therefore probably too narrow. Grouped validation guards against this when scoring, not when estimating.</li>
              <li>Countries share regional shocks (commodity prices, donor programmes, pandemics), which correlates rows across countries in the same year.</li>
              <li>GDP and electricity demand move together (r shown right). That inflates the variance of their separate coefficients without biasing predictions.</li>
            </ul>
            <p className="small">VIF above 5 is a common warning level; none of the features reaches it. A Naive Bayes comparison, which would require features to be independent <i>given the outcome</i>, was not built: these features are clearly correlated, so that assumption would fail.</p>
          </div>
          <Figure title="Correlation between features, and VIF" sub="Pearson r across all training rows">
            <div className="scroll"><table>
              <thead><tr><th></th>{SHORT.map((s) => <th key={s} className="r" style={{ fontSize: 12 }}>{s}</th>)}<th className="r">VIF</th></tr></thead>
              <tbody>{r.diagnostics.correlation.map((row: number[], i: number) => (
                <tr key={i}><td style={{ fontSize: 13 }}>{SHORT[i]}</td>{row.map((v, j) => <td key={j} className="r num" style={{ background: i === j ? 'transparent' : `color-mix(in srgb, ${v > 0 ? 'var(--c1)' : 'var(--c2)'} ${Math.round(Math.abs(v) * 55)}%, transparent)` }}>{i === j ? '–' : v.toFixed(2)}</td>)}<td className="r num" style={{ fontWeight: 600 }}>{r.diagnostics.vif[i].toFixed(2)}</td></tr>
              ))}</tbody>
            </table></div>
          </Figure>
        </div>
      </div>
    </section>
  );
}
