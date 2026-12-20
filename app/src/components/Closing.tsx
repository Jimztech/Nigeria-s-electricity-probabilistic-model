import { results, trainingSummary } from '../lib/data';
import { pct } from './ui';
import { SC_COLOR } from './Scenarios';

export function Priors() {
  const s = results.sims as any[];
  const rows = [['A: ≥99% access', 0.3, 'pAccess'], ['B: ≥22 h/day', 0.4, 'pReliable'], ['A and B', 0.3, 'pBoth']] as const;
  return (
    <section id="priors">
      <div className="wrap">
        <h2>The access prior falls inside the model's range; the reliability prior sits well above it</h2>
        <p className="lede">Before any project data were downloaded, the project owner recorded subjective probabilities (20 December 2026, high stated confidence). This was not a fully blind forecast: some preliminary access figures had already been seen.</p>
        <div className="scroll" style={{ marginTop: 16 }}><table>
          <thead><tr><th>Outcome by 2076</th><th className="r">Prior</th>{s.map((x: any, i: number) => <th key={i} className="r"><span className="sw" style={{ background: SC_COLOR[i] }} />{x.scenario.name}</th>)}</tr></thead>
          <tbody>{rows.map(([l, p, k]) => <tr key={l}><td>{l}</td><td className="r num"><b>{pct(p, 0)}</b></td>{s.map((x: any, i: number) => <td key={i} className="r num">{pct(x.result[k], 1)}</td>)}</tr>)}</tbody>
        </table></div>
        <div className="grid2" style={{ marginTop: 16 }}>
          <p>The prior for access (30%) sits between the pessimistic and baseline model results. The stated reasons were governance, corruption, grid failures, political continuity and spending priorities. The model does not test any of these directly: they act through the gap-closing rate, which is the assumption the results depend on most.</p>
          <p>The prior for reliability (40%) is well above the model's baseline. The prior also implies that reaching 99% access guarantees 22-hour supply (P(A and B) = P(A)). In the simulations the two are only partly linked (ρ = 0.5). Because no measured household-hours data exist, neither number for B rests on evidence. The difference is between two sets of assumptions.</p>
        </div>
      </div>
    </section>
  );
}

export function Limitations() {
  return (
    <section id="limitations">
      <div className="wrap">
        <h2>What these results can and cannot establish</h2>
        <div className="grid2" style={{ marginTop: 12 }}>
          <div>
            <h3 style={{ marginTop: 0 }}>Conclusions, with their weight</h3>
            <ul style={{ paddingLeft: 18 }}>
              <li><b>Established by the data:</b> Nigeria's access rose from 43% to 62.5% over 2000–2024. It closed its access gap at 1.7% a year, the slowest of the eight countries and in the bottom quarter of its 27 peers. Rural access (23.5%) is about a quarter of urban (85.5%).</li>
              <li><b>Supported by the model:</b> a country's chance of arriving at 99% next year depends overwhelmingly on how close it already is. GDP, grid demand and population growth add no out-of-sample predictive value once access is known.</li>
              <li><b>Conditional on assumptions:</b> if Nigeria keeps its historical pace, ≥99% access by 2076 is unlikely (about 5–12% across the two models). At the peer-median pace it is close to a coin flip (44–58%). At an upper-quartile pace it is near-certain (about 99%).</li>
              <li><b>Not established:</b> any probability for 22-hour household supply. These figures come entirely from stated assumptions.</li>
            </ul>
          </div>
          <div>
            <h3 style={{ marginTop: 0 }}>Limitations</h3>
            <ul className="small" style={{ paddingLeft: 18 }}>
              <li><b>Data:</b> access estimates are survey-modelled and noisy. Ember demand excludes self-generation. Nigeria's loss series looks like placeholder values. Installed capacity, residential consumption and investment could not be sourced comparably. Household reliability exists only as ordinal survey answers (Afrobarometer) and a Nigeria-only regulatory band (NERC Band A, 20 h).</li>
              <li><b>Sample:</b> {trainingSummary.events} arrivals in {trainingSummary.rows_used.toLocaleString()} rows; {trainingSummary.rows_dropped_missing_feature} rows dropped for missing features, which is not random (small states).</li>
              <li><b>Dependence:</b> repeated country-years and shared regional shocks mean standard errors are likely too narrow.</li>
              <li><b>Extrapolation:</b> 2005–2022 relationships are applied for 52 years. Technology, policy, conflict or climate shocks could change them.</li>
              <li><b>Simulation design:</b> distribution shapes (normal, log-normal, uniform) are conveniences, not estimates. Scenario labels carry no probability.</li>
              <li><b>Causality:</b> nothing here shows what would <i>cause</i> faster electrification. Comparisons between countries describe; they do not explain.</li>
            </ul>
          </div>
        </div>
        <h3>Who did what</h3>
        <p className="small">External data: World Bank WDI (access, losses, consumption, GDP, population, urbanisation, Enterprise Survey outage indicators) and Ember via Our World in Data (generation, demand, mix, population, Maddison GDP). Calculated in this project (TypeScript, tested): standardisation, logistic regression with gradient ascent and L2 penalty, information-matrix standard errors, grouped cross-validation, temporal holdout, AUC, Brier score, calibration, correlation and VIF, and the seeded Monte Carlo simulation. Data preparation (label construction, joins, gap-closing rates) was done in Python and is documented in the project scripts. AI assistance (Claude) helped with data retrieval, code and drafting; the project owner made the research decisions.</p>
      </div>
    </section>
  );
}

