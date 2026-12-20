import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';
import { series, latest } from '../lib/data';
import { Figure, Legend, Tip, fmt } from './ui';

function merge(keys: { key: string; name: string }[]) {
  const map = new Map<number, any>();
  keys.forEach(({ key, name }) => series('NGA', key).forEach(({ year, v }) => map.set(year, { ...(map.get(year) || { year }), [name]: v })));
  return [...map.values()].sort((a, b) => a.year - b.year);
}

function Small({ title, sub, keyName, unit, digits = 0, caption, color = 'var(--nga)', bar = false }: any) {
  const d = series('NGA', keyName);
  return (
    <Figure title={title} sub={sub} caption={caption}>
      <ResponsiveContainer width="100%" height={190}>
        {bar ? (
          <BarChart data={d} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} /><XAxis dataKey="year" ticks={[2000, 2010, 2020]} /><YAxis />
            <Tooltip content={<Tip f={(v: number) => fmt(v, digits)} unit={unit} />} cursor={{ fill: 'var(--grid)' }} />
            <Bar dataKey="v" name={title} fill={color} radius={[3, 3, 0, 0]} isAnimationActive={false} />
          </BarChart>
        ) : (
          <LineChart data={d} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} /><XAxis dataKey="year" type="number" domain={[2000, 2025]} ticks={[2000, 2010, 2020]} /><YAxis />
            <Tooltip content={<Tip f={(v: number) => fmt(v, digits)} unit={unit} />} />
            <Line dataKey="v" name={title} stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        )}
      </ResponsiveContainer>
    </Figure>
  );
}

export default function Situation() {
  const acc = merge([{ key: 'EG.ELC.ACCS.UR.ZS', name: 'Urban' }, { key: 'EG.ELC.ACCS.ZS', name: 'National' }, { key: 'EG.ELC.ACCS.RU.ZS', name: 'Rural' }]);
  const a = latest('NGA', 'EG.ELC.ACCS.ZS')!, r = latest('NGA', 'EG.ELC.ACCS.RU.ZS')!, u = latest('NGA', 'EG.ELC.ACCS.UR.ZS')!;
  const pop = series('NGA', 'population').find((x) => x.year === a.year)!;
  const without = pop.v * (1 - a.v / 100);
  return (
    <section id="situation">
      <div className="wrap">
        <h2>Six in ten Nigerians have access, but rural access is a quarter of urban</h2>
        <p className="lede">
          Access rose from 43.2% in 2000 to {fmt(a.v)}% in {a.year}, about 0.8 percentage points a year. That still leaves roughly {fmt(without / 1e6, 0)} million people without a connection. In {r.year}, {fmt(r.v)}% of rural residents had access, against {fmt(u.v)}% in towns and cities.
        </p>
        <div className="grid2" style={{ marginTop: 24 }}>
          <Figure title="Access to electricity, Nigeria" sub="% of population, 2000–2024" caption="Source: World Bank WDI (EG.ELC.ACCS.ZS, .RU.ZS, .UR.ZS), from Tracking SDG7. Survey-modelled: year-to-year jumps are partly noise.">
            <Legend items={[{ label: 'Urban', color: 'var(--c1)' }, { label: 'National', color: 'var(--nga)' }, { label: 'Rural', color: 'var(--c2)' }]} />
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={acc} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} /><XAxis dataKey="year" type="number" domain={[2000, 2024]} ticks={[2000, 2005, 2010, 2015, 2020, 2024]} /><YAxis domain={[0, 100]} unit="%" />
                <Tooltip content={<Tip unit="%" />} />
                <Line dataKey="Urban" stroke="var(--c1)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line dataKey="National" stroke="var(--nga)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                <Line dataKey="Rural" stroke="var(--c2)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </Figure>
          <div>
            <h3 style={{ marginTop: 0 }}>Why access and reliability are separate questions</h3>
            <p>Access counts people who <i>can</i> draw grid or off-grid power. It says nothing about how many hours that power actually flows. In Afrobarometer's 2022 Nigeria survey, only 0.9% of respondents (15 people) said their mains electricity was available "all of the time".</p>
            <p>So this project forecasts two outcomes: <b>A</b>, at least 99% access; and <b>B</b>, an average of at least 22 hours of household supply a day. They are related but statistically distinct, and no country-year series of household supply hours exists for B. Section 5 explains how B is handled.</p>
            <div className="note">Nigeria's World Bank loss series is exactly 20.00% for 2000–06 and 15.00% for 2007–15. Flat values like these are unlikely to be measurements, so losses are shown with that caveat and are not used in the model.</div>
          </div>
        </div>
        <div className="grid3" style={{ marginTop: 32 }}>
          <Small title="Grid demand per person" sub="kWh per year (Ember)" keyName="electricity_demand_per_capita" unit=" kWh" caption="National grid demand only; diesel and petrol generators are excluded." />
          <Small title="Electricity generation" sub="TWh per year (Ember)" keyName="electricity_generation" unit=" TWh" digits={1} />
          <Small title="GDP per person" sub="PPP, constant 2021 int-$ (WDI)" keyName="NY.GDP.PCAP.PP.KD" unit="" caption="Peaked in 2015 and is still below that level." />
          <Small title="Population growth" sub="% per year (WDI)" keyName="SP.POP.GROW" unit="%" digits={2} />
          <Small title="Renewables share of generation" sub="% (Ember), mostly hydro" keyName="renewables_share_elec" unit="%" digits={1} />
          <Small title="T&D losses (flagged)" sub="% of output (WDI/IEA)" keyName="EG.ELC.LOSS.ZS" unit="%" digits={1} color="var(--warn)" caption="Likely placeholder values; see note above." />
        </div>
      </div>
    </section>
  );
}
