# Nigeria's Electricity Future: A Probabilistic Forecast to 2076

## 1. Research question
What is the probability that Nigeria reaches (A) ≥99% population electricity access (World Bank `EG.ELC.ACCS.ZS`) and (B) an average of ≥22 hours/day of household supply by 2076? Comparators: Algeria, Egypt, Ghana, Kenya, Morocco, Rwanda, South Africa.

## 2. Why it matters
About 87 million Nigerians lacked access in 2024. Among connected respondents in Afrobarometer's 2022 Nigeria survey, under 1% reported power "all of the time". Access and reliability are related but distinct, so they are forecast separately.

## 3. Data
World Bank WDI via the official API (release 16 Dec 2026, retrieved 20 Dec 2026): `EG.ELC.ACCS.ZS/.RU.ZS/.UR.ZS`, `EG.ELC.LOSS.ZS`, `EG.USE.ELEC.KH.PC`, `NY.GDP.PCAP.PP.KD`, `NY.GDP.MKTP.KD.ZG`, `SP.POP.GROW`, `SP.URB.TOTL.IN.ZS`, `IC.ELC.OUTG.ZS`, `IC.FRM.OUTG.ZS`, plus access for all countries. OWID energy dataset (Ember 2026; Maddison 2023 GDP). Each copied API response was checked by record count, by cross-source agreement with OWID population (within 0.05 pp), and by a 72-value re-fetch in a second format (0 mismatches). No imputation or interpolation was done. Full coverage, quality flags and gaps are in `DATA_AUDIT.md`. Prior probabilities were recorded before any data were inspected (`PRIORS.md`).

## 4–6. Model and gradient ascent
Discrete-time hazard logistic regression. Rows are country-years still below 99%; y = 1 if the country first reaches ≥99% in t+1 and stays there in t+2. Features, all known at year t: logit(access), 5-year access momentum, log GDP per capita, log grid demand per capita, 5-year population growth. Features are standardised on training rows. p = σ(z); the model maximises the L2-penalised log-likelihood by gradient ascent, β ← β + α[Xᵀ(y−p) − nλβ]/n, with numerically stable sigmoid and softplus and a convergence tolerance. Standard errors come from the inverse penalised information matrix. Code: `app/src/lib/logistic.ts`, `model.ts`; tests in `math.test.ts` (14 passing: stability at extreme values, finite-difference gradient check, coefficient recovery from synthetic data, linear algebra, VIF, metrics, RNG reproducibility). Training data: 1,387 rows, 95 countries, 36 arrivals, 2005–2022.

## 7. Independence assumptions
Predictors need not be independent of one another; VIFs are 1.1–4.8 (GDP–demand r = 0.86). Rows are not independent: country-years are serially dependent and countries share regional shocks, so standard errors are likely too narrow. Naive Bayes was not built because its assumption that features are independent given the outcome is clearly violated.

## 8. Monte Carlo
10,000 seeded paths per scenario, 2025–2076 (`simulate.ts`). Each path draws the access gap-closing rate κ (log-normal around a scenario median anchored to data: Nigeria 0.017; peer median 0.041; peer 75th percentile 0.111), GDP and demand growth, survey noise, model coefficients (from their sampling distribution), and an assumed reliability block. A shared factor links access and reliability progress (ρ = 0.5). A path reaches A when the yearly hazard draw fires or when its measured access is ≥99% two years running. B has no measured history: starting hours (8–16 h, uniform) and the deficit shrink rate are assumptions.

## 9. Validation
Country-grouped 5-fold CV and a time-based holdout (train 2005–14, test 2015–22). Full model: CV log loss 0.066 against a base rate of 0.120, AUC 0.965; holdout 0.080 against 0.140, AUC 0.967. **The access-only benchmark scores as well or better (CV 0.064, holdout 0.070)**, so the economic features add no out-of-sample skill.

## 10. Results (seed 20761; ± = 95% Monte Carlo error)
| Scenario | A (full model) | A (access-only) | B | A and B |
|---|---|---|---|---|
| Pessimistic | 5.2% ±0.4 | 12.0% | 0.0% | 0.0% |
| Baseline | 43.5% ±1.0 | 57.9% | 10.4% | 7.2% |
| Optimistic | 98.7% ±0.2 | 99.2% | 92.0% | 91.1% |

Priors: A 30%, B 40%, both 30%. The results depend on the assumed gap-closing pace; scenario labels carry no probability, and B is assumption-driven.

## 11. Limitations
Survey noise in access estimates; Ember demand excludes self-generation; Nigeria's loss series looks like placeholder values; no comparable data on installed capacity, residential use or investment; no household-hours series; 384 rows dropped for missing features (small states); 2005–22 relationships extrapolated for 52 years; distribution shapes are conveniences; nothing here is causal.

## 12. How AI was used
Used Chatgpt as a partner in researching the stats on Nigeria's electricity shortage.

## Run
`cd app && npm install && npx vitest run && npx tsx scripts/fit.ts && npx vite build` → `app/dist/index.html` (single file, no network requests).

## To run it locally in the app folder run:
`npm run dev`
