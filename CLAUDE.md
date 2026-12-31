# Working on this repo

Two logs on one site: a daily calorie and protein tracker, and a training log run
against a plan. The targets are **2,800 kcal** and **160–180 g protein**, then
**2,500 kcal with protein at 180** from January 18, 2027 until the scale reads
175–178, the end of May at the latest.

**You are the only thing that writes to the log.** The website is a read-only
dashboard with no add button, no browser storage and no way to save anything, on
purpose. Don't add one back.

This file holds the rules. The reasoning and the history of every plan change are
in `docs/training-plan.md`: Section 10 for the last stretch, Section 11 for the
next block. When a plan changes, write the why there and change the rule here in
place. Don't stack a correction under an old paragraph. The longer version of this
file is in git, before December 21, 2026.

## Say when an idea is a bad one

If the owner proposes something that would cost a goal or a joint, say so plainly
before doing anything, with the reason and the log entry behind it, and offer the
version that works. He still decides, and a call made against the advice is
recorded as one.

## How it works

```
you edit data/  →  commit  →  push to main  →  Actions rebuilds  →  site shows it
```

A static export on GitHub Pages, `https://soldoutbudokan.github.io/Health/`, built
by `.github/workflows/deploy.yml`. Allow a minute or two.

- **Commit straight to `main`**, even if a session starts you on a branch. Pages
  builds from `main` and nothing else. A code change that wants a second look is
  the exception, and rare.
- **The repo and the log are public**, by choice. Don't write anything into
  `data/` that shouldn't be world-readable.
- "Today" on every page is the build's date, in `America/Toronto` (`TZ` in the
  workflow).

## The jobs you'll usually be asked to do

> "I had a chicken shawarma plate from the place on Bloor and two coffees"

Work out the macros, append rows to `data/log.csv`, commit, push, and say what you
assumed.

> "Bench 2 sets of 5 at 155 and 135, cable row 2×5 at 130. Wiped out."

One row per **set** in `data/workouts.csv`, one row per session in
`data/sessions.csv`. Work out which planned day it was and say so.

> "Weighed in at 187.6, slept 11 to 7:15, waist 34.5"

A row in `data/checkins.csv`. An evening routine asks whether anything needs
logging; same jobs.

> "What's today's workout?"

Through January 3, 2027, read the row in `data/last-stretch.csv` and, where the day
has one, its entry in `src/data/lastStretchDays.ts`. From January 4, `blockDays()`
gives the day and `LOADS` and the last logged sets give the weights. If the last
session of that type wasn't clean, the weight repeats.

## `data/log.csv`: one row per thing eaten

```
id,date,meal,food,variant,brand,serving,servings,calories,
protein_g,carbs_g,fat_g,fiber_g,sugar_g,sodium_mg,source,logged_at
```

| Column | Notes |
|---|---|
| `id` | any unique string |
| `date` | `YYYY-MM-DD`, **local**. A row without a valid date is dropped at build |
| `meal` | `breakfast` \| `lunch` \| `dinner` \| `snack` |
| `serving` | what one serving *is*, e.g. `1 bowl (1/6 recipe)` |
| `servings` | multiplier. Macros are **per serving**: half a portion is `0.5`, don't halve the macros |
| `fiber_g`, `sugar_g`, `sodium_mg` | blank means *not recorded*, not zero |
| `source` | `recipe` \| `packaged` \| `staple` \| `usda` \| `off` \| `claude` \| `custom` |

Quote any field with a comma and double any internal quote. This goes for every CSV
here.

`data/goals.json` holds the targets. `calories` is the standing goal and
`calorieSpans` holds dated exceptions (`start` and `end` inclusive, `calories`,
`note`). Change the goal for a stretch with a span, never by editing `calories`,
which would regrade every day in the file. **On January 18 add the cut's span**:
2,500, ending May 31 at the latest.

### Before inventing a food, check the catalog

