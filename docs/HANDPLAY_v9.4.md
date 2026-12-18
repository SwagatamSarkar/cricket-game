# v9.4 Tuning: hand-play checklist

For Sego. Play Medium and Hard on the v9.4 branch build (Medium and Hard AI batting made harder; AI pace bowlers land more balls on a good length). The balance tool cannot judge feel: its test batter hits about 27% boundaries against everything, so only hand-play can confirm these changes. Fill in the Result column, then send it back; anything marked "no" or "unsure" becomes a tuning item.

Targets (five-over matches, AI batting): **Medium** about 8.5 an over, 17 to 19% boundaries, 4 to 5% sixes, a wicket every 8 to 9 balls. **Hard** about 9.5 to 10 an over, 20 to 22% boundaries, about 6% sixes.

Result key: yes / no / unsure, plus a note (over and ball, pace or spin).

## Medium, batting second (the AI bats first)
| # | What to look for | Result |
| --- | --- | --- |
| 1 | Spin overs: the AI scores about 6 to 7 an over against spin (it was 5), and still loses a wicket now and then. Over after over for 3 or 4 runs means still too weak. | |
| 2 | Whole innings: about 40 to 45 off 5 overs feels like a fair chase. Regularly under 35 or over 55: say which. | |
| 3 | Boundaries: about one ball in six goes for four or six. Do sixes feel too rare? (Expected still lowish.) | |

## Medium, bowling
| # | What to look for | Result |
| --- | --- | --- |
| 4 | Wickets: about one every 8 to 12 balls. Do the AI batters defend too much, or get out too easily? | |
| 5 | Good balls: does a tight line and length visibly slow scoring (good bowling must change momentum)? | |

## Hard
| # | What to look for | Result |
| --- | --- | --- |
| 6 | Run rate: clearly faster than Medium, about 10 an over. Fair, or impossible to stop? | |
| 7 | Wickets still possible with good bowling. Three overs of good balls and no wicket: say so. | |
| 8 | Batting against Hard bowling: should feel as before, except pace. Do pace bowlers feel more accurate? | |

## Pace against spin (his 2026-12-17 and 2026-12-18 notes)
| # | What to look for | Result |
| --- | --- | --- |
| 9 | Do fast bowlers land more balls in the good-length zone now, and is the gap in how easy they are to hit compared with spin smaller? (The one thing the tool cannot measure.) | |
| 10 | Is pace easier mainly on the phone? That would point to input (Tap Assist, swipe recognition) rather than the sim. | |

## Also send back
- Result lines and the boundary rate from the home record panel (most useful after about 120 balls).
- For anything off: the over and ball number, and whether it was pace or spin.
- To compare old and new in one browser, set `__cricket.dbg.v8off = { retune93: true }` in the console before starting a match (old AI batting numbers; it also switches the pace-length change off). `bowldisc` switches off only the pace-length change.

## Related open notes (not tuning)
- The innings card shows up several times while bowling (the code shows the innings splash only on ball 1: which card is it, the batter or bowler intro card?).
- A card with team names and venue at each over start while batting (screenshot, or which ball it follows).
