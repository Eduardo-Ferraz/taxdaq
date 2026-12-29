# Corruption cases

Verified on 28 December 2026. This is the first check for [issue 6](https://github.com/Tokens4Humanity/taxdaq/issues/6), which asks how much money a case puts at risk, how much is verified as lost and how much has come back. `data/cases.json` holds two cases. No page uses the file yet, because two cases cannot establish a rate or a total for any country.

## What the file holds

Both cases come from the [StAR Asset Recovery Watch](https://star.worldbank.org/asset-recovery-watch-database) of the World Bank and UNODC. Each amount was then read in a primary or official record.

|                | Completed return                                                                                                                                                                    | Ongoing case                                                                                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| StAR record    | [ARW-695](https://star.worldbank.org/asset-recovery-watch-database/case-freepoint-2024), stage “Assets returned”                                                                    | [ARW-149](https://star.worldbank.org/asset-recovery-watch-database/paulo-maluf-jersey-chapter), stage “Case ongoing”                                                                               |
| Public body    | Petrobras, Brazil’s state oil company                                                                                                                                               | Municipality of São Paulo                                                                                                                                                                          |
| Primary record | Annex III of the [leniency agreement](https://www.gov.br/cgu/pt-br/assuntos/integridade-privada/acordo-leniencia/acordos-celebrados) of 14 November 2024 with Freepoint Commodities | Royal Court of Jersey, [[2012]JRC211](https://www.jerseylaw.je/judgments/unreported/Pages/%5B2012%5DJRC211.aspx), upheld by the [Privy Council](https://www.bailii.org/uk/cases/UKPC/2015/35.html) |
| Loss found     | R$ 22,542,907.62, the damage set in the agreement                                                                                                                                   | US$10,500,055.35, the sum the court traced into two Jersey accounts                                                                                                                                |
| Owed           | The same amount                                                                                                                                                                     | US$28,344,453.84, with the interest the court added                                                                                                                                                |
| Cash returned  | R$ 70,334,610.16 on 25 November 2024, of which R$ 22,542,907.62 is the damage                                                                                                       | About US$10 million by December 2014 and about US$8.4 million in 2020                                                                                                                              |
| Balance        | Zero                                                                                                                                                                                | At least about US$9.9 million, before costs and later interest                                                                                                                                     |
| Paid as a fine | R$ 60,919,037.13 on 17 December 2024                                                                                                                                                | None on record                                                                                                                                                                                     |
| News articles  | One                                                                                                                                                                                 | Four                                                                                                                                                                                               |

## Rules

- **One case, one ID.** Court decisions, agreements, payment records and articles about the same matter attach to it.
- **An amount is one sum of money at one stage.** It has a kind, a date, a currency, a source and words copied from that source. The seven kinds are listed in the file: contract, exposure, loss, frozen, ordered, returned and penalty. An agreement and its payments are the same money at two stages, so totals are kept for each kind and never added together.
- **Only a primary or official record sets an amount.** An article is a report about an amount. So is a later official statement about the same money.
- **A loss is a loss found.** It needs a court finding or a signed agreement. What a prosecutor claims is exposure.
- **Returned means cash received by the public body that lost money.** A fine or forfeiture paid to a treasury is a penalty. It is not money coming back.
- **A freeze is not a return.** Frozen assets stay frozen until a record shows a payment.
- **Unknown stays unknown.** An amount without a figure is counted as one unknown. It is never read as zero.
- **No sum across currencies.** Totals are kept for each currency. The file stores no exchange rate.
- **The balance.** Each loss found has a balance: what is owed minus the returns that settle it. What is owed is the loss, or the court order that restates it with interest. A case with no loss found has no balance. A loss has no balance when a figure is missing or in another currency. The balance is marked approximate when a source rounds a figure.
- **Shared money.** When a record says that part of an amount may be paid by another payment, the entry keeps that ceiling. The total then shows how much of it may be the same money.
- **Rulings.** An appeal is recorded on the amount it challenges. An overturned amount stops counting from the date of the ruling.
- **Replay.** The ledger can be read as of any day, so every figure shows when it became known.

## What the check found

The four checks that issue 6 asks for hold on the two cases.

| Check in issue 6                            | Result                                                                                                                                                                                          |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A repeated headline adds no loss            | By rule: the ledger never reads reports. Five published figures, from US$10.5 million to US$33 million, describe one loss found of US$10,500,055.35 and its interest                            |
| A freeze adds no cash returned              | From the freezing order of 30 March 2009 until the judgment, the São Paulo case shows nothing returned and no balance. The early returns sit on a later date in the file, as the limits explain |
| A later repayment updates the balance once  | The Petrobras balance goes from R$ 22,542,907.62 to zero on 25 November 2024. The fine paid on 17 December changes nothing                                                                      |
| No verified loss leaves the balance unknown | From the US resolution of 14 December 2023 until the agreement in Brazil, the Petrobras case has a headline of $98 million and no balance                                                       |

The first check depends on a person. Someone has to decide that two statements describe the same money, and the file cannot check that decision.

### The Petrobras case

- **Two official totals.** Annex III prints R$ 131,253,647.29, and the payment panel of the Comptroller General shows that amount as paid. The [notice](https://www.gov.br/cgu/pt-br/assuntos/noticias/2024/11/cgu-e-agu-assinam-acordo-de-leniencia-com-a-empresa-freepoint-commodities-llc), the [open data file](https://portaldatransparencia.gov.br/download-de-dados/acordos-leniencia) and the same panel, as the agreed value, say R$ 131,253,647.32. The three parts in Annex III add up to R$ 131,253,647.30. The file keeps the total printed in the Annex.
- **About a sixth of the money is damage.** The damage is 17.2% of the total. The forfeiture of the company’s gain is 36.4% and the fine is 46.4%. StAR records the whole amount as assets returned. One [headline](https://globalinvestigationsreview.com/news-and-features/investigators-guides/brazil/article/cgu-agu-fine-freepoint-over-petrobras-bribery-scheme) calls all of it a fine.
- **A choice about the forfeiture.** Annex III calls the R$ 47,791,702.54 a penalty of forfeiture and sends it to Petrobras. We enter it as returned, because the public body that lost money received it, and it settles no loss.
- **One payment, two entries.** The panel shows one payment of R$ 70,334,610.16 to Petrobras. Annex III says the parts are paid in proportion, so we enter the damage and the forfeiture as two amounts that add up to it.
- **The damage is a floor.** The agreement keeps the duty to repair the damage in full, so a later finding could be higher.
- **The same money in two countries.** The [US Department of Justice](https://www.justice.gov/archives/opa/pr/commodities-trading-company-agrees-pay-over-98m-resolve-foreign-bribery-case) announced over $98 million and more than $7.6 million for another US agency. The payment in Brazil is worth $22.7 million at the rate printed in Annex III, R$ 5.7707 to the dollar. The three headlines add up to about $129 million. The Department also said it would credit up to one third of its penalty against the payment in Brazil, and up to a quarter of its forfeiture against the other agency. So up to $30,304,454.17 of the US amounts is money already counted elsewhere. We did not trace how much was credited.
- **StAR gives a higher dollar figure.** StAR gives $24,233,492.15, which is 6.5% more than the amount at the rate in Annex III. We could not reproduce it.

### The São Paulo case

- **What the court found.** The Royal Court held that the Municipality was the victim of a fraud, that fifteen secret payments worth R$ 13,512,885.34 were made, and that thirteen of them could be traced into two accounts in Jersey. It gave the Municipality a proprietary claim to US$10,500,055.35. The Privy Council describes that sum as bribes. The courts do not use the word loss. We enter the sum as a loss found because the court held that it belongs to the Municipality.
- **Interest almost triples it.** The court then added compound interest of US$17,844,398.49, for a judgment of [US$28,344,453.84](https://www.jerseylaw.je/judgments/unreported/Pages/%5B2013%5DJRC019A.aspx). The balance is measured against that figure.
- **Five figures for one judgment.** On the day of the judgment one [article](https://g1.globo.com/sao-paulo/noticia/2012/11/justica-de-jersey-condena-empresas-devolver-dinheiro-desviado-em-sp.html) gave US$10.5 million, about US$22.5 million and up to US$32 million. It also gave US$22 million as frozen, which is a separate amount. A later [article](https://noticias.r7.com/sao-paulo/jersey-repassa-cerca-de-r-45-milhoes-de-maluf-para-a-prefeitura-de-sao-paulo-25052013/) gave US$28.3 million. In 2014 the state prosecutor’s office wrote of a right to US$33 million. We could not reproduce that last figure.
- **Both appeals were dismissed**, by the [Court of Appeal of Jersey](https://www.jerseylaw.je/judgments/unreported/Pages/%5B2013%5DJCA071.aspx) on 11 April 2013 and by the Privy Council on 3 August 2015. The companies had argued that only US$7,708,699.10 could be traced.
- **The loss found is 3.1% of the claim.** A [notice of 2020](https://mpsp.mp.br/w/a%C3%A7%C3%A3o-conjunta-do-mpsp-e-prefeitura-de-s%C3%A3o-paulo-garante-devolu%C3%A7%C3%A3o-de-dinheiro-desviado-por-maluf) from the prosecutor’s office cites two suits in Brazil that claim US$344 million for the wider scheme. The Jersey court ruled only on what it traced into two accounts.
- **The early returns.** A [notice of 2014](https://www.mpsp.mp.br/w/acordo-entre-mp-sp-e-deutsche-bank-garante-dep%C3%B3sito-de-r-46-8-milh%C3%B5es-em-conta-da-prefeitura-de-sp) says US$10 million from the Jersey action had been deposited by then, with US$23 million still to come. The notice of 2020 says part came back in 2013. A [notice of 2023](https://www.mpsp.mp.br/w/acordo-obtido-pelo-mpsp-permitir%C3%A1-recupera%C3%A7%C3%A3o-de-mais-de-r-220-mi-desviados-em-esquema) says more than 1 million pounds came back between 2010 and 2013. One article reports 1.45 million pounds on 24 May 2013. We enter the US$10 million, the one total with a figure and a date, and attach the other statements to it.
- **One return, two official figures.** The notice of 2020 says R$ 34.9 million was received. The notice of 2023 describes a return of 2020 as 8.4 million dollars. We treat them as the same money, because the year matches and the two figures imply R$ 4.155 to the dollar. That is our reading. Entered as two amounts, the return would count twice. We keep the figure in dollars, the currency of the judgment.
- **The balance is at least about US$9.9 million.** It is the judgment less the two returns. Both returns are rounded in their sources. Costs and interest after 16 November 2012 are not in it. The count in the notice of 2014 would leave about US$14.6 million after the return of 2020.
- **A news account differs from the official one.** One [article](https://g1.globo.com/sp/sao-paulo/noticia/2020/02/06/prefeitura-de-sp-recebe-de-volta-r-349-milhoes-do-dinheiro-desviado-por-maluf-para-jersey.ghtml) links the 2020 return to an order of Brazil’s Supreme Court and to an account of another company. The prosecutor’s notice links it to the Jersey action. The file follows the notice.
- **StAR shows no return.** The StAR record says no assets were returned. Its page shows a last update on 5 December 2023, after the notices of 2014 and 2020.
- **The case may be closing or closed.** The notice of 2023 reports an agreement of about R$ 223 million that would end the Jersey actions if a court approves it. We did not trace approval or payment, so the balance may be out of date.

### The StAR database

- The export has 595 records and 56 columns. No column holds a loss or a contract value, so StAR alone cannot give a balance.
- 228 records have a returned amount. In 18 of them one cell lists several amounts.
- Three amounts that are not round appear, to the cent, in more than one record: two in both ARW-719 and ARW-721, and one in ARW-31, ARW-84, ARW-544 and ARW-636. A sum over the export may count them more than once. We did not check those cases.

## How the quotes are checked

`scripts/cases-check.py` reads the file, opens each source and looks for the copied words. The file has 37 quotes from 18 sources.

| How the source was read                                                     | Quotes |
| --------------------------------------------------------------------------- | -----: |
| Downloaded by the script                                                    |     18 |
| Copy saved from a browser, because the site refuses scripts or needs clicks |     17 |
| Read by eye, because Annex III is a scanned image                           |      2 |

The saved copies are the Department of Justice release, the three notices of the prosecutor’s office and the payment panel of the Comptroller General. The panel says its figures are subject to review and are not proof of payment. The two quotes read by eye are confirmed in part by other sources: the StAR record repeats the three parts of Annex III, and the open data file repeats the fine and the sum of the other two.

## Limits

- Two cases, both from Brazil. They say nothing about how much is lost or recovered in any country.
- The file cannot stop an editor from entering one payment twice under two IDs. The rule is one amount for each sum of money at each stage, with every later statement about it as a report.
- The US amounts are recorded as ordered. We did not trace their payment.
- The São Paulo case follows one action in Jersey. Other recoveries in the wider scheme are left out, such as the settlements with banks in 2014 and the agreement of 29 July 2025. The [notice](https://www.mpsp.mp.br/w/acordo-garante-r-210-milhoes-de-indenizacao-ao-municipio-de-sao-paulo) about that agreement puts the total recovered at about US$160 million.
- The early returns sit on the date of the 2014 notice, because it gives no dates for the deposits.
- The budget of the avenue works, R$ 300 million, is entered as the contract value. The notice of 2014 gives it with no year.
- Filters for country, agency, sector, year and status exist as fields. With two cases, nothing was built on them.
- Corrections and overturned amounts do not occur in these two cases. The tests for an overturned loss and for a missing figure change a copy of the file.
- Plausible loss ranges and indirect costs, also asked for in issue 6, are not covered.

A case that would change these rules: a payment that a source reports as covering a loss and a fine without saying how much of each.

## Updating

- Run `python3 scripts/cases-check.py` to check the quotes the script can download and to compare the two StAR records with the export.
- Run `python3 scripts/cases-check.py DIRECTORY` to also check copies saved from a browser. Name each copy `KEY.txt`, where `KEY` is the source key in the file, such as `doj.txt`.
- The script stops with an error when a quote is missing or a StAR record has changed.