`src/data/`: `recipes.ts`, `staples.ts` (staples and packaged goods), `pantry.ts`
(the Toronto catered plate), `restaurants.ts`.

```bash
grep -n -i -A6 'chilli' src/data/recipes.ts
grep -n 'id: "' src/data/*.ts
```

Copy the entry's macros verbatim and use `servings` for the portion.

### Food rules

- **Say where a number came from.** Every catalog entry has a `note` saying whether
  it is a label, a USDA row or an estimate. An estimate states its band and what
  drives it, e.g. "call it 550–900 kcal; the mayo is the unknown".
- **Check the arithmetic.** Protein × 4 + carbs × 4 + fat × 9 lands within about
  10% of the calories. Fibre counts inside carbs. Alcohol is the exception, 7 kcal
  a gram: the `note` states the grams and the sum adds them back.
- **Sodium goes on every log row**, from the label, the catalog, or an estimate with
  its band stated.
- **Leave a value blank rather than inventing one.** Still blank on purpose:
  `recipe-chicken-stock`, `recipe-paneer-bhurji` and
  `recipe-parmesan-roasted-potatoes`, which salt to taste, and the staples cooked
  and salted at home (rice, oats, eggs, almonds, olive oil).

## The training files

Different grains, different files. Don't merge them.

### `data/workouts.csv`: one row per set

```
id,date,session,exercise,kind,set_index,reps,weight_lbs,duration_min,rpe,distance_km,avg_hr_bpm,level,note,source
```

| Column | Notes |
|---|---|
| `session` | a session type, below. Blank only for imported reference points |
| `exercise` | free text. Aliases fold in `canonical()` in `src/lib/training.ts`; add one there rather than renaming history. A next-block lift goes under a name in its `LOADS` or `PRESS_TOOLS` `log`, or its card never moves |
| `kind` | `warmup` \| `jump` \| `compound` \| `isolation` \| `core` \| `mobility` \| `cardio` \| `finisher`. The sled is `warmup` at the start and `finisher` at the end. A run, a ride or an interval is `cardio` |
| `set_index` | 1, 2, 3… within the exercise |
| `reps`, `weight_lbs`, `duration_min`, `distance_km`, `avg_hr_bpm`, `level` | any may be blank. The last three are for cardio. `level` is a bike's resistance or a treadmill's incline in percent. Speed is distance over time, so turn a treadmill's mph into km. Names: `Bike`, `House bike` (BC), `Elliptical`, `Incline walk`, `Bike intervals`, `House bike intervals`, `House bike threshold` (BC's steady-hard ride), `Easy run`, `Treadmill run` |
| `source` | `logged` \| `sheet` (the old spreadsheet) \| `handoff` (a baseline from the plan) |

**One row per set, never an average**: "155 and 135" is two rows. **File order is
session order.** The cable fly is logged as both handles together.

### `data/sessions.csv`: one row per session

```
date,session,duration_min,fatigue,sweat,bodyweight_lbs,deload,flags,note
```

`fatigue` 1–5, `sweat` `low`/`normal`/`high`, `deload` `yes` or blank, `flags`
semicolon-separated (`lower-back;wrist`). All optional; record how it felt when told.

**Session types.**

| Type | What it is |
|---|---|
| `full-body` | the heavy day, from December 29, 2026 |
| `chest-arms` | Thursday's chest and arms, and the pushups and rows at the house in BC |
| `paused-press` | Saturday's paused press and arms |
| `jumps` | either jump session. The knees block's sets go in it |
| `intervals`, `zone-2`, `run` | cardio. The hips block's sets go in `zone-2` |
| `heavy-lower`, `light-lower`, `heavy-upper`, `light-upper` | the 2026 lifting days |
| `daily`, `stretch`, `off-a`, `off-b` | retired home sessions, kept so history grades |
| `basketball`, `conditioning`, `other` | anything else |

