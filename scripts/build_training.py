"""Stage 3: build the training table for the year-by-year (discrete-time hazard) logistic model.
Why each step exists is noted inline. No imputation: rows missing any feature are dropped and counted."""
import json, numpy as np, pandas as pd
acc = pd.read_csv('data/processed/access_all.csv')
agg = set(json.load(open('data/raw/wb_all/wdi_access_all.json'))['countries'][:49])
acc = acc[~acc.iso3.isin(agg)]                                # countries only, not regional aggregates
ow = pd.read_csv('../raw/owid/owid-energy-data.csv', usecols=['iso_code','year','population','gdp','electricity_demand_per_capita'])
ow = ow.rename(columns={'iso_code':'iso3'}).dropna(subset=['iso3'])
df = acc.merge(ow, on=['iso3','year'], how='left').sort_values(['iso3','year'])
g = df.groupby('iso3')
df['gdp_pc'] = df.gdp/df.population                           # Maddison GDP (2011 int-$) / population
df['acc_lag5'] = g.access.shift(5)
df['pop_lag5'] = g.population.shift(5)
df['acc_next'] = g.access.shift(-1); df['acc_next2'] = g.access.shift(-2)
# Features (all known at year t -> no temporal leakage)
df['x_logit_access'] = np.log(df.access.clip(0.5,99.5)/(100-df.access.clip(0.5,99.5)))
df['x_momentum'] = (df.access-df.acc_lag5)/5                  # pp per year over the previous 5 years
df['x_log_gdp_pc'] = np.log(df.gdp_pc)
df['x_log_demand_pc'] = np.log1p(df.electricity_demand_per_capita)
df['x_pop_growth'] = ((df.population/df.pop_lag5)**(1/5)-1)*100
# Event: first year s with access >= 99 in s AND s+1 (sustained, so a one-year blip is not an "arrival")
ev = {}
for c, s in df.groupby('iso3'):
    s = s.set_index('year').access
    for y in s.index:
        if s.get(y, np.nan) >= 99 and s.get(y+1, np.nan) >= 99: ev[c] = y; break
df['event_year'] = df.iso3.map(ev)
# At-risk rows: t in 2005..2022 (needs 5-yr lag; label needs t+1 and t+2 observed), access_t < 99, before event
r = df[(df.year>=2005)&(df.year<=2022)&(df.access<99)&(df.event_year.isna()|(df.year<df.event_year))].copy()
left_censored = sorted(c for c,y in ev.items() if y<=2005)
r = r[~r.iso3.isin(left_censored)]
r['y'] = (r.event_year==r.year+1).astype(int)
feats = ['x_logit_access','x_momentum','x_log_gdp_pc','x_log_demand_pc','x_pop_growth']
n0 = len(r); miss = r[feats].isna().any(axis=1)
dropped = r[miss].groupby('iso3').size()
r = r[~miss]
r[['iso3','year','access','y']+feats].to_csv('data/processed/training_hazard.csv', index=False)
summary = dict(rows_at_risk=int(n0), rows_dropped_missing_feature=int(miss.sum()), countries_dropped_entirely=int(len(set(dropped.index)-set(r.iso3))),
  rows_used=int(len(r)), countries_used=int(r.iso3.nunique()), events=int(r.y.sum()), event_countries=sorted(r[r.y==1].iso3.tolist()),
  left_censored_countries=len(left_censored), never_reached_by_2024=int(r.groupby('iso3').y.max().eq(0).sum()))
json.dump(summary, open('data/processed/training_summary.json','w'), indent=1); print(json.dumps(summary, indent=1))
