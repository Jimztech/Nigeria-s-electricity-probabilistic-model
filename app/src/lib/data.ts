/** Typed access to the bundled datasets. Everything is local: the app makes no network requests. */
import panelRaw from '../data/panel.json';
import resultsRaw from '../data/results.json';
import calibRaw from '../data/calibration.json';
import trainingRaw from '../data/training.json';
import summaryRaw from '../data/training_summary.json';

export type PanelRow = { iso3: string; year: number } & Record<string, number | null>;
export const panel = panelRaw as unknown as PanelRow[];
export const results = resultsRaw as any;
export const calib = calibRaw as any;
export const training = trainingRaw as any;
export const trainingSummary = summaryRaw as any;
export const ISO = ['NGA', 'DZA', 'EGY', 'GHA', 'KEN', 'MAR', 'RWA', 'ZAF'];

export function series(iso3: string, key: string) {
  return panel.filter((r) => r.iso3 === iso3 && r[key] != null).map((r) => ({ year: r.year, v: r[key] as number }));
}
export function latest(iso3: string, key: string) {
  const s = series(iso3, key);
  return s.length ? s[s.length - 1] : null;
}
/** Wide table year → {ISO: value} for multi-country line charts. Missing values stay missing (no interpolation). */
export function wide(key: string, from = 2000, to = 2025) {
  const out: Record<string, number | string | null>[] = [];
  for (let y = from; y <= to; y++) {
    const row: Record<string, number | string | null> = { year: y };
    for (const c of ISO) { const r = panel.find((p) => p.iso3 === c && p.year === y); row[c] = r ? (r[key] as number | null) : null; }
    out.push(row);
  }
  return out;
}

export const METRICS: { key: string; label: string; unit: string; source: string; digits: number; note?: string }[] = [
  { key: 'EG.ELC.ACCS.ZS', label: 'Access to electricity', unit: '% of population', source: 'World Bank WDI EG.ELC.ACCS.ZS', digits: 1 },
  { key: 'EG.ELC.ACCS.RU.ZS', label: 'Rural access', unit: '% of rural population', source: 'WDI EG.ELC.ACCS.RU.ZS', digits: 1 },
  { key: 'EG.ELC.ACCS.UR.ZS', label: 'Urban access', unit: '% of urban population', source: 'WDI EG.ELC.ACCS.UR.ZS', digits: 1 },
  { key: 'electricity_demand_per_capita', label: 'Electricity demand per person', unit: 'kWh', source: 'Ember via OWID', digits: 0, note: 'National grid demand (generation + net imports). Excludes off-grid generators.' },
  { key: 'per_capita_electricity', label: 'Generation per person', unit: 'kWh', source: 'Ember via OWID', digits: 0 },
  { key: 'EG.ELC.LOSS.ZS', label: 'Transmission & distribution losses', unit: '% of output', source: 'WDI EG.ELC.LOSS.ZS (IEA)', digits: 1, note: "Nigeria's values are flat at exactly 20% (2000–06) and 15% (2007–15): likely placeholders, not measurements." },
  { key: 'NY.GDP.PCAP.PP.KD', label: 'GDP per person', unit: 'PPP, constant 2021 int-$', source: 'WDI NY.GDP.PCAP.PP.KD', digits: 0 },
  { key: 'SP.POP.GROW', label: 'Population growth', unit: '% per year', source: 'WDI SP.POP.GROW', digits: 2 },
  { key: 'SP.URB.TOTL.IN.ZS', label: 'Urban population', unit: '% of total', source: 'WDI SP.URB.TOTL.IN.ZS', digits: 1 },
  { key: 'renewables_share_elec', label: 'Renewables share of generation', unit: '%', source: 'Ember via OWID', digits: 1 },
  { key: 'IC.ELC.OUTG.ZS', label: 'Firms experiencing outages (business proxy)', unit: '% of firms', source: 'WDI IC.ELC.OUTG.ZS (Enterprise Surveys)', digits: 0, note: 'Survey years only; firms, not households. None for Algeria or Morocco.' },
];