A visit that holds several is one row for each: a full Thursday is `chest-arms`,
`jumps` and `intervals`, and a Sunday with a run is `run` and `zone-2`. Through
January 3 a ride planned as `conditioning` ticks under any cardio type. Only the
2026 types have a `src/data/program.ts` entry, so only they get a plan comparison.

### `data/breaks.csv`: one row per stretch of not training

```
start,end,kind,label,deload,note
```

`kind` is `travel` \| `illness` \| `deload` \| `other`. Travel and illness also
shade the food charts, so a trip that counted as a deload stays `travel` with
`deload` set to `yes`. `lastDeload()` reads that flag and the one in
`sessions.csv`.

### `data/checkins.csv`: one row per morning

```
date,bodyweight_lbs,sleep_start,sleep_end,systolic_mmhg,diastolic_mmhg,resting_hr_bpm,waist_in,chest_in,note
```

Local 24-hour clock, `sleep_start` the night before. Everything but `date` may be
blank. Waist at the navel once a week, chest at the nipple line once a month. A
skipped workout has no session, so its reason goes in this note.

The parsers are positional and `note` stays near the end. A new column goes in
ahead of it, with a blank field added to every older row.

`data/training-goals.json` holds the 2026 goals, baselines and January projection.

## The last stretch: `data/last-stretch.csv`, to January 3, 2027

Rendered at `/last-stretch`. One row a day: `session` (a session type or `rest`),
`phase`, `deload`, `optional`, planned top-set and back-off weights, `milestone`,
`note`. A blank weight means no such lift that day. The lifting goals closed:
pullups 10 on October 25, squat 225 × 5 on December 9, trap bar 300 × 5 on
December 14. What's left is buffer.

- The plan file never records what happened. Rewrite future rows, never past ones,
  and say in the commit what moved and why.
- When a session stalls or is skipped, the weight repeats and later rows slide.
- A `full-body`, `conditioning` or `other` day is written out in `DAY_PLANS` in
  `src/data/lastStretchDays.ts`. Change it in the same commit as its row. The note
  prints above that list, so it says only what the list doesn't. `big` heads the tile
  and the opened day in two or three words, "Ride 45".
- Ticks come from `sessions.csv`. Nothing on the page is clickable to save.
- A tile keeps its session's colour from the plan to the log. A missed day says so in a
  word, with no red cross. An optional day counts only when it was done.
- The stretch ends January 3, whatever the bench is doing. The daily routine came
  off on December 15; don't put it back unasked.
- BC, December 24 to about January 10: the bike every day from December 28 while the
  right wrist rests, about eight hours a week with two hard rides (Section 10), and
  one gym day a week for the legs only (`HL`). No press, pullups, dips, trap bar,
  pushups, rows or curls until the physio clears the wrist. The house has no
  headroom, so pogo hops are the only jump.

## The next block: `src/data/nextBlock.ts`, January 4 to June 27, 2027

Rendered at `/next-block`. Cardio comes first: resting heart rate, the cut and the
run outrank the lifts, and a stalled press doesn't end the cut. The owner's calls
below stand until he changes them.

**The week.** Monday heavy full body, fed. Wednesday Zone 2, which floats to any
free weekday. Thursday short jumps, chest and arms, intervals. Saturday jumps,
paused press and arms, knees. Sunday Zone 2 with the run first, then hips.

- Five sessions a week at most, no run of days over three, and never the heavy day
  on the fasted weekend.
- The day after the heavy day is Zone 2 or rest: no press, no jumps, no run.
- A day between chest days. Jumps first, never the day after intervals or the heavy
  day.
- **No gym session past 70 minutes.** Add up the minutes before putting anything on
  a gym day. Sunday's easy cardio is the exception.
- Deload weeks start February 22, April 5, May 17 and June 21: 10–15% off, no
  intervals. Claude placed them, so they are the owner's to move.

**The lifts.**

- Every press is on an incline of about 30°, never past 45°, on the bar, the machine
  or dumbbells, each with its own numbers. No flat press, conversion between tools
  or 225 goal unasked. Change `PRESS_START` in the commit that logs the session that
  moved it.