export function References() {
  const refs: [string, string, string][] = [
    ['Access to electricity (% of population), rural, urban', 'EG.ELC.ACCS.ZS · EG.ELC.ACCS.RU.ZS · EG.ELC.ACCS.UR.ZS', 'https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS'],
    ['Electric power transmission and distribution losses (% of output)', 'EG.ELC.LOSS.ZS', 'https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS'],
    ['Electric power consumption (kWh per capita)', 'EG.USE.ELEC.KH.PC', 'https://data.worldbank.org/indicator/EG.USE.ELEC.KH.PC'],
    ['GDP per capita, PPP (constant 2021 international $); GDP growth', 'NY.GDP.PCAP.PP.KD · NY.GDP.MKTP.KD.ZG', 'https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD'],
    ['Population growth; urban population (% of total)', 'SP.POP.GROW · SP.URB.TOTL.IN.ZS', 'https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS'],
    ['Firms experiencing electrical outages; value lost to outages (Enterprise Surveys)', 'IC.ELC.OUTG.ZS · IC.FRM.OUTG.ZS', 'https://www.enterprisesurveys.org'],
    ['World Bank API (all WDI series retrieved 20 Dec 2026, WDI release of 16 Dec 2026)', 'api.worldbank.org/v2, format=jsonstat', 'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392'],
    ['Our World in Data energy dataset (Ember Yearly Electricity Data 2026; Maddison Project 2023)', 'owid-energy-data.csv', 'https://github.com/owid/energy-data'],
    ['Tracking SDG7: The Energy Progress Report', 'SDG 7.1.1', 'https://trackingsdg7.esmap.org'],
    ['Afrobarometer Dispatch No. 814: Nigerians lack reliable electricity (2024)', 'Round 9, Q92B', 'https://www.afrobarometer.org/publication/ad814-nigerians-lack-reliable-electricity-leaving-most-discontent-with-governments-efforts/'],
    ['Afrobarometer Round 9 Nigeria microdata, Q92b (electricity available from mains)', 'NGA_2022_AFB-R9_v01_M', 'https://microdata.worldbank.org/catalog/6746'],
    ['Nigerian Electricity Regulatory Commission: Band A service orders (≥20 h/day)', 'MYTO orders, 2024–2026', 'https://nerc.gov.ng'],
  ];
  return (
    <section id="references">
      <div className="wrap">
        <h2>References and data sources</h2>
        <div className="scroll"><table>
          <thead><tr><th>Source</th><th>Code / identifier</th><th>Link</th></tr></thead>
          <tbody>{refs.map(([a, b, c]) => <tr key={a}><td>{a}</td><td className="small num">{b}</td><td className="small" style={{ overflowWrap: 'anywhere' }}><a href={c}>{c.replace('https://', '')}</a></td></tr>)}</tbody>
        </table></div>
        <p className="small muted" style={{ marginTop: 14 }}>All data are bundled with this page; it makes no network requests. Model run generated {new Date(results.generated).toUTCString()}, simulation seed {results.seed}.</p>
      </div>
    </section>
  );
}
