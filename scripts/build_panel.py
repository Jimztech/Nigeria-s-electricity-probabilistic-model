"""Turn the raw World Bank JSON-stat dumps + OWID/Ember CSV into one tidy country-year panel.
Why: one validated table is the single input every later stage (model, simulation, app) reads."""
import json, sys, pathlib
import pandas as pd
root = pathlib.Path(sys.argv[1])
ISO = {'Algeria':'DZA','Egypt':'EGY','Ghana':'GHA','Kenya':'KEN','Morocco':'MAR','Nigeria':'NGA','Rwanda':'RWA','South Africa':'ZAF'}
rows = []
for f in sorted((root/'data/raw/wb').glob('*.json')):
    d = json.loads(f.read_text())
    v, C, S = d['value'], d['countries'], d['series']
    Y = list(range(d['years'][0], d['years'][1]+1))
    assert len(v) == d['expected_records'] == len(C)*len(S)*len(Y), (f.name, len(v), d['expected_records'])
    i = 0
    for c in C:                      # JSON-stat order: country -> series -> year
        for s in S:
            for y in Y:
                rows.append((c, y, s, v[i])); i += 1
    print(f'{f.name}: {len(v)} values OK ({sum(x is not None for x in v)} non-null)')
wb = pd.DataFrame(rows, columns=['iso3','year','code','value']).pivot_table(index=['iso3','year'], columns='code', values='value', dropna=False)
ow = pd.read_csv(root/'../raw/owid/owid-energy-data.csv')
ow = ow[ow.country.isin(ISO) & ow.year.between(2000,2025)].assign(iso3=lambda x: x.country.map(ISO)).set_index(['iso3','year'])
keep = ['population','electricity_generation','per_capita_electricity','electricity_demand','electricity_demand_per_capita','net_elec_imports','renewables_share_elec','fossil_share_elec','solar_share_elec','hydro_share_elec']
panel = wb.join(ow[keep], how='outer').reset_index()
out = root/'data/processed'; out.mkdir(parents=True, exist_ok=True)
panel.to_csv(out/'panel_8country.csv', index=False)
print('panel:', panel.shape)

# --- Transcription check 1: WB population growth vs growth implied by OWID population (independent source)
p = panel.sort_values(['iso3','year']).copy()
p['g_owid'] = p.groupby('iso3').population.pct_change()*100
diff = (p['SP.POP.GROW'] - p['g_owid']).abs()
print('\nPop-growth |WB - OWID-implied| by country (pp): median / max')
print(p.assign(diff=diff).groupby('iso3')['diff'].agg(['median','max']).round(3).to_string())
# --- Transcription check 2: WB kWh/capita vs Ember demand per capita (same concept, different source)
q = p.dropna(subset=['EG.USE.ELEC.KH.PC','electricity_demand_per_capita'])
print('\nWB consumption/cap vs Ember demand/cap: ratio median by country')
print((q['EG.USE.ELEC.KH.PC']/q['electricity_demand_per_capita']).groupby(q.iso3).agg(['median','min','max']).round(2).to_string())
