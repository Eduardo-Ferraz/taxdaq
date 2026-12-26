# Canada

Statistics Canada reports **C$955.732 billion** in consolidated taxes for fiscal reference year 2025, up 1.67% from the revised C$940.013 billion in 2024. The preliminary 2025 figure implies C$22,969 per resident. All dollar values here are Canadian. The source extracts were checked on 26 December 2026.

## Why the clock differs from this profile

The live clock uses the international [OECD revenue statistics](https://sdmx.oecd.org/public/rest/data/OECD.CTP.TPS,DSD_REV_COMP_GLOBAL@DF_RSGLOBAL,2.1/.TAX_REV.S13._T+T_1000+T_1100+T_1200+T_2000+T_3000+T_4000+T_5000+T_6000._T.XDC.A?startPeriod=2000&format=csvfile) for comparisons. At the December 2026 check, the 2025 Canadian total in that series was C$1,093.330 billion, including C$163.736 billion in social contributions. The clock uses a [World Bank population estimate](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?date=1990:2025&format=json&per_page=30000) of 41,651,653. The domestic figures below use Statistics Canada’s definitions and fiscal periods to match the expense accounts. Excluding social contributions alone cannot reconcile the two series. Different accounting periods and revisions also matter.

## Which year and which government?

The [Canadian government finance statistics release](https://www150.statcan.gc.ca/n1/daily-quotidien/261120/dq261120b-eng.htm) aligns governments by the fiscal year ending closest to 31 December. For reference year 2025, the federal year runs through 31 March 2026. Statistics Canada revises estimates as public accounts become available.

Use [table 10-10-0147-01][cgfs], Canada, consolidated Canadian general government, transactions and other economic flows. The federal, provincial, territorial, municipal, education, health and social service sectors are combined. Intergovernmental transactions are eliminated. The Canada and Quebec pension plans fall outside this consolidation. The domestic profile uses Taxes [11] only. Social contributions [12] are a separate revenue source. OECD series that include compulsory social security payments can differ substantially.

The population denominator is 41,608,982 residents on 1 July 2025 from [table 17-10-0009-01][population], vector v1. A per-resident average includes children and noncitizens. It also distributes corporate and non-resident taxes across residents, so it cannot estimate an individual’s tax bill.

### Domestic revenue reconciliation

Amounts are millions of dollars. [StatCan 10-10-0147-01][cgfs] provides each row other than the rounding residual.

| Series | Vector | 2024 revised | 2025 preliminary |
| --- | --- | ---: | ---: |
| Individuals [1111] | v106982465 | 395,847 | 409,558 |
| Corporations and other enterprises [1112] | v106982466 | 164,449 | 168,410 |
| Non-residents [1113] | v106982467 | 14,122 | 15,225 |
| Payroll and workforce [112] | v106982468 | 20,579 | 21,348 |
| Property [113] | v106982469 | 96,050 | 100,252 |
| Goods and services [114] | v106982476 | 242,629 | 230,672 |
| Other [115, 116] as published | v106982491 | 6,339 | 10,266 |
| Rounding assigned to Other | Difference to control | −2 | +1 |
| **Total taxes [11]** | **v106982463** | **940,013** | **955,732** |

The income rows include profits and capital gains. Goods and services includes general sales taxes, excises, profits of fiscal monopolies, motor vehicle taxes and other levies. A fall in that aggregate does not establish a fall in the GST rate. The Canadian payroll row excludes employee CPP and EI contributions.

### Government levels

The four underlying tables report taxes before all intergovernmental eliminations. For each year, sum the Taxes [11] flow across provinces and territories for each sector. Include school boards with local government. The resulting geography is a convention, especially where school finance is centralized.

| Raw revenue in millions | 2024 | 2025 |
| --- | ---: | ---: |
| [Federal][federal] | 448,981 | 450,872 |
| [Provincial and territorial][pt] | 401,883 | 411,862 |
| [Municipal and other local][local] | 85,584 | 89,367 |
| [School boards][education] | 9,576 | 9,802 |
| Gross total | 946,024 | 961,903 |
| Excess over consolidated series | 6,011 | 6,171 |

For each level, multiply its gross share by total consolidated taxes and round to the nearest million. These **estimated allocations** preserve both the published national total and relative gross weights. They assume that the consolidation difference is proportional to gross taxes. Statistics Canada publishes [a consolidated subnational aggregate][cgfs] of C$506,586 million for 2025, which still includes transactions with the federal sector. Adding the gross federal figure would overstate the fully consolidated amount.

### Why short windows are modeled

The clock spreads annual data over time. Filing dates, instalments, refunds and policy changes can make real collections volatile. Annual data cannot identify a change over the last 24 hours, 30 days or seven weeks. Window totals computed from those averages describe a uniform pace. A comparison with the previous annual pace is a model comparison.

A useful separate check comes from [Finance Canada’s October 2026 Fiscal Monitor, table 2](https://www.canada.ca/en/department-finance/services/publications/fiscal-monitor/2026/10.html). The federal government reported C$36,435 million of tax revenue in October 2026 versus C$35,552 million in October 2025. Personal income tax rose 8.6%, corporate income tax fell 5.9% and GST fell 3.8%. This monthly series omits subnational collections. Substituting it into the general-government clock would change the scope midway through a comparison.

## Expenses, taxes and borrowing

From the same [consolidated operating statement][cgfs], 2025 taxes of 955,732 million plus 49,524 million in social contributions, 6 million in grants and 212,712 million in other revenue equal 1,217,974 million. Expense [2] was 1,281,065 million. The operating deficit was 63,091 million. For each C$100 in taxes, the government recorded C$27.44 from other revenue sources and C$134.04 of expenses, leaving C$6.60 to finance. This attribution assumes that revenues are pooled.

[Functional spending][functions] totals 1,176,600 million. The [release notes](https://www150.statcan.gc.ca/n1/daily-quotidien/261126/dq261126b-eng.htm) explain why acquisitions of non-financial assets and consumption of fixed capital are absent. Adding consumption of fixed capital [23] of 104,465 million as a separate row reconciles exactly to the operating statement. New capital purchases stay outside the expense model.

| Function split in millions | Dedicated row | Remainder |
| --- | ---: | ---: |
| General public services [701] 178,210 | Debt transactions [7017] 105,690 | 72,520 |
| Economic affairs [704] 113,771 | Transport [7045] 46,990 | 66,781 |
| Social protection [710] 289,414 | Old age [7102] 88,487 | 200,927 |

The seven other top-level functions are unchanged. Public debt transactions differ slightly from interest expense [24] of 105,377 million. Old age includes support beyond pensions and excludes CPP and QPP. Transport operations cover only part of infrastructure spending.

[Table 10-10-0172-01][borrowing] uses a different consolidation including CPP and QPP. Its 2025 consolidated net operating balance of −26,332 million less net acquisition of non-financial assets of 29,496 million gives net borrowing of 55,828 million (vector v1645353763, reported with a negative sign). Its tax base is 930,683 million. This second series illustrates the difference between borrowing and operating balances and is kept out of the expense allocation.

## Personal calculator

The scenario uses a salaried employee working and living in Alberta for all of 2026, age 18–64, one employer and ordinary insurable and pensionable wages. Alberta has [5% GST and no provincial sales tax][gst]. No refunds, transfers, medical claims, tuition, registered savings or employer contributions enter the estimate. The default 60% taxable share is an editable assumption about tax-inclusive expenses. Spending on basic groceries and long-term rent can materially lower the share.

The [CRA payroll guide][payroll], chapters 2, 4 and 8, supplies all statutory inputs. [The July edition](https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jul-123rd-edition-effective-july-1-2026/t4127-jul-payroll-deductions-formulas.html) confirms there were no midyear changes for Alberta. Calculations use annual amounts and round only for display. Individual payroll systems may differ by a few cents.

1. For annual salary G, employee CPP is 5.95% between 3,500 and 74,600 plus 4% between 74,600 and 85,000. EI is 1.63% up to 68,900. The CPP and EI bands overlap.
2. The base CPP component is 4.95% of the first CPP band. Subtract the remaining 1% and the entire second CPP band payment from G to obtain taxable income A.
3. Federal marginal rates on A start at 14%, then 20.5%, 26%, 29% and 33% above 58,523, 117,045, 181,440 and 258,482. The basic personal amount is 16,452 through 181,440 and declines linearly to 14,829 by 258,482. Credit 14% of that amount plus the lesser of 1,501 and salary, base CPP and EI. Floor the resulting tax at zero.
4. Alberta rates start at 8%, then 10%, 12%, 13%, 14% and 15% above 61,200, 154,259, 185,111, 246,813 and 370,220. Credit 8% of the sum of 22,769, base CPP and EI. Floor provincial tax at zero.
5. The JSON stores equivalent marginal rates on **gross salary** after those interactions. For example, before the EI cap the first positive federal slope is 0.14 × (1 − 0.0595 − 0.0163). Above 85,000 the deduction is a fixed 1,127, shifting subsequent thresholds by that amount. This explains the zero standalone credit and deduction fields. Applying those credits a second time would double count them.

The transformed schedules matched a direct calculation to within C$0.00001 on each integer salary from zero through 499,999. This check compares the stored mathematics with the stated assumptions. It does not validate individualized tax returns.

| Annual salary | Federal | Alberta | CPP and EI | Direct total |
| ---: | ---: | ---: | ---: | ---: |
| 60,000 | 5,338.30 | 2,631.30 | 4,339.75 | 12,309.35 |
| 80,000 | 9,242.60 | 4,490.38 | 5,569.52 | 19,302.50 |
| 100,000 | 13,301.60 | 6,470.38 | 5,769.52 | 25,541.50 |

## Product examples

All prices illustrate tax-inclusive purchases in Alberta in the last quarter of 2026. They are choices for a scenario, independent of price surveys. For a gross price P and GST rate r, divide P by 1 + r to obtain the price before GST. A fully passed-through fixed duty is already inside that base. Exclude it once to recover a pretax price. This estimates selected purchase taxes and charges, with no attempt to allocate corporate taxes, payroll costs or upstream excises.

- **Gasoline.** [Alberta’s rate][alberta] was zero for October to December 2026. [Bill C-38][excise] extended the federal excise suspension through 31 January 2027, with half rates scheduled for February and March. [Natural Resources Canada](https://natural-resources.canada.ca/domestic-international-markets/fuel-consumption-levies-canada) explains the GST base. Verify both fuel rates before using a later date.
- **Groceries and housing.** [CRA supply classifications][supply] distinguish zero-rated basic foods from exempt residential rents of at least one month. Both imply zero GST on the examples. Landlord property taxes cannot be recovered from rent alone.
- **Phones and electricity.** Ordinary taxable retail supplies use the [Alberta rate][gst]. The displayed model counts GST only.
- **Cars.** An ordinary new dealer vehicle with air conditioning includes the [C$100 automotive air-conditioner excise][cars]. Exclude high-consumption vehicles, luxury vehicles, trade-ins and special exemptions.
- **Flights.** A one-way domestic departure from Alberta with one chargeable boarding uses the [C$9.46 taxable security charge][air]. Airport improvement fees remain separate.

## Historical evidence

- **Wartime income tax.** [The CRA chronology][milestones] places the 1916 temporary business profits levy before the 1917 Income War Tax Act. The [original section 4 transcript][war] documents a 4% basic rate, exemptions of 1,500 or 3,000 and progressive additions over 6,000. The CRA [describes a temporary wartime rationale](https://www.canada.ca/en/revenue-agency/corporate/about-canada-revenue-agency-cra/ministerial-transition-2019/booktwo.html). Thomas White proposed a review after the war and set no statutory expiry. The 1948 successor statute preserved income taxation. Selected later changes follow [the 2016 notice](https://www.canada.ca/en/revenue-agency/programs/about-canada-revenue-agency-cra/federal-government-budgets/budget-2015-strong-leadership/federal-personal-income-tax-rate-changes-middle-high-income-earning-individuals.html), [historical brackets][brackets] and [royal assent in 2026][assent].
- **Corporate tax.** [Finance Canada’s large-firm series][corporatehistory] includes the earlier federal surtax. The [2012 announcement](https://www.canada.ca/en/news/archive/2011/12/harper-government-highlights-tax-relief-2012.html) identifies the administration responsible for the last cut to 15%. [Current federal rates][corporate] include special regimes and reduced small-business rates.
- **Sales tax.** [The CRA chronology][milestones] distinguishes the temporary 1920 tax from its 1924 replacement. [Canadian Heritage][mulroney] identifies the government introducing the GST. [Finance Canada’s history of the GST credit](https://www.canada.ca/content/dam/fin/migration/taxexp-depfisc/2017/taxexp-depfisc17-eng.pdf#page=322) explains the wider base and original 7% rate. The prime minister announced the [2006 reduction](https://www.canada.ca/en/news/archive/2006/06/prime-minister-stephen-harper-marks-gst-reduction.html) and [2008 reduction][gstcuts].
- **Air travel.** [Budget 2001](https://budget.canada.ca/archives/budget01/pdf/bpe.pdf#page=100) explains security funding. [Transport Canada table A5][airhistory] quotes charges including the federal sales tax. The [2024 change][airchange] reports the pre-GST charge in the taxable case.
- **Consumer fuel charge.** [Environment Canada’s account of the first four provinces](https://www.canada.ca/en/environment-climate-change/services/climate-change/pricing-pollution-how-it-will-work/federal-offset-system/chapter-2.html), the [CRA’s rate history][fuel] and the [federal annual report][carbon] distinguish consumer fuel pricing from the separate industrial system. The federal government classified this as a regulatory charge. Its zero rate from April 2025 is separate from the 2026 federal gasoline excise suspension.

The timelines cover selected milestones. The research does not establish an exhaustive legislative history for every federal, provincial or municipal levy.

## Reproducing the extracts

Download each linked Statistics Canada table as the full English CSV archive. Its table identifier without hyphens or the final 01 forms the file name, for example [10100147-eng.zip](https://www150.statcan.gc.ca/n1/tbl/csv/10100147-eng.zip). The national finance and function tables report millions of dollars. Multiply by one million for the JSON values. Keep the release vintage alongside new calculations because later tables can revise both comparison years.

[cgfs]: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1010014701
[federal]: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1010001601
[pt]: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1010001701
[education]: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1010001901
[local]: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1010002001
[population]: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710000901
[functions]: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1010000501
[borrowing]: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1010017201
[payroll]: https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jan-122nd-edition-effective-january-1-2026/t4127-jan-payroll-deductions-formulas-computer-programs.html
[gst]: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate/calculator.html
[supply]: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-type-supply.html
[alberta]: https://www.alberta.ca/about-tax-levy-rates-prescribed-interest-rates
[excise]: https://www.canada.ca/en/department-finance/news/2026/10/legislation-passes-to-extend-the-federal-fuel-excise-tax-relief-for-canadians.html
[cars]: https://www.canada.ca/en/revenue-agency/services/tax/technical-information/excise-taxes-other-levies/rates-excise-taxes.html
[air]: https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/atscrates/air-travellers-security-charge-atsc-rates.html
[milestones]: https://www.canada.ca/content/dam/cra-arc/serv-info/tax/individuals/edu-prgms/sdnt-wrksht/wrksht_2_mlstns-en.pdf
[war]: https://web.viu.ca/davies/H355.Cda.%20at%20War/IncomeTaxAct.1917.htm
[brackets]: https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/all-years.html
[assent]: https://www.canada.ca/en/department-finance/news/2026/03/legislation-to-make-life-more-affordable-receives-royal-assent.html
[corporatehistory]: https://www.canada.ca/en/department-finance/services/publications/federal-tax-expenditures/2021/part-8.html
[corporate]: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/corporations/corporation-tax-rates.html
[mulroney]: https://www.canada.ca/en/canadian-heritage/commemoration/brian-mulroney/about.html
[gstcuts]: https://www.canada.ca/en/news/archive/2007/12/prime-minister-rings-new-year-gst-cut.html
[airhistory]: https://tdih-cdit.tc.canada.ca/en/media/278/download#page=75
[airchange]: https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/news114/news114-excise-gst-hst-news-no-114.html
[fuel]: https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/fcrates/fuel-charge-rates.html
[carbon]: https://www.canada.ca/en/environment-climate-change/services/climate-change/pricing-pollution-how-it-will-work/greenhouse-gas-annual-report-2024.html
