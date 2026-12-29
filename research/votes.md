# Votes on taxes

Verified on 28 December 2026. This is the first check for [issue 5](https://github.com/Tokens4Humanity/taxdaq/issues/5), which asks how lawmakers vote on taxes. `data/votes.json` holds one bill in each of two chambers. No page uses the file yet, because a count taken from one bill would read as a voting history.

## What the file holds

|                     | United States                                                                                           | Brazil                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bill                | H.R. 1, 119th Congress                                                                                  | PL 1087/2025                                                                                                                                          |
| Chamber             | House of Representatives                                                                                | Chamber of Deputies, floor only                                                                                                                       |
| Date                | 3 July 2025                                                                                             | 1 October 2025                                                                                                                                        |
| Votes               | [Roll call 190](https://clerk.house.gov/Votes/2025190), on the motion to concur in the Senate amendment | Four floor votes, one of them [recorded by name](https://dadosabertos.camara.leg.br/api/v2/votacoes/2487436-169)                                      |
| Official count      | 218 yes, 214 no, 0 present, 0 not voting                                                                | 493 yes, 0 no                                                                                                                                         |
| Ballots in the file | 432                                                                                                     | 494, the 493 and the Speaker, who presided                                                                                                            |
| Source              | The Clerk’s [XML file](https://clerk.house.gov/evs/2025/roll190.xml)                                    | The Chamber’s [open data API](https://dadosabertos.camara.leg.br/api/v2/votacoes)                                                                     |
| Text voted on       | [Senate amendment](https://www.govinfo.gov/content/pkg/BILLS-119hr1eas/html/BILLS-119hr1eas.htm)        | [Rapporteur’s reformulated opinion](https://www.camara.leg.br/proposicoesWeb/prop_mostrarintegra?codteor=3011792), the document the vote record cites |

Left out: earlier House votes on H.R. 1, Chamber floor entries on other dates, committee votes and the Senate of each country.

## Rules

- **One measure is one bill.** Every vote and every article about the bill attaches to it. Four votes and two articles about PL 1087/2025 make one row.
- **Stage.** Each vote is `final`, `amendment` or `procedural`, set by hand from the official description. Only the latest final vote with ballots shows how a lawmaker voted. The other three Brazilian votes were not recorded by name, so they have no ballots.
- **Ballot.** The official words become `yes`, `no`, `present`, `absent` or `presiding`. Any other word stops the build. That includes an abstention in the Chamber, whose count format the build does not read yet.
- **No ballot.** A lawmaker’s rows cover the chambers where that lawmaker has a ballot. A final vote without one shows no result. It is never read as a no.
- **Tax effect.** `raises` or `lowers` means a linked official document shows changes in one direction only. `mixed` means it shows both. Without a linked official document the effect is `unverified`. An article never sets the effect.

Both bills are `mixed`.

- **H.R. 1.** The [Congressional Budget Office table](https://www.cbo.gov/publication/61570) for the law as enacted, which is the text the House voted on, lists sections in both directions. Extending the reduced rates lowers revenue by $2.2 trillion from 2025 to 2034. Ending the deduction for personal exemptions raises it by $1.7 trillion. The net estimate is a decrease in revenues of $4.5 trillion. It is measured against CBO’s January 2025 baseline, in which the 2017 tax cuts expire.
- **PL 1087/2025.** The [official summary](https://dadosabertos.camara.leg.br/api/v2/proposicoes/2487436) states a reduction of income tax due and a minimum tax on high incomes. We did not look for an official estimate of the net effect.

## What the check found

- **Counts.** The ballots in the file add up to both official counts.
- **Every ballot.** `scripts/votes-compare.py` reads the pages the chambers publish for readers, which are not the files the build uses. All 432 House ballots match the [Clerk’s page](https://clerk.house.gov/Votes/2025190). All 494 Chamber ballots match the [session page](https://www.camara.leg.br/presenca-comissoes/votacao-portal?reuniao=79532&itemVotacao=13187).
- **Absences.** The session page lists 18 more deputies without a vote. The API leaves them out, so they have no ballot in the file.
- **Party.** The session page shows a different party from the API for 132 of the 494 deputies. The count ignores capital letters and the three names the page shortens. The file keeps the API value. Luisa Canziani voted as PSD and the page shows União. Her [history](https://dadosabertos.camara.leg.br/api/v2/deputados/204410/historico) records the change on 29 April 2026, after the vote. We checked only her.
- **Articles.** Two articles about the Brazilian vote are linked, from [Agência Câmara](https://www.camara.leg.br/noticias/1206672-camara-aprova-projeto-que-isenta-do-imposto-de-renda-quem-ganha-ate-r-5-mil-por-mes/) and [Agência Brasil](https://agenciabrasil.ebc.com.br/economia/noticia/2025-10/camara-aprova-isencao-do-ir-para-quem-ganha-ate-r-5-mil). The count stays at one measure. One writes the bill as “1087/25” and the other as “1.087/2025”, so a match on the bill number has to accept both forms.
- **Missing question.** The API gives no question for one procedural vote, so the file has none.

## Limits

- One bill per chamber says nothing about how often a lawmaker votes for or against taxes.
- With both bills `mixed`, no vote in the file counts as a vote to raise or to lower taxes. A net estimate with its baseline may serve readers better than these four labels.
- The file does not store absences in the Chamber. A deputy who was absent looks the same as a person who was not a deputy.
- The Chamber page has no deputy IDs and shortens some names. The comparison matches names inside each state: 442 exactly, 26 by their first letters and 26 by the closest name. Every ballot in that vote is a yes, so a wrong match between two deputies would not show.

## Updating

- Run `python3 scripts/votes.py` to rebuild the votes from the two sources. It keeps the coverage, measures and articles, which are edited by hand.
- Run `python3 scripts/votes-compare.py` to compare every ballot with the two public pages.
- Both scripts accept a directory of saved copies and stop on unexpected input.
