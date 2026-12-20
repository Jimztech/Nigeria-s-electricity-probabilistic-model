# Stage 1: Data audit

**Date:** 2026-12-20 · **Status:** 8-country data downloaded and verified. Methodology decisions pending (section F).
Countries: Nigeria (NGA) plus comparators Algeria (DZA), Ghana (GHA), South Africa (ZAF), Egypt (EGY), Kenya (KEN), Morocco (MAR), Rwanda (RWA). Window: 2000-2025.

## A. Files

| File | What it is |
|---|---|
| `data/raw/wb/wdi_*.json` | World Bank WDI API responses (JSON-stat), WDI release of 2026-12-16, retrieved 2026-12-20. The request URL is stored inside each file |
| `../raw/owid/owid-energy-data.csv` + codebook | OWID energy dataset from GitHub. Its electricity columns come from Ember Yearly Electricity Data (2026 release) |
| `data/processed/panel_8country.csv` | Tidy country-year panel, 208 rows (8 x 2000-2025), built by `scripts/build_panel.py`. No imputation, no interpolation: missing stays missing |

### How the World Bank data was obtained and verified
The workspace cannot reach api.worldbank.org, so the official API was opened in a cloud browser and each response was copied into `data/raw/wb/` exactly as returned. Three checks rule out copying errors:
1. Every array has exactly the record count the API reported (208, 832, 832, 416).
2. WDI population growth matches growth computed from OWID's independent population series within 0.05 percentage points for every country-year, so the economic file has no shifted values.
3. 72 access and outage values were re-fetched in a different API format (verbose JSON) and match the saved panel exactly (0 mismatches).

## B. Coverage (non-null of 208 country-years; 2025 is mostly not yet published)

| Variable | Code / column | Source | Non-null |
|---|---|---|---|
| Access, total % | `EG.ELC.ACCS.ZS` | WDI (Tracking SDG7) | 200 (2000-2024, all 8) |
| Access, rural % | `EG.ELC.ACCS.RU.ZS` | WDI | 197 (Rwanda 2000-02 missing) |
| Access, urban % | `EG.ELC.ACCS.UR.ZS` | WDI | 200 |
| T&D losses, % of output | `EG.ELC.LOSS.ZS` | WDI (IEA) | 200, **Nigeria values suspect (see C2)** |
| Consumption, kWh/cap | `EG.USE.ELEC.KH.PC` | WDI (IEA) | 200 |
| Generation / demand (TWh, kWh/cap), net imports, mix shares | OWID columns | Ember | 205 (DZA, GHA, RWA end 2024) |
| GDP per capita, PPP const. 2021 $ | `NY.GDP.PCAP.PP.KD` | WDI | 208 |
| GDP growth % | `NY.GDP.MKTP.KD.ZG` | WDI | 208 |
| Population growth % | `SP.POP.GROW` | WDI | 208 |
| Urban population % | `SP.URB.TOTL.IN.ZS` | WDI | 208 |
| Firms with outages, % (**business proxy**) | `IC.ELC.OUTG.ZS` | WDI (Enterprise Surveys) | 23, survey years only. None for Algeria or Morocco |
| Value lost to outages, % of sales (**business proxy**) | `IC.FRM.OUTG.ZS` | WDI (Enterprise Surveys) | 23, published as integers only (see C3) |

Not obtained (documented gaps): installed capacity MW (no total-capacity source reachable yet; IRENA covers renewables only), residential consumption (IEA, licensed), infrastructure investment (only private-participation data exists).

## C. Data-quality findings

1. **Very few threshold crossings.** Only three of eight countries ever reach >=99% access: Egypt (first year 2005, from 97.7% in 2000), Algeria (2008, from 98.6%) and Morocco (2017, from 69.8%). Algeria and Egypt start the window essentially at the threshold, so **Morocco is the only informative transition** in the 8-country panel. Algeria and Egypt also dip back below 99% after first reaching it (2 times each), so "reached" needs a precise definition, e.g. first of two consecutive years >=99%.
2. **Nigeria's loss series looks like placeholder values.** It is 20.00% (±0.004) every year 2000-2006, 15.00% every year 2007-2015, then about 14% from 2016. A flat series to three decimals is not how measured losses behave. It should not be used as a Nigerian predictor without a caveat, and it is not the same concept as NERC's ATC&C losses.
3. **The value-lost outage series is rounded to whole numbers** (values 0-10 only). Usable only as a coarse proxy.
4. **Access series are survey-modelled and noisy.** Nigeria moves 52.2 -> 46.1 -> 46.8 over 2003-05 and 59.3 -> 54.4 over 2016-17. The year-to-year noise is comparable to the trend, which matters for any per-year label.

## D. Outcome B (>=22 h/day) evidence

No source gives household hours-of-supply across countries.
- **Afrobarometer**: ordinal "how often is electricity available" (never / occasionally / about half / most / all of the time), household respondents. Nigeria has every round; Algeria only 2013 and 2015; Egypt missing in R7 and R9; Rwanda unconfirmed. Not an hours measure.
- **NERC Band A** (Nigeria only, since April 2024): a contractual floor of 20 h/day on selected feeders. Feeder-level, not household-representative, and 20 h rather than 22 h.
- **Enterprise Surveys**: firms only (section B). Business proxy.

=> Outcome B has no historical labels. It cannot be fitted by logistic regression without manufacturing data.

## E. What this means for design

- An 8-country logistic model of Outcome A would be fitted on about one real crossing (Morocco), which cannot identify any coefficient. A broader training panel is needed (all countries in WDI that were below 99% at some point since 2000), with the eight kept as the comparison set.
- The broader panel can be pulled the same verified way. It has not been pulled yet because the choice of panel is the owner's decision.

## F. Decisions pending (owner)

1. Training panel: broad (recommended) vs 8 countries only.
2. Label design: year-by-year transition model (recommended) vs fixed 10-year window.
3. Outcome B: explicit scenario model with Afrobarometer as a labelled starting-point proxy (recommended) vs redefining B as the Afrobarometer "all of the time" share.
4. Permitted dependencies in the Stanford final-project environment.
