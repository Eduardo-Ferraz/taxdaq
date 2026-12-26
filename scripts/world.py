from download import *
from indicators import cpi_scores
import csv,json,collections
catalog=json.load(open('work/countries.json'))
def rows(file,enc='utf8'):return csv.DictReader(open('work/'+file,encoding=enc))
table=collections.defaultdict(lambda:collections.defaultdict(dict))
for k,ind in indicators.items():
 for r in json.load(open('work/'+k))[1]:
  if r['value'] is not None:table[r['countryiso3code']][int(r['date'])][k]=round(r['value'],5)
for r in rows('hdi','cp1252'):
 for year in range(1990,2026):
  if r.get(f'hdi_{year}'):table[r['iso3']][year]['hdi']=float(r[f'hdi_{year}'])
for file,col in [('grd','Taxes including social contributions')]:
 for r in rows(file):
  if r[col] and 1990<=int(r['Year'])<=2025: table[r['Code'].replace('OWID_KOS','XKX')][int(r['Year'])][file]=round(float(r[col]),5)
for (iso, year), score in cpi_scores('work/cpi2025').items():
 table[iso][year]['cpi']=score
for r in json.load(open('work/bribery'))[1]:
 if r['value'] is not None:table[r['countryiso3code']][int(r['date'])]['bribery']=round(r['value'],5)
for r in rows('sat'):
 if r['MEASURE']=='TRUST_S_AS' and r['SCALE']=='SAT': table[r['REF_AREA']][int(r['TIME_PERIOD'])]['sat']=float(r['OBS_VALUE'])
for file in ['ratios','tw']:
 for r in rows(file):
  if not r['OBS_VALUE']:continue
  name={'_T':'oecd','T_1200':'corp','T_5000':'goods','T_4000':'property','T_4300':'estate'}.get(r.get('STANDARD_REVENUE'),'wage')
  table[r['REF_AREA']][int(r['TIME_PERIOD'])][name]=round(float(r['OBS_VALUE']),5)
keys='tax wage corp goods property estate capita hdi life education safety electric cpi growth gini sat gdpp age expenses pop source'.split()
world={};lookup={};surveys={}
for code,c in catalog.items():
 series=table[c['iso3']]
 if not series:continue
 world[code]={}
 for year,v in sorted(series.items()):
  for key in ['oecd','grd','taxwb']:
   if v.get(key,0)>0:
    v['tax']=v[key];v['source']=key
    if v.get('pop') and v.get('gdp'):v['capita']=round(v['tax']*.01*v['gdp']/v['pop'],2)
    break
  if 'bribery' in v:surveys.setdefault(code,{})[year]=v['bribery']
  if any(k in v for k in keys):world[code][year]=[v.get(k) for k in keys]
 pop={y:v['pop'] for y,v in series.items() if v.get('pop') and y>=2012}
 fallback={y:[round(v['pop']*v['capita']),v['source']] for y,v in series.items() if y>=2015 and v.get('capita')}
 if pop:lookup[code]={**c,'pop':pop,'fallback':fallback}
for code,iso in json.load(open('scripts/extra.json')).items():lookup.setdefault(code,catalog[code])
for name,obj in [('world',dict(keys=keys,data=world,surveys=surveys)),('catalog',lookup),('sources',urls)]:
 json.dump(obj,open('data/'+name+'.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(world),len(lookup))
