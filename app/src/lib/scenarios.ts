/**
 * Scenario defaults. Each number is either anchored to an observed statistic (named in `anchor`)
 * or is a stated assumption. Scenario labels are NOT probabilities of the scenarios themselves.
 */
import calib from '../data/calibration.json';
import { Scenario } from './simulate';

const k = calib.kappa_peer_quantiles as Record<string, number>;
const g = calib.gdp_pc_growth_nga, d = calib.demand_pc_growth_nga;

const common = { kappaLogSd: 0.35, accessNoiseSd: 2.5, gdpGrowthSd: g.sd, gdpPersistSd: 1.0, demandGrowthSd: 6, hoursStartMin: 8, hoursStartMax: 16, lambdaLogSd: 0.4, rho: 0.5, paramUncertainty: true };

export const SCENARIOS: Scenario[] = [
  { ...common, name: 'Pessimistic', kappaMedian: calib.kappa_nga, gdpGrowthMean: g.mean_2015_2024, demandGrowthMean: d.mean_2015_2024, popGrowthStart: 2.1, popGrowthEnd: 1.6, lambdaMedian: 0.005 },
  { ...common, name: 'Baseline', kappaMedian: k['0.5'], gdpGrowthMean: 1.0, demandGrowthMean: d.mean_2001_2024, popGrowthStart: 2.1, popGrowthEnd: 1.0, lambdaMedian: 0.02 },
  { ...common, name: 'Optimistic', kappaMedian: k['0.75'], gdpGrowthMean: 3.5, demandGrowthMean: 4.0, popGrowthStart: 2.0, popGrowthEnd: 0.6, lambdaMedian: 0.06 },
];

export const ANCHORS = [
  { param: 'Gap-closing rate κ', pess: `Nigeria's own 2000–24 rate (${calib.kappa_nga})`, base: `Median of ${calib.kappa_peer_n} peer countries starting at 30–70% access (${k['0.5']})`, opt: `Peer 75th percentile (${k['0.75']})`, kind: 'Anchored' },
  { param: 'GDP per capita growth', pess: `Nigeria 2015–24 mean (${g.mean_2015_2024}%)`, base: '1.0%: between the 2015–24 and 2001–24 means', opt: '3.5%: assumption', kind: 'Partly anchored' },
  { param: 'Demand per capita growth', pess: `Nigeria 2015–24 mean (${d.mean_2015_2024}%)`, base: `Nigeria 2001–24 mean (${d.mean_2001_2024}%)`, opt: '4.0%: assumption', kind: 'Partly anchored' },
  { param: 'Population growth 2025 → 2076', pess: '2.1% → 1.6%', base: '2.1% → 1.0%', opt: '2.0% → 0.6%', kind: 'Assumption' },
  { param: 'Current household supply (h/day)', pess: '8–16 h, uniform', base: '8–16 h, uniform', opt: '8–16 h, uniform', kind: 'Assumption: no measured series' },
  { param: 'Outage-deficit shrink rate λ', pess: '0.005/yr', base: '0.02/yr', opt: '0.06/yr', kind: 'Assumption' },
];