- The trap bar is one easy set of 5 at 240, no belt, last, after 150 × 5. It stops at
  the first rep that changes shape, stays out when the back isn't quiet, and comes
  out for good if the back flags at 240 or under. Never step it.
- No Smith squat. The split squat carries the legs: 45 a hand for 6, reps first, then
  +5 a hand and back to 6 when both sets reach 8 clean on both legs. A leg press is on
  trial.
- Chest work is about 11 hard sets a week. Forearm work waits for the right wrist.
- Thursday and Saturday go by station: the row, the cable stack, then the dumbbells. A
  pair is two different muscles, so never the Y raise beside the lateral raise.
- Pullups, dips, Y raise, leg curl and weighted jumps hold. Don't progress them.
- Left out on purpose: the trunk block (turned down again on December 21), direct ab
  work, the Copenhagen plank, the overhead hold, pancakes in the warmup, drop jumps,
  trap bar jumps, a cable external rotation, the suitcase carry. Don't add one unasked.

**The cardio, which the calendar dates.**

- Intervals: 4 × 3 minutes in January, 4 × 4 from February.
- Sunday's Zone 2: 60 minutes, 75 in Block 2, 90 from Block 3. The others hold.
- Sunday's run is `RUN_WALK`, 20 minutes on February 7 to 50 on June 6. **No run goes
  more than 10% past the longest of the past 30 days.** A sore shin, Achilles or knee
  repeats a row and slides the rest; hard breathing doesn't.
- Wednesday adds a second run from March 3, 15 minutes and then 20, if February left
  no joint sore. It is on a treadmill at 1%, at `RUN_SPEED`: 5.2 mph, then 5.3, 5.5 and
  5.6 by block. The race is the Toronto Waterfront half, October 17, 2027, in about 2
  hours, which is 6.6 mph at 1%.
- Every cardio card carries a pace challenge, `challengeFor()` in
  `src/lib/cardioChallenge.ts`: 1% faster at the same level on the same machine, the
  next level at 5%. On easy days it counts only if he can still talk. None in a
  deload week or the day after BC's gym day. It needs the level, distance and time of
  every ride, so ask for whichever is missing.

**The dunk.** He can't get to a hoop downtown, so the gym wall stands in for one: a rim
is at 3.05 m and a dunk starts at 3.20 m. First try at 3.20 m Saturday, May 22, second
June 26. A hoop is one trip, once he can touch it, so never plan a session around one.
Standing and approach jumps are filmed on the four deload Saturdays only; don't ask for
more. A result goes in `JUMP_TESTS` as a date, a kind, and the height touched or the air
time. His standing reach is about 2.5 m, measured December 22, 2026 (`DUNK.reachM`), so
a dunk needs a jump of about 28 in.

**The page.**

- `blockDays()` draws the calendar from `NORMAL_WEEK`, `BC_WEEK`, `DAY_OVERRIDES` and
  `BLOCK_PHASES`. Never write a row a day, or a weight on a day: each card prints its
  lift's own rule.
- `BC_ENDS` and the BC row in `data/breaks.csv` move together.
- `LOADS` has one entry a lift: start, basis, rule. When a trial finds a real number,
  change the start. A guess is marked `guess`, there and in `PRESS_TOOLS`: take the mark
  out in the commit that logs the first real set.
- A deload card prints one weight the plates or pins can make, from `deloadOf()` and
  the lift's `kit`, and those sets don't count as its last ones the week after.
- A new lift needs a stick figure under its `LoadId` in `src/data/exerciseAnims/`,
  every limb the same length in each frame.
- A day fills when any session is logged on it, and a passed empty day fades. It is
  never a red miss.
- The tiles in "The week" are `<details>` so the snapshot keeps them. No second week
  diagram: the short weeks are a fold under Reference.
