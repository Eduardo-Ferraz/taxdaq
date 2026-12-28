# Public Outcomes

Verified on 27 December 2026. The page applies one question to public spending. In [Pragmatism](https://www.gutenberg.org/ebooks/5116) (1907), William James asked what concrete difference an idea makes in anyone’s actual life. Each spending area gets three answers: what it delivered, what it left behind and which records a citizen can demand.

The first answer covers the 72 countries with a recent IMF breakdown by function. The other two cover Brazil and the United States, where we checked the accounts, the evaluations and the request channel.

## What it delivered

Spending per person is a product of three figures:

- general government spending as a share of GDP in 2024, from the [IMF World Economic Outlook](https://data.imf.org/en/Datasets/WEO)
- the share of each function in the latest [IMF COFOG](https://data.imf.org/en/Datasets/GFS_COFOG) breakdown, from 2020 to 2025
- GDP per person in 2024 at purchasing power parity, from the World Bank

We use 2024 for every country because later IMF totals can be forecasts. Only three functions have an outcome measured the same way across countries.

| Function | Outcome | Better |
|---|---|---|
| Health | [Life expectancy at birth](https://data.worldbank.org/indicator/SP.DYN.LE00.IN) | Higher |
| Education | [PISA 2025 mathematics](https://ourworldindata.org/grapher/pisa-test-score-mean-performance-on-the-mathematics-scale) | Higher |
| Public order and safety | [Intentional homicides per 100,000 people](https://data.worldbank.org/indicator/VC.IHR.PSRC.P5) | Lower |

Peers have a 2024 GDP per person within 40% of the selected country. An outcome counts if it was published for 2020 or later. A peer does better for less when it spends less per person and has a better result. The comparison uses the digits shown on the page, so equal figures are ties. We leave the row out when fewer than five peers have data.

| Bundled data | Per person, PPP dollars | Result | Do better for less | Pay more for worse |
|---|---:|---:|---:|---:|
| Brazil, health | 1,122 | 76.0 | 5 of 14 | 0 |
| Brazil, education | 1,138 | 377 | 6 of 12 | 0 |
| Brazil, safety | 659 | 19.3 | 9 of 12 | 0 |
| US, health | 8,418 | 78.9 | 26 of 27 | 0 |
| US, education | 4,582 | 463 | 14 of 26 | 2 |
| US, safety | 1,474 | 5.8 | 23 of 27 | 0 |

The comparison shows where to ask why. It cannot prove cause. Population age, private spending, history and measurement errors also shape each outcome. PISA differences of a few points can fall within sampling error. The [OECD advises caution](https://www.oecd.org/en/publications/pisa-2025-results-volume-i_73451bc5-en/full-report/reader-s-guide_0364240f.html) with the 2025 samples from Albania, Canada, the Netherlands, New Zealand, Norway and the United States. [Ukraine](https://www.oecd.org/en/publications/pisa-2025-results-volume-i-country-notes_2d4ff9ea-en/ukraine_0eb7d4d3-en.html) tested 17 of its 27 regions.

We do not rank social protection. Poverty and inequality surveys measure income in some countries and consumption in others, and only four of Brazil’s peers use income. We found no comparable outcome for the remaining functions.

## What it left behind

Both columns cover all levels of government in calendar 2025, in millions of local currency. Net investment is what governments bought or built minus the consumption of fixed capital.

| | Brazil | United States |
|---|---:|---:|
| Total expenditure | 5,978,821 | 11,105,044 |
| Interest | 1,261,182 | 1,494,190 |
| Consumption of fixed capital | 176,570 | 842,177 |
| Net investment | 46,655 | 256,490 |
| Interest per unit of net investment | 27.03 | 5.83 |

Brazil’s figures are lines of the [Treasury accounts](https://apiapex.tesouro.gov.br/aria/v1/leiloes/custom/publicacao?hash=1694623&id=54232) already used on the site. For the US, the BEA reports [total expenditures](https://fred.stlouisfed.org/series/W068RC1A027NBEA), [gross investment](https://fred.stlouisfed.org/series/A782RC1A027NBEA) and [consumption of fixed capital](https://fred.stlouisfed.org/series/A264RC1A027NBEA). Gross investment of 1,098,667 minus consumption gives net investment. This total differs from the current expenditure on the clock because it adds investment and capital transfers and subtracts depreciation.

Interest is nominal, so it includes compensation for inflation. Net investment excludes teaching and disease prevention, which can also have lasting effects.

## Program evaluations

Brazil’s [CMAP](https://www.gov.br/planejamento/pt-br/assuntos/avaliacao-de-politicas-publicas/conselho-de-monitoramento-e-avaliacao-de-politicas-publicas-cmap/avaliacoes) had 82 evaluation pages with published reports, from 2020 to 2026. They cover 80 policies because PRONAF and BPC were evaluated twice. TAXDAQ assigned each one to a COFOG function. States, cities and other federal bodies also publish evaluations that this count leaves out.

For the US, `data/reviews.json` holds the open priority recommendations in each agency’s 2026 [GAO letter](https://www.gao.gov/priority-recommendations). Nine agencies stand for nine functions according to their main job. An open recommendation is one the agency has not fully carried out. The two counts measure different things and cannot rank the countries against each other.

## Requests

The page writes a request for four records of one program: the goal, the measured result, the latest evaluation and the decision that followed. It asks for documents because agencies do not have to give opinions. The text stays in the browser. The visitor sends it on the official site.

| | Brazil | United States |
|---|---|---|
| Law | [Lei nº 12.527/2011](https://www2.camara.leg.br/legin/fed/lei/2011/lei-12527-18-novembro-2011-611802-publicacaooriginal-134287-pl.html) | [5 U.S.C. § 552](https://www.law.cornell.edu/uscode/text/5/552) |
| Channel | [Fala.BR](https://falabr.cgu.gov.br/) | [FOIA.gov](https://www.foia.gov/) |
| Answer | 20 days, plus 10 with a reason | 20 working days, plus 10 in unusual cases |
| Appeal | 10 days | At least 90 days |

Due dates are estimates. In Brazil the count starts on the working day after registration, and a deadline on a day off moves to the next working day. The estimate uses the national holidays set by federal law. It leaves out Good Friday, Carnival and local holidays. In the US, an agency can take up to ten days to route a request before the count starts.

Agencies change. In 2026 the US Department of Education began [handing programs to other departments](https://www.edweek.org/policy-politics/see-which-ed-dept-programs-are-moving-to-new-agencies-a-tracker/2026/04), so the page suggests only student aid programs and tells visitors to check who runs the others. Brazil’s ministries are also being reorganized, so the page names no ministry.

Two field studies explain why the page sends people to an agency that has to answer. In Brazil, municipalities audited at random later had [8% less corruption](https://www.nber.org/papers/w22443). In Indonesian villages, raising the chance of a government audit from 4% to 100% cut missing road spending by [eight percentage points](https://www.nber.org/papers/w11753). Inviting residents to accountability meetings had little average effect.

## Updating

- Run `python3 scripts/pisa.py` to rebuild `data/pisa.json`. Pass the path of a saved CSV to work offline. Review the caution list with each PISA release.
- Edit `data/reviews.json` by hand, newest evaluation first. Copy the year from “Ano de publicação” on each CMAP page and the count from each GAO letter.
- Change `costYear` in `src/public-outcomes.js` once the IMF total for a new year is final for most countries.
- Update `capital` in `data/US.json` together with the BEA spending table.
- To add a country, check its accounts, evaluations and request law, then extend `returns`, `reviewCounts`, `channels` and `requestText`.
