# What we tried

## Question

Does a model predict how each deputy votes on the floor of Brazil’s Chamber of Deputies better than simple counting? [Issue 5](https://github.com/Tokens4Humanity/taxdaq/issues/5) asks for a record of votes on taxes. A reader of that record may want to know which votes were expected and which were not. This test checks whether that needs a model.

Claude (`anthropic/claude-fable-5-2`) wrote and ran the test on 28 December 2026, with Python 3.11 and, for the model, scikit-learn 1.9.1. No human has verified it yet.

## Data

The Chamber’s [bulk files](https://dadosabertos.camara.leg.br/swagger/api.html#staticfile) for 2023 to 2026 hold 1,176 floor votes recorded by name, from 14 March 2023 to 21 December 2026. They hold 478,025 ballots, 469,531 of them a yes or a no.

The test set is the 173 votes of 2026 that have a yes or no ballot, with 72,188 such ballots. The Chamber files them under 109 proposition IDs, and one bill can have more than one ID. The other 916 ballots of 2026 are left out: abstentions, obstruction, the presiding deputy and one vote with no words. Of the 173 votes, 23 are on bills whose summary names a tax, under 13 proposition IDs.

Every guess uses three things only: the votes of earlier months, the deputy’s party on the day, and the orientations that the Government, the Opposition and the party leaders give for the vote itself. The files give no time for an orientation. We assume leaders give it when the vote opens. This is then a guess made as a vote opens, not days before.

## Experiments

The script downloads about 210 MB to `work/votes`. The intervals come from drawing the 109 proposition IDs again 2,000 times, because votes on one bill resemble each other.

| Approach                                                                     | How to repeat it                    | Ballots of 2026 guessed right | 95% interval | On tax bills | Decision                                   |
| ---------------------------------------------------------------------------- | ----------------------------------- | ----------------------------: | -----------: | -----------: | ------------------------------------------ |
| Always yes, the commonest ballot                                             | `python3 scripts/votes-forecast.py` |                         64.5% | 60.7 to 68.7 |        69.4% | The floor                                  |
| The Government’s orientation, or yes in the 36 votes where it gives none     | Same command                        |                         71.5% | 67.9 to 74.8 |        74.0% | Too coarse                                 |
| Counting rule, updated each month                                            | Same command                        |                         90.1% | 89.0 to 91.2 |        89.4% | Keep                                       |
| The rest of the deputy’s party on the same vote, with a tie counted as wrong | Same command                        |                         89.5% | 88.2 to 90.8 |        90.7% | Not a forecast, because it uses the result |
| Logistic regression per deputy, refitted each month                          | Add `--model`                       |                         90.0% | 88.7 to 91.1 |        90.4% | No gain                                    |

The counting rule keeps, for each deputy and each label that gives orientations, how often the deputy voted on the label’s side. For a new vote it takes the label whose record is farthest from half and votes with it, or against it when the record is below half. A label needs 60 earlier ballots from the deputy. Below that, the rule uses the same counts for the deputy’s party, with at least 200 ballots. These limits were our first choice. Others change the result: 20 and 50 give 90.4%, and 200 and 1,000 give 86.3%.

The model sees the same orientations on the same monthly schedule. A deputy with fewer than 100 earlier ballots, or with ballots on one side only, gets the counting rule instead. The deputy’s own model guesses 96.9% of the ballots. The model minus the counting rule is between −1.0 and 0.7 percentage points.

## Recommendation

- **A logistic regression per deputy did not beat counting.** Counting runs in ten seconds and can be explained in one paragraph. Start there.
- **The counting rule misses about one ballot in ten.** It does as well as knowing how the rest of the deputy’s party voted. The missed ballots are the ones a reader may want to see.
- **Read counts from the count columns.** They equal the ballots in 1,174 of the 1,176 votes. The other two have ballots with no word. The description of a vote can state another count. Of 1,169 descriptions with a count, two differ from the columns: [`2345378-38`](https://dadosabertos.camara.leg.br/api/v2/votacoes/2345378-38) and [`2399598-70`](https://dadosabertos.camara.leg.br/api/v2/votacoes/2399598-70).
- **Bloc labels are cut short in the files**, for example `Bl UniPpFdrPsdbCid...`. The script does not try to say which bench a deputy belongs to. The counts find which labels each deputy follows.

What this test cannot say:

- Only one kind of model was tested, and it was not tuned.
- It covers one chamber and one test year, and 2026 is an election year in Brazil.
- The tax result rests on 23 votes under 13 proposition IDs, chosen by three words in the bill summary. It has no interval.
- It does not test a forecast made before the leaders speak. That would need facts about the bill, such as its author and subject, and it would justify a new test.

A model would be worth another look if it beat the counting rule by more than one percentage point on a later year.