- The header has three boxes, resting heart rate, the dunk and the incline press
  bests, sharing the full width, then the season on one chart. `blockSeason()` draws
  that from the plan's dates, so it needs no edit. A box or a goal prints a number once
  there is one, never a dash. Resting heart rate there is the mean of the past seven
  days' readings, or the last reading with its date when the week has none.
- An opened day leads with the weight to load, and the press comes first on its own
  line of three tools. Only the block today is in, or the first one before January 4,
  starts open. A folded block says its `gist` until it starts, then its count.

**Not built.** The new sessions have no `program.ts` entries. The leg press,
pushdown, reverse curl, wrist curl and dumbbell press starts are guesses.

## Kit facts

- The trap bar weighs 60 lb and takes one 45, 35, 25 and 10 a side, sometimes a 5
  and a pair of 2.5s. 260 and 265 can't be made. Check a new number against
  `perSide()`. `TRAP_BAR_RAMPS` in `src/lib/lastStretch.ts` holds a warmup per top
  weight, and `TrapBarSetup` the checklist, whose wording is the owner's.
- The leg curl, cable row and pulldown stacks move in 10s. `120×6` stands in for
  125 × 5.
- The curl and fly stack reads per hand, 2.5 and then up in 5s, with two 1.5 lb
  add-ons: 17.5, 19, 20.5, 22.5. 20 can't be set.

## Hypermobility shapes the program

No hard lockouts, no passive stretching, a deload every 4–5 weeks. The rest is
`HYPERMOBILITY_RULES` in `program.ts` and `HYPERMOBILITY` in `nextBlock.ts`. Don't
relax one because a session would score better.

`src/data/program.ts` is the 2026 plan that `comparePlan()` grades against. **Don't
edit it to make a session look compliant**; log what happened and let the page
report the gap. If it disagrees with `docs/training-plan.md`, the document wins.

## Notes

One paragraph, four sentences rather than ten, in every CSV and catalog entry. Write
like a person keeping a diary: a sore back, a big brunch, a flight. Say what the
numbers can't. Don't restate the columns, rank the day, shout in capitals or write
"reads as X rather than Y". Record a correction rather than quietly overwriting.
Longer reasoning goes in `docs/training-plan.md`.

## The dashboard and the look

- **One selected day, two columns**: food left, training right, both showing only
  what was logged that day. An empty day is empty. Only `/last-stretch` and
  `/next-block` schedule; never put a planned session anywhere else.
- The board across the top is the selected day, with the week strip. Under it are the
  tiles, the meals and the trend charts on the left, and the 2027 goals, the
  calendar, bodyweight and sleep on the right. On a phone the calendar stays above the
  meals, the charts and bodyweight below them, then training, the goals and sleep last.
- The two columns end level on every day: the charts and the calendar's rows stretch
  (`.grows`), so a chart there is drawn in shares of its height, never in pixels.
- The calendar prints each week's two averages after its Sunday, underlined green or
  red, and folds everything older than eight weeks. Picking a day in the fold names it
  on the fold's line and doesn't open it.
- The trend charts draw 30 to 36 days a bar each and weekly averages before that
  (`recentByDay()`), averaged as the calendar averages a week. They share one card and
  one line across all four, so a drag reads the same day in every row (`useScrub()`).
- A logged session is compared with its plan in one place, `planCompare.ts`, for Today
  and `/last-stretch` alike, and shows as one table: planned, then done.
- A finished phase on `/last-stretch` starts folded to a mark a day, and so does
  everything under "Reference" on `/next-block`. A day on either opens under its own
  week (`useDrawer()`).
- The goals chart (`goalTrends()`) shows resting heart rate, each week's longest run,
  the incline press by tool and the approach jump, plotted from a goal's second
  reading and printed as a line of text before that. It is computed on the server so
  the plan's data stays out of the dashboard's bundle. A goal goes by one name on every
  page.
- The 2026 lifts are on `/training`: what was lifted on one card, the estimated single
  on another, so an estimate never sits on the scale the goals are read from. Light days
  don't feed the estimate.
