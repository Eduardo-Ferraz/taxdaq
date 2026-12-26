import os,subprocess,concurrent.futures as cf
base='https://sdmx.oecd.org/public/rest/data/OECD.CTP.TPS,'
rev=base+'DSD_REV_COMP_GLOBAL@DF_RSGLOBAL,2.1/.TAX_REV.'
urls={'sat':'https://sdmx.oecd.org/public/rest/data/OECD.GOV.GIP,DSD_GOV_INT%40DF_GOV_SPS_2025,1.1/?format=csvfilewithlabels',
'tw':base+'DSD_TAX_WAGES_COMP@DF_TW_COMP,2.1/.NPATR.PT_WG_EARN_G.S_C0.AW100._Z.A?startPeriod=1990&format=csvfile',
'levels':rev+'S1311+S1312+S1313+S1314._T._T.XDC.A?startPeriod=2000&format=csvfile',
'ratios':rev+'S13._T+T_1200+T_5000+T_4000+T_4300._T.PT_B1GQ.A?startPeriod=1990&format=csvfile',
'amounts':rev+'S13._T+T_1000+T_1100+T_1200+T_2000+T_3000+T_4000+T_5000+T_6000._T.XDC.A?startPeriod=2000&format=csvfile',
'hdi':'https://hdr.undp.org/sites/default/files/2026_HDR/HDR26_Composite_indices_complete_time_series.csv',
'grd':'https://ourworldindata.org/grapher/tax-revenues-as-a-share-of-gdp-unu-wider.csv',
'cpi2025':'https://images.transparencycdn.org/images/CPI2025_Results.xlsx',
'bribery':'https://api.worldbank.org/v2/country/all/indicator/IC.FRM.BRIB.ZS?date=2000:2026&format=json&per_page=30000',
}
indicators={'pop':'SP.POP.TOTL','age':'SP.POP.65UP.TO.ZS','gdpp':'NY.GDP.PCAP.PP.CD','gdp':'NY.GDP.MKTP.CD','gini':'SI.POV.GINI','growth':'NY.GDP.MKTP.KD.ZG','safety':'VC.IHR.PSRC.P5','electric':'EG.ELC.ACCS.ZS','expenses':'NE.CON.GOVT.ZS','life':'SP.DYN.LE00.IN','education':'SE.SEC.CMPT.LO.ZS','taxwb':'GC.TAX.TOTL.GD.ZS'}
for key,code in indicators.items(): urls[key]=f'https://api.worldbank.org/v2/country/all/indicator/{code}?date=1990:2025&format=json&per_page=30000'
def fetch(item):
 k,url=item
 path='work/'+k
 if not os.path.exists(path) or os.path.getsize(path)<1000:
  subprocess.run(['curl','-fsSL','--retry','3','--max-time','90',url,'-o',path],check=True)
 print(k,os.path.getsize(path),open(path,'rb').read(48),flush=True)
if __name__=='__main__':
 os.makedirs('work',exist_ok=True)
 with cf.ThreadPoolExecutor(4) as pool:list(pool.map(fetch,urls.items()))