- The strip of seven days counts lifting and deloads against the two plans
  (`planMarks()`), never against a fixed four a week.
- Bodyweight draws the 7-day average, with each morning as a faint dot and 175–178
  shaded.
- Sleep draws each night as a bar from bed to waking, in weekly averages and then a
  night each on the food charts' days. It is ink, since every hue on the page belongs to
  a food or a session, and it has no target.
- Meals stay where they are on the phone.
- **Averages divide by logged days**, not calendar days. The 7-day tiles, the
  calendar's weeks and the on-target figures leave out the unfinished build day, and
  the on-target ones leave out diet breaks too.
- **Protein is a band.** 160 g closes the ring and more runs as a green second lap,
  never red. Don't rescale it, and don't adjust data to sit inside the band.
- **Dates are local, never UTC.** Use `toDateKey()`, not `toISOString()`.
- The nav shows Today, Next Block (2027) and Last Stretch (2026). History, Foods,
  Training and Program build but aren't linked; leave them out of the nav. They follow
  Last Stretch's pattern: what the page is and its figures on the board, cards on the
  floor, and long lists in folds. History's range drives every average, chart and
  month on it, and no average counts the build day. A day on History links to that day
  on Today, `/#2026-12-11`, and the nav's Today always goes back to the build day.
- Two-part time axes name both parts and break the baseline between them. The lift
  charts narrow January to July, since two numbers and a layoff is all they hold.
- **The site opens light**, whatever the phone or laptop is set to, at the owner's word
  on December 22, 2026. Dark is only the button in the bar. Don't add a
  `prefers-color-scheme` rule. Light is light all the way up, on Next Block too: the bar,
  the board, the scoreboard and an opened day, so no dark panels in it. The navy
  scoreboard he picked on November 4 is Next Block's dark mode.
- The skin is Iron (`src/app/iron.css`) everywhere but `/next-block`, which wears
  `.arena` (`arena.css`). A restyle changes surfaces and type, never content or what a
  colour means. No text under 12px, and text from the data prints through `typeset()`.
- No sports puns on `/next-block`.

**Tried and removed. Don't bring back unasked:** a calories-burned estimate, a
wattage estimate, tonnage charts, a "latest session" card, browser storage and gist
sync, API routes (`output: "export"` fails the build on one). The estimated single on
`/training`, with its 3RM and 5RM beside it, is the one estimate allowed, and nothing
estimated feeds a goal's grade.

**Don't invent units.** The old spreadsheet mixes pounds with machine pin numbers,
so it is shown verbatim on `/program` and nothing computes on it.

## Checks

```bash
npx tsc --noEmit
npm run build          # writes out/; also lints
```

- `src/lib/logFile.ts` and `trainingFile.ts` use `node:fs`: server components only.
- If you touched `src/data/`, re-check the arithmetic and that no `fiber` exceeds its
  `carbs`.
- `docs/spreadsheet/*.csv` are derived from `docs/irl-cdtw.xlsx`. Regenerate them,
  don't hand-edit.
- `npm run snapshot` folds the site into one offline file, `snapshot.html`
  (gitignored). Every deploy uploads one too, for when Pages is down. It carries the
  fonts, strips the JavaScript and recomputes nothing; keep it that way.
- If the build passed and the Pages publish timed out, re-run the workflow. Raising
  the timeout in `deploy.yml` does nothing: the action caps it at ten minutes.

## Git identity

All commits are authored as
`soldoutbudokan <68517314+soldoutbudokan@users.noreply.github.com>`, never as
Claude. A SessionStart hook sets this, but verify before your first commit:

```bash
git config --global user.name 'soldoutbudokan'
git config --global user.email '68517314+soldoutbudokan@users.noreply.github.com'
```

If a commit already went out wrong, `git commit --amend --reset-author --no-edit`.
No `Co-Authored-By: Claude`, `Claude-Session:` or "Generated with Claude Code" lines
in commits or PR bodies.
