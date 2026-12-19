# Working on this repo

Two logs on one site: a daily calorie and protein tracker targeting **2,800 kcal**
(**3,200** from November 11 to December 16, 2026) and **160–180 g protein**, and a lifting log run against a training program with a
**December 31st, 2026** deadline.

**You are the only thing that writes to the log.** The website is a read-only
dashboard. It has no add button, no browser storage, and no way to save anything —
that is deliberate, not an oversight. Don't add one back.

## Say when an idea is a bad one

Asked for on November 28, 2026. If the owner proposes something that would cost
a goal or a joint, say so plainly before doing anything, with the reason and the
log entry behind it, and offer the version that works. Don't go along with it to
be agreeable. He still decides, and a call made against the advice gets recorded
as one, the way the trunk block was.

## How it works

```
you edit data/log.csv  →  commit  →  push  →  Actions rebuilds  →  site shows it
```

The site is a static export on GitHub Pages at
`https://soldoutbudokan.github.io/Health/`. A push to `main` triggers
`.github/workflows/deploy.yml`, which builds and publishes; allow a minute or two.

**Commit log entries straight to `main`.** Standing instruction as of August 12,
2026. There is one writer and one file, so a feature branch buys no review and
costs a merge — and worse, it means the number you just logged isn't on the site,
because Pages builds from `main` and nothing else. If a session starts you on a
branch, land the work on `main` anyway. Code changes big enough to want a second
look are the exception, and they're rare here.

**The repo is public, and so is the log.** That is a deliberate choice, not an
oversight — putting a login in front of the site turned out to cost either a
domain purchase (Cloudflare Access requires a domain on your own account and
cannot protect a `*.pages.dev` URL), $20/month (Vercel cannot protect a
production domain below Pro), or moving the data into Firestore. Public was
judged the better trade for a calorie log. Don't write anything into
`data/log.csv` that shouldn't be world-readable, and don't assume it's private
because it's "just" a food log.

## The two jobs you'll usually be asked to do

> "I had a chicken shawarma plate from the place on Bloor and two coffees"

Work out the macros, append rows to `data/log.csv`, commit, push, and say what you
assumed. A push takes a minute or two to appear on the site.

> "Bench 2 sets of 5 at 155 and 135, cable row 2×5 at 130, dips 1×7. Wiped out."

Append one row per **set** to `data/workouts.csv` and one row for the session to
`data/sessions.csv`. Work out which program day it was (`src/data/program.ts`) and
say so; the site checks the session against that day automatically, so getting the
`session` column right is what makes the comparison mean anything.

There's also a routine that asks each evening whether anything needs logging. Same
jobs, just prompted rather than volunteered.

## `data/log.csv`

One row per thing eaten. Columns, in order:

```
id,date,meal,food,variant,brand,serving,servings,calories,
protein_g,carbs_g,fat_g,fiber_g,sugar_g,sodium_mg,source,logged_at
```

| Column | Notes |
|---|---|
| `id` | any unique string — `uuidgen` is fine |
| `date` | `YYYY-MM-DD`, **local** calendar date. A row without a valid date is dropped at build. |
| `meal` | `breakfast` \| `lunch` \| `dinner` \| `snack` |
| `serving` | what one serving *is*, e.g. `1 bowl (1/6 recipe)` |
| `servings` | multiplier. Macros are **per serving** — half a portion is `0.5`, don't halve the macros |
| `fiber_g`, `sugar_g`, `sodium_mg` | may be blank. Blank means *not recorded*, which is not the same as zero |
| `source` | `recipe` \| `packaged` \| `staple` \| `usda` \| `off` \| `claude` \| `custom` |

Quote any field containing a comma and double any internal quote (`"Chicken Curry, curry only"`).
Plenty of food names contain commas, so this matters.

`data/goals.json` holds the targets. Edit it if asked; there's no UI for it.
`calories` is the standing goal; `calorieSpans` holds dated exceptions, each a
`start`, an `end` (both inclusive) and a `calories`, plus a `note` nothing reads.
The first went in on November 11, 2026: 3,200 for the deadlift, the extra 400 kcal meant as carbs, protein unchanged.
It was to run through December 31; the owner ended it on December 16, the
goal closed and recovered, so 2,800 grades from December 17. Every day and
chart reads its own goal through `goalsOn()` in `src/lib/nutrition.ts`, and a
week or a 7-day average the mean of its days' goals (`goalsOver()`), so a span
grades its own dates and leaves the rest alone. Raise or lower the goal for a
stretch with a span, not by editing `calories`, which would regrade every day
in the file.

## The training files

Four grains, four files. Don't merge them — sets, sessions, layoffs and morning
check-ins are genuinely different things and each is queried on its own.

### `data/workouts.csv` — one row per *set*

```
id,date,session,exercise,kind,set_index,reps,weight_lbs,duration_min,rpe,note,source
```

| Column | Notes |
|---|---|
| `session` | `heavy-lower` \| `light-lower` \| `heavy-upper` \| `light-upper` \| `off-a` \| `off-b` \| `stretch` \| `daily` \| `full-body` \| `basketball` \| `conditioning` \| `other`. The last four have no `program.ts` entry on purpose, so they draw no plan comparison and read as deviations. `full-body` is nonetheless counted in `GYM_SESSIONS` — whether a session draws a plan comparison and whether it was a lifting day are different questions. **Blank** for imported reference points that belong to no session |
| `exercise` | free text; aliases are folded in `src/lib/training.ts` (`canonical`), so "Pull ups" and "Pullups" match. Add an alias there rather than renaming history |
| `kind` | `warmup` \| `jump` \| `compound` \| `isolation` \| `core` \| `mobility` \| `finisher`. Drives how the session card groups things — the sled is `warmup` at the start and `finisher` at the end. The cable fly is a one-set `finisher` from October 25, 2026, by request; earlier fly rows stay `isolation` |
| `set_index` | 1, 2, 3… within that exercise |
| `reps`, `weight_lbs`, `duration_min` | any may be blank. Bodyweight work has reps and no weight; the sled has duration and neither |
| `source` | `logged` (it happened and was recorded) \| `sheet` (from the old spreadsheet) \| `handoff` (a baseline stated in the training plan) |

**One row per set, never a rolled-up average.** "2 sets of 5 at 155 and 135" is two
rows. The set that *differs* is the whole point — 155 is a top set and 135 is a
back-off set, and progression keys on the first number.

**File order is session order.** The session card renders in it, so append sets in
the order they were performed.

### `data/sessions.csv` — one row per *session*

```
date,session,duration_min,fatigue,sweat,bodyweight_lbs,deload,flags,note
```

`fatigue` is 1–5 (5 = exhausted), `sweat` is `low`/`normal`/`high`, `deload` is
`yes` or blank, `flags` is semicolon-separated joint or soreness tags such as
`front-shoulder`. All optional. This is where the subjective half lives — record it,
because a bench that dropped 10 lbs on a day flagged *exhausted, sweating heavily*
is a recovery story, not a strength story.

### `data/breaks.csv` — one row per stretch of *not training*

```
start,end,kind,label,note
```

`kind` is `travel` \| `illness` \| `deload` \| `other`. These shade the charts and
explain gaps. Without them a six-week hole reads as "stopped tracking" rather than
"was in Japan".

The Sep 4–13 BC trip counts as the first deload but stays `kind: travel`.
`dietBreaks()` shades only travel and illness on the food charts, so flipping it
would un-shade a real stretch away from the kitchen. The deload flag lives on that
trip's off-day sessions, which is where `weeksSinceDeload()` reads it.

### `data/checkins.csv` — one row per *morning check-in*

```
date,bodyweight_lbs,sleep_start,sleep_end,systolic_mmhg,diastolic_mmhg,resting_hr_bpm,note
```

Bodyweight and sleep belong to a morning, not to a training session — rest days
have mornings too, so this is its own file rather than a phantom `other` row in
`sessions.csv`. Sleep times are the **local 24-hour clock**, `sleep_start` being
the night before (`23:00,07:15` is an 8¼-hour night; the code handles the
midnight crossing). Everything but `date` may be blank — blank means not
recorded. When a weigh-in or a night's sleep gets mentioned ("weighed in at
187.6", "slept 11 to 7:15"), append a row here; the dashboard shows it on its
own day, alongside that day's session.

`systolic_mmhg`, `diastolic_mmhg` and `resting_hr_bpm` are a resting blood
pressure and heart rate, added September 5, 2026 when the first reading in a
long time came in (114/72, 60). They are morning measurements like the other
two, so they live here. The only earlier reading is the old spreadsheet's
undated 119/80 and 64 in `docs/spreadsheet/vitals.csv`, which nothing renders.
Blood pressure shows only as a pair. The parser is positional and `note` stays
last, so the three columns went in ahead of it and every older row was given
three blank fields — don't tack a new column on after the note to save the
migration.

`data/training-goals.json` holds the six goals, the August baselines, the December
targets and the January projection table. The projection is kept deliberately: the
distance between it and reality is the layoff.
## THE LAST STRETCH — `data/last-stretch.csv`

The calendar from September 7, 2026 to the day the trap bar reaches 300 × 5, the
Smith squat 225 × 5 and the pullups 10, on the line where every session goes well,
then buffer to January 3, 2027.
Rendered at `/last-stretch`. Asked for on September 7, 2026; the reasoning is
Section 10 of `docs/training-plan.md`. One row per day:

```
date,session,phase,deload,optional,trap_bar,trap_bar_backoff,squat,squat_backoff,
split_squat,leg_curl,weighted_jumps,bench,bench_backoff,pullups,cable_row,
lat_pulldown,curl,curl_backup,y_raise,cable_fly,dips,milestone,note
```

| Column | Notes |
|---|---|
| `session` | a `sessions.csv` session type, or `rest` |
| `phase` | `break` \| `return` \| `trip` \| `block-1` \| `deload` \| `block-2` \| `contingency` |
| `trap_bar`, `squat`, `leg_curl`, `bench` | planned top-set lbs. Blank means no such lift that day, never zero. `trap_bar`, `leg_curl`, `cable_row` and `lat_pulldown` may also carry reps, `120×6`; see below |
| `trap_bar_backoff`, `squat_backoff`, `bench_backoff` | planned back-off lbs. Blank means every set at the top weight. The lower two were added September 29, 2026; see below |
| `split_squat` | the Bulgarian split squat, lbs **a hand**, light lower days from December 5, 2026, where it replaced the Smith squat; those rows leave `squat` blank. Added November 14, 2026, after `squat_backoff`; blank before |
| `weighted_jumps` | lbs **per dumbbell**, light lower days only, added September 19, 2026. Blank on the heavy days, whose jumps are bodyweight by prescription, and blank before October 3 |
| `pullups` | free text: `2×5`, `test (9)`, `2×4 easy, optional` |
| `cable_row`, `lat_pulldown`, `curl`, `y_raise`, `cable_fly` | planned lbs on the upper days, added September 17, 2026. Blank on lower days and on every row before September 21 — no accessory plan existed for those, so none is written in after the fact. `curl` was `preacher_curl` until October 3, 2026: preacher numbers through October 2, Bayesian cable curl numbers a side after |
| `curl_backup` | the incline dumbbell curl, lbs a hand, for when the cables are taken. Added October 3, 2026, after `curl`; steps on the same dates and is blank before October 4 |
| `dips` | free text like `pullups`: `1×10`, `1×8` on a deload |
| `milestone` | a goal closing, or a step worth naming. The page reads the goal dates from it |
| `optional` | `yes` when skipping it is following the plan |
| `note` | one paragraph, short |

**When asked what a day's workout should be**, read the row, open the session's
exercise list in `src/data/program.ts`, and check the last logged session of that
type. If its work sets all moved well — and, for a heavy lower, the back said
nothing on the two mornings after — the row stands. If not, the answer is the
previous weight repeated, and the rows from that date on slide a week: rewrite
the future rows, never the past ones, and say in the commit what moved and why.
The plan file never records what happened; that is `sessions.csv` and
`workouts.csv`, as always.

**The all-goes-well line is the plan.** Belt session September 14 at 270 and 185,
the one 10 lb belt jump on September 22, five pounds a heavy session after that.
Redrawn September 22: the trap bar took its jump to 280 for one set, but the 260
back-off lost form on the fifth rep and the squat was cut to 135. So the trap bar
restarts at 270 on September 29 and climbs in fives, and the squat takes its
skipped jump to 195 the same day and runs its old line a week late. That put the
goals at November 8 (pullups) and November 17 (trap bar and squat together).
Rows after November 17 are contingency, for stalls. Redrawn again September 29:
the second set at 270 stopped at 3, so the heavy lower went to back-off sets
(below), and the owner put the trap bar at 280 on October 7, a weight that went
for 5 on the 22nd. Redrawn September 30: the owner took out the deload in the
week of October 12, and the contingency one with it — **no deload before the new
year**, though one may go back in. That week and the next are a work trip to
Ottawa (October 13–16 and 19–23, home for the weekend), so the heavy days run at
a gym there. The first heavy lower on the Ottawa kit repeats October 7's numbers,
since a new tool is learned at the last settled weight, so the goals now close
November 8 (pullups), November 10 (trap bar, then holding at 300) and November 17
(squat). Redrawn October 11: the pullup test went 8, not the 9 it aimed at, so
each test slides one and the pullups close November 22, which was then where the
stretch ended. Redrawn October 25: the test went 10, so the pullups closed four
weeks early, the later tests became ordinary sets, and the stretch ends with the
squat on November 17 again. Redrawn October 27: the trap bar stopped at one rep of 290 when the back started talking. That redraw took the Ottawa bar to have read light, making 290 a 10 lb step on the home bar; the owner corrected it on November 10, since the staff gave the bar as 60 lbs, as counted, so 285 there was real and 290 a 5 lb step. The owner put it at 285 on November 3, then fives to 300, and the squat and leg curl slid a week, so both goals now close November 24. Redrawn November 4: Mexico takes November 21–29 (in `data/breaks.csv`), so the two close after it, still in Block 2 but on the next block's heavy full-body day: triples at 295 and 220 on December 1, 300 and 225 on December 8, then one set of 5 at each on December 15, the last heavy day before BC. Those rows were `full-body`, one a week, with the rest of each week left to the next block. Redrawn November 5: the owner wanted the stretch's own week through December with a couple of weeks of buffer. So from November 30 the standing shape is back. BC is December 24 to about January 15, still training at a gym there, which left one home try after a December 15 test, so the owner swapped the triples for the usual top set and back-off: 295 and 220 on December 1, the goals at 300 × 5 and 225 × 5 on December 8. Redrawn November 10: 290 went 2, when the form slipped, and 3, so November 17 repeats 290, and December 1 steps to 295 rather than repeating after the trip, which keeps the goal on December 8 with both tries before BC. Redrawn November 14: the owner put December 1 at 290 again, whatever November 17 does, then fives, so the trap bar is 295 on December 8 and closes at 300 × 5 on December 15, a week after the squat, which keeps December 8. December 16 to January 3 is `contingency`: December 22 is the try at home for a lift still open (the squat has December 15 too), a lift that closed takes a set of 3, December 23 takes the heavy upper off the flight day, and December 29 is a heavy lower at a BC gym. Redrawn November 28: the owner gave the plates at the bar (below). December 8 stays at 295, since he can find a pair of 2.5s, with 290 × 6 as the same step if he can't; the December 1 and 8 back-offs are 250, because 260 and 265 can't be made, and the home light lowers are 240. The same day the owner said the Smith squat stops for good once 225 × 5 is logged, for his spine, so every heavy lower after that takes split squats, 2 × 6 a leg, in its slot: rewrite those rows when the goal is logged. Redrawn December 14: the trap bar closed at 300 × 5, five days after the squat, and the lower back felt strained again that evening, with the right wrist worse. The owner took the rest of the week off (December 15–20 are `rest`, and in `data/breaks.csv`) and capped the trap bar at 240 from here, one easy set, last in the session, so the two sets of 300 × 3 came out. December 21 at home and December 29 in BC are `full-body` trials of the next block's heavy day, written out in each row's note because `full-body` has no `program.ts` entry. The same evening he said BC is one gym day a week, with a stationary bike and a single 25 lb dumbbell at home, so December 29 is the only gym row after the flight and the other BC rows are `daily` with the home session in the note: jumps, pushups, rows and curls with the 25, and the bike. Redrawn December 15: the owner offered the bike every day in BC if it helped, so every home row there carries a ride, 20 easy minutes on most days, a long one on Sunday and Thursday's intervals the only hard one, and the gym day carries none. It is a BC arrangement; the five-session week stands at home. The same day he put every press on an incline and set the 225 bench aside, so December 21, 23 and 29 press on an incline to find where each tool starts, and their `bench` column is blank. Redrawn again that day: the owner took the daily routine off the rest of the calendar, said the house in BC has no headroom for jumps, and offered calf raises on the stairs and longer rides. So no row from December 15 is `daily`: December 22 and 24 are `rest`, and the BC home rows are `conditioning`, the type a ride is logged as, with the rest of the session in the note. Those rows carry no approach or depth jumps, pogo hops on Saturday, calf raises on the stairs on Thursday and Saturday, 2 × 12 a side, easy rides of 30 minutes from December 28 and long rides of 40 and 50, and December 29 opens with three approach jumps if that gym has the ceiling. Redrawn once more that day: the owner took the heavy upper off December 23 for a chest test day, so that row is `other`, incline presses only, with its pullups, row, pulldown, curl, Y raise and dips gone. The next block starts January 4, 2027. **The stretch ends January 3** and the next block takes over,
whatever the bench is doing — the owner said on September 7 that the bench doesn't hold it open.
Don't extend the stretch to chase the bench.

**The heavy lower is a top set and a back-off.** Asked for on September 29,
2026, after the second set failed on two heavy lowers running (260 lost form on
the 22nd, 270 stopped at 3 on the 29th). The trap bar and squat each take a top
set of 5, then one set of 5 about 10% lighter — 30 lbs off the trap bar, 20 off
the squat — the way the bench has run since September 17. Progression keys on
the top set, and both sets have to be clean for it to step. Light lowers and
deloads keep straight sets, blank in the back-off columns. The page grades the
top set only, as it does the bench.

**The trap bar has a written ramp.** Asked for on November 11, 2026, after the
Nov 3 ramp spent 270 × 4 ahead of a top set at 290. From November 17 a home
heavy lower's card lists eleven warmup reps with the plates a side on the 60 lb
bar: 5 near half, 3 near 70%, 2 near 83%, a single near 93%, then one try at the
top set and the back-off. It is `TRAP_BAR_RAMPS` in `src/lib/lastStretch.ts`,
one row per top weight (290, 295 and 300). A weight with no row shows no ramp; add
the row. Light days and the BC row get none. The 240 row, one warmup at 150, is
the next block's capped set and shows only on `/next-block`.

**The bar takes one of each plate a side.** Given by the owner on November 28,
2026: one 45, one 35, one 25 and one 10, sometimes a 5, and a pair of 2.5s he
can usually find, on the 60 lb bar. So 290 is the four big plates, 295 adds the
2.5s, 300 adds the 5s, and 260 and 265 can't be made at all. `perSide()` picks
from one of each and uses as few small plates as it can. Check a new trap bar
number against that before writing it into a row. A 5 lb step the plates can't
make is one more rep at the weight below, and `trap_bar` takes `290×6` for it.

**The trap bar has a setup checklist.** Asked for on November 14, 2026, after
film of November 3's 290 × 3 showed the bar set about 4 in behind mid-foot and
rolling forward as the first rep started. From November 17 every heavy lower's
card carries it under the ramp (`TrapBarSetup`, fed by `trapBarSetup()` in
`src/lib/lastStretch.ts`): the hex bar from above, showing where to stand, then
nine cues in three groups of three, rewritten by the owner on November 30,
2026: laces on the line, soft knees, hinge; squeeze, chin tucked, crush the
armpits; chest up and the two clicks, breath, push the floor away. A line
under it keeps the brace on the way down, with any fresh air taken at the top,
never mid-descent. The owner's edits bind: no roll check, Breath and Push the
floor away are the two loud ones, and the last is never called a pull. The
line above the diagram is the heaviest logged set of 5 before that day, read from the log. It is built to be
remembered and to wind the lifter up, by request, and nothing in it is
clickable. Section 10 of `docs/training-plan.md` has the film's figures.

**The bench is 155 for max reps from December 3.** Asked for on November 19,
2026, after 185 × 5 went 180 × 1 and the owner said he'd been cutting the range
short. Every bench day to January 3, heavy and light, is 155 for as many sets as
he likes, each to max reps, the bar to the chest with the blades pinned and no
hard lockout; no back-offs. The card says so from `BENCH_MAX_REPS_FROM` in
`src/lib/lastStretch.ts`, on any row that carries a `bench` number. The best of
those sets on December 23 or 29 was to set the next block's top set, T, until
December 15, when the owner put every press on an incline: the three press days
left, December 21, 23 and 29, are incline presses that find where each tool
starts, their `bench` column is blank, and there is no T. Section 10 of
`docs/training-plan.md` has it.

**The accessories are rules rendered as numbers, not targets.** Asked for on
September 17, 2026, after the row had sat at 130 for seven clean sessions
because nothing said to move it. No weight on a row or a curl produces a bench;
they keep the shoulder balanced and the elbows quiet while the lifts being
chased climb, and the pulldown builds the pullup directly. So: the row steps
5 lbs on each heavy upper and holds on the light upper after it, which keeps it
at 82–84% of the planned bench; the pulldown steps 5 lbs each light upper, held
on a pullup test day, toward bodyweight by December; the curl steps 5 lbs once
a block (a Bayesian cable curl since October 3, 2026, after the preacher curl
bothered the joints, with an incline dumbbell curl as the backup that steps on
the same dates); the Y raise, the fly and the dips hold. A set that is not
clean repeats the number, as on the main lifts, and the same slide applies.
Deloads take them down 10–15% with everything else. Don't chase any of them —
insurance that gets progressed like a goal becomes a fourth load on the same
joint. Section 10 of `docs/training-plan.md` has the reasoning.

**The leg curl, cable row and lat pulldown stacks move in 10s.** Asked for on
September 22, 2026. A planned 5 lb step on any of them is written as the pin
below it for one more rep, `120×6` for 125 × 5, which Epley puts within about
1%; a deload row just rounds down. The page grades those rows on reps as well as
weight: every set at the planned pin has to reach the reps.

**The curl and fly stack starts at 2.5 and climbs in 5s.** Found on October 8,
2026: the home cable machine the Bayesian curl and the cable fly share reads per
handle, 2.5, 7.5, 12.5 and on to 97.5, and has two 1.5 lb add-ons. So a hand can
sit on a stack number or 1.5 or 3 over it — 17.5, 19, 20.5, 22.5, 24, 25.5 —
and 20 can't be set. The `curl` column is a side and lands on those (20.5, 22.5,
25.5, 30.5). The `cable_fly` figure is both handles together, so 22.5 a hand
logs as 45, and it has to be twice a settable hand. The 35.5 it carried from
October 11 to 25 was 17.75 a hand, which nothing sets; the owner caught it on
October 25 with a photo of the stack, and the fly holds at 45 from November 1.
The page prints the hand figure beside the total. `curl_backup` is dumbbells and
keeps its round numbers.

**The weighted jump holds; every other jump is bodyweight.** Asked for on
September 19, 2026 — a prescription for every lift in the schedule, not just the
ones a goal is named after. An audit of `program.ts` against the plan file found
one genuine gap: the weighted jump had carried two 20 lb dumbbells since August
23 because nothing said otherwise. Everything else without a number is timed
(the sled, the pancakes, the shoulder warmup), bodyweight by explicit
prescription (the heavy day's jumps, the depth and approach jumps, the pogo
hops) or fixed in `program.ts` because it does not progress (the 35 lb calf-raise
bell, the 25 lb overhead hold and goblet pry). So `weighted_jumps` is written in
as **20 a hand, 15 on a deload, held for the whole stretch**. Don't step it: the
jump is graded on speed, 40 lbs on a 186 lb bodyweight is already about a fifth,
and a load that climbs while the trap bar climbs is a fourth progressing load on
the same joints. Grading it meant admitting `jump` sets to the day card's logged
list, so bodyweight jumps now show there with no verdict.

**The light lower's squat is a split squat from December 5.** Asked for on
November 14, 2026: the heavy day carries the squat goal, the light day's Smith
put load on a back the trap bar already loads, and the Smith was often taken.
The `program.ts` slot is the Bulgarian split squat, 2 × 6 a leg, with the
Smith as its `replaced` lift through December 4, so earlier light lowers still
grade against the Smith and a split squat on them reads as the substitute it
was. It steps 5 a hand when both sets of 6 are clean, and the page grades the
reps as well as the weight. Section 10 of `docs/training-plan.md` has the
reasoning.

**The shape of a week.** Weekends are the likeliest training days and they are
fasted, so only the light days go there: light lower Saturday, light upper
Sunday. Heavy days are weekdays, Tuesday and Thursday, fed; Monday, Wednesday and
Friday carry only the daily routine, which runs every day (below). The first week back
(September 14–22) was written for weekdays because that weekend was spoken for,
though the light lower ended up on Saturday the 19th after work took Friday —
which is where the standing shape puts it anyway. When shifting rows, keep a heavy day off the weekend.

**One routine at home, every day.** Asked for on November 10, 2026, after the
trap bar stalled at 290: the `daily` session in `program.ts`, about 18 minutes
of bodyweight brace and hinge work, in place of Off A, Off B and the stretch
day, which are marked `retired` there and kept so earlier sessions still grade.
Section 10 of `docs/training-plan.md` has the reasoning. It runs on gym days
too, so a gym day usually has two `sessions.csv` rows; the dashboard gives each
its own card with only its own sets, the calendar ticks the planned type, and
the week strip counts the routine apart ("daily routine on 5 of the 7 days").
When it's reported done, log it as written, one row per set, unless told
otherwise. Tibialis work and the knee-to-wall drill were left out on purpose.
It came off the calendar on December 15, 2026, at the owner's word, the day
after the trap bar closed: no row from that date is `daily`, and the last one
logged was December 3. He was told it was the last trunk work on the calendar
and that the trunk routine proposed on December 14 still waits on his call.
The next block doesn't carry it. Don't put it back unasked.

**Ticks are derived, never clicked.** A day is done when `sessions.csv` carries a
session of the planned type on that date. Nothing on the page saves anything;
don't add a checkbox that does. A finished lifting session — any of the four gym
days, logged on a planned gym day — shades green; off days and the away routine
keep their own fill when logged. Green is for the workouts being chased.

**This page schedules; nothing else does.** The dashboard's rule — it records and
never suggests — stands everywhere else. Don't put planned sessions on the
dashboard or the training page, however convenient it looks mid-week. From
January 4, 2027 the scheduling passes to the calendar on `/next-block` (below),
and to nothing else.

## THE NEXT BLOCK — `src/data/nextBlock.ts`

The routine from January 4 to June 27, 2027, rendered at `/next-block` (November 30
until the owner kept the last stretch running through December, on November 5).
Drafted October 27 to November 4, 2026 and audited on November 4; the reasoning
is Section 11 of `docs/training-plan.md`. It was a plan document with no calendar
until December 15, 2026: the pieces of a week, a normal week, the short-week
fallbacks and six rules for moving things. The calendar and a suggested weight
for every lift went in that day (below), and the page took the name Next Block
(2027). Its look — a hardwood court, a navy scoreboard, orange for the
heavy day — was picked from four samples on November 4, 2026 and lives in
`globals.css` under `.arena`, scoped to that page; plain labels, no sports puns,
by request. The progress bars read the log through
`goalTracks()`, the same figures `/last-stretch` shows; the header's three
tiles (a countdown to January 4 and the trap bar and squat top sets) came out
on December 15, 2026, when the owner judged them no longer applicable, so
don't put them back unasked; the calendar's ticks and
the last-sets line under each lift read it too. `data/last-stretch.csv`
schedules through January 3 and this page's calendar from January 4.

The rules that matter when asked what to do: five sessions a week at most, two
of them on the weekend; one heavy full-body day on a weekday, fed, never on the
fasted weekend; the day after it is Zone 2 or rest; a day between chest days;
jumps first and never the day after intervals or the heavy day; no run of days
longer than three. The trap bar is one easy set of 5 at 240, last on the heavy
day (below). The heavy day is Monday, when the machines are free, the chest and
arms day is Thursday, the weekend is jumps and cardio with a paused press and
arms after Saturday's jumps, and one Zone 2 session floats to whichever weekday
is free; in a week the weekdays can't carry the chest and arms day it takes the
paused press's place on Saturday, never Sunday.
Audited again on November 9, 2026: a cut runs from January 18 until the
scale reaches 175–178, at 2,500 kcal since December 18, 2026, when the owner
eased it from 2,400 for a slower cut under the added cardio. That is about
three quarters of a pound a week and about mid-April, with the end of May at
the latest (a calorie span in `data/goals.json`, which grades only its own
dates and goes in on January 18), and a stalled bench no
longer ends it; the Bulgarian split squat climbs; one run-walk a week
from February builds toward an October 2027 half marathon; and the approach
jumps have no wall target, since the gym won't allow one. The trunk
block, Copenhagen plank and overhead hold were left out on purpose, and direct
ab work was replaced by two joint blocks — don't add them back unasked.

**The header has three boxes, each with its date.** Asked for on December
15, 2026, an hour after the old three came out: the latest resting heart rate
in `data/checkins.csv`; the standing vertical a dunk needs; and one box for
the best logged set on each incline press tool, read from `data/workouts.csv`
under the names in `PRESS_TOOLS`. The dunk figure is `DUNK` in
`nextBlock.ts`: a 120 in rim, the hand 6 in over it and a standing reach of
102 in, which is an estimate from 6 ft 4 and arms he gave as slightly long, so
24 in, give or take 2. A measured reach replaces `reachIn`. A filmed jump goes
into `JUMP_TESTS` as a date and an air time, and the box prints its height
from h = g t² / 8. The three share the header's full width, by request, so the
space either side is equal.

**Cardio comes first in this block.** The owner's word on November 28, 2026,
in the third audit: five of the six lifting goals are done or close, so the
heart rate, the cut and the run outrank the lifts, and a stalled bench doesn't
end the cut. He asked for three bench days in a row and was talked out of it,
since the day after the heavy day takes no bench, and he turned down a Monday,
Wednesday, Friday bench because it made four days running. The light paused
bench, the paused press since December 14, sits after Saturday's jumps, where
it adds no day to the week.

**Every press is an incline press, on any of three tools.** The owner's word
on December 15, 2026, after asking whether the bench was the best tool for
size: the bar, the Life Fitness press and dumbbells are interchangeable, the
press is always on an incline, and the 225 number is set aside. He was told the
tools grow the chest the same, that one small trial favours the incline for the
upper chest, and that the flat number goes untrained; Section 11 has the
sources. The bench sits at about 30° and never past 45°. Monday's top set is 5
to 7 on the bar, or 5 to 8 off it, then 2 × 8 to 10; Thursday is 3 × 8 to 10,
then 2 × 8 to 12 on a second tool; Saturday's is paused, 3 × 8 to 12. Each tool
keeps its own numbers and goes up a step, 5 lb, a pin or 5 a hand, when its
sets reach the top of their range. Every press line prints one row a tool from
`PRESS_START` in `nextBlock.ts`: three first guesses until December 21, 23 and
29 find the real ones, so change those three numbers. Until December 15 it was
a flat bench with a top set T, stand-ins at 90% and 35% a hand, and a lookup
table; all three are gone. Don't put a flat press, a conversion or the 225
marker back unasked.

**No Smith squat after 225 × 5.** By the owner's call on November 28, 2026, for
his spine. The Bulgarian split squat takes its slot on the heavy day, 2 × 6 a
leg and climbing; about 60 a hand is the same work, an estimate from his log
with 10 either way on it (Section 11). Don't put the Smith back.

**The trap bar is capped at 240.** The owner's call on December 14, 2026, the
day it closed at 300 × 5 and his lower back felt strained again: too
injury-prone to carry into a year of dunking and a half marathon. One easy set
of 5, no belt, last on the heavy day, after 150 × 5. No weekly triple, no ramp
and no June test. It stops at the first rep that changes shape, stays out when
the back isn't quiet, and comes out for good if the back flags at 240 or under.
The split squat carries the legs, and a leg press, 2 × 8, is on trial from
December 21; he asked for it over a hip thrust and was told it does little for
the jump. Don't step the 240 or put a heavy pull back.

**The heavy day's card carries the trap bar's warmup and its set**, 150 × 5 and
240 × 5 with the plates a side, and the setup checklist: `trapBarRampFor(240, 5)`
and `TrapBarSetup`, the same pieces `/last-stretch` uses. Until December 14 it
was the ramp to 300 × 3.

**The upper-body goal is a bigger chest, not 225.** The owner's word on
December 14, 2026: he'd neglected his upper body all year. The bench days are
chest days, about 14 hard sets a week: one heavy top set on Monday that keeps
score, every other chest set at 8 to 12 and a rep or two short, on the bar, the
machine or dumbbells, which count the same for size. The cable fly and the
Bayesian curl came back, a lateral raise went in, and the raise, pushdown and
curl run two sets on Thursday and on Saturday. He put forearm work in against
the advice to wait for the physio: a reverse curl and a wrist curl that start
once the right wrist isn't sore. He kept the cut against the caution that a
pound a week is about where muscle gain is predicted to stop, and eased it
to 2,500 kcal himself on December 18. Both are his
calls. 225 × 5 was a far marker for a day; he set it aside on December 15
(above).

**Proposed on December 14 and not agreed:** a short trunk routine, a second
and third weekly run before July, drop jumps and trap bar jumps on Saturday, a
cable external rotation and a suitcase carry. Section 11 lists them. None is on
the page; don't add one unasked. Two things he did settle: the jump is tracked
by air time from slow-motion film, and the race is the TCS Toronto Waterfront
half marathon, October 17, 2027 if the half keeps its Sunday.

**A day in the week opens to its sessions.** Asked for on November 29, 2026.
Each tile on `/next-block` is the `<summary>` of a `<details>`, and the seven
share `name="week"` so one closes when another opens; on the seven-column strip
the panel breaks out of its column through the `--i` custom property
(`.arena-day-panel` in `globals.css`). It is plain HTML on purpose: the
snapshot strips scripts and disables buttons, and `<details>` survives both.
The separate list of session cards went, so a piece on no day of `NORMAL_WEEK`
shows only on the calendar days that carry it, as BC's two home pieces do (`JH`
and `home`). The second week diagram, for a heavy day off Monday, came
out on November 28 and the owner doesn't want it back; the caption under the
week says how that week runs, and Section 11 has the working.

**The calendar is drawn from the week, not written a row a day.** Asked for on
December 15, 2026: a calendar like the last stretch's. `blockDays()` in
`src/lib/nextBlockCalendar.ts` lays `NORMAL_WEEK` over January 4 to June 27,
with `BC_WEEK` to the flight home about January 15, `DAY_OVERRIDES` for the odd
day and `BLOCK_PHASES` for the blocks: BC to January 17, then four blocks of
five, five, five and four weeks with a deload week after each, on February 22,
April 5, May 17 and June 21. A deload week drops the intervals and takes every
weight down 10–15%. Its Saturday (February 27, April 10, May 22, June 26)
films the three standing jumps and takes a max set of pullups, on rested legs,
and the first run-walk is Sunday February 7. Claude placed the deload weeks, the test
Saturdays and BC's gym day on the two Mondays; the owner hasn't ruled on them,
so they are his to move, in that data and never as a row a day. A day carries no
weight line of its own, because a session floats inside its week and each lift
climbs by its own rule. A day fills when any session is logged on it, since the
new session types aren't built, and a planned day that passed with nothing
logged fades; it is never a red miss. The phases are `<details>`, all open
before January 4 and after June 27, and in between only the one holding today. The cells are buttons in a
client component (`NextBlockCalendar`), as on `/last-stretch`, so the snapshot
shows them dimmed, with the first day's card open.

**The calendar dates the cardio, and every card prints its lift's rule.**
Asked for on December 15, 2026: "There doesn't seem to be any progression at
all in the calendar." No day carries a dated weight, and that stays, but the
rules were buried in the Starting weights table. So a card prints `Load.then`
under each weight, "Goes up: …" or "Holds", a press line prints `Item.rule`
from `PRESS_LINES`, and `PROGRESSION` is the How it goes up panel above the
calendar. What can be dated is, in `nextBlock.ts`: the intervals by the month
(`INTERVAL_STEPS`: 4 × 2 minutes in January, 4 × 3 in February, 4 × 4 from
March), Sunday's Zone 2 by the block (`BlockPhase.sunday`: 60 minutes, 75 in
Block 2, 90 from Block 3, 60 on a deload) and the run-walk Sunday by Sunday
(`RUN_WALK`, 21 rows from February 7 to 30 minutes unbroken on June 20, each
deload Sunday a step back). `blockDays()` writes them onto the day as
`Slot.dose` and `Slot.tag`, and a card prints the dose in place of its piece's
standing one (`Piece.stepped`). A Sunday that wasn't comfortable repeats and
the rows after it slide a week: move the rows, as on the last stretch. Claude
drew all three and the owner hasn't ruled on them. He offered longer Zone 2 on
every Zone 2 day and was told only Sunday's should grow at home, since the
week reaches about three and a half hours that way and more costs the jump and
deepens the cut; Wednesday's 60 and Saturday's 20 hold. The approach jumps'
spot on the wall moves up once most of a session's jumps touch it. Don't write
a weight a day into the calendar.

**The cardio was redrawn faster on December 16, 2026.** The owner called the
first plan "extremely conservative": he could run 30 minutes unbroken now,
and that was the goal for June. He was right about the lungs and was told the
limit is the shins, Achilles and knees, which the jumps already load. So
`RUN_WALK` opens at 20 minutes on February 7, reaches 30 unbroken on February
21 and an hour on June 6, 5 minutes a step, and a sore joint, not hard
breathing, repeats a row. The intervals are 4 × 3 minutes in January and
4 × 4 from February, and the treadmill line reads 10 to 12% at 3.5 to 4 mph,
as fast as still lets him talk. The paragraph above gives the first ladder's
figures. Sunday's Zone 2 totals didn't change, and the run still counts inside
them.

**No gym session runs past 70 minutes.** The owner's word on December 17,
2026: the sessions were "absurdly long" (Monday about 90 minutes, Thursday
and Saturday over 100 with everything stacked on them), rests can be shorter
now that the lifts aren't chasing strength, and chest work could go if it was
overkill. So Monday is about 65, with 2 minutes after the heavy sets and 90
seconds elsewhere; Thursday is about 68, short jumps, a 35-minute chest and
arms and the intervals, having lost its second press and its pullups; and
Saturday is about 67, having lost its 20 minutes of Zone 2. The arm and
shoulder work runs in pairs. The chest gets about 11 hard sets a week, down
from 14, and Zone 2 starts at about 2 hours a week, so earlier paragraphs'
"14" and "2 hours 20" are the old figures. In a short week the knees block
moves to Sunday. Sunday's easy cardio still runs past 70 as its Zone 2 grows;
he was asked whether the cap covers it. Don't stack a piece onto a gym day
without adding up its minutes.

**BC's rides run about four hours a week, and he is home on January 9.**
The owner's word on December 19, 2026: any amount and any style on the bike
between December 25 and January 9, and home on January 9 "for now". The
plan had been about 2 hours 40 a week with one short hard ride. It is now a
long ride on Sunday (60, then 75 minutes), intervals on Thursday (4 × 3
minutes), a steady-hard ride on the second Saturday (2 × 10 minutes), easy
rides of 40 to 45 between, a very easy 30 the day after the gym day and
nothing hard the day before it. He was told more than that, from almost no
cardio, mostly buys a sore saddle and tired legs on the gym day. `BC_ENDS`
and the `data/breaks.csv` row moved to January 9, so the week of January 11
is the normal week at home, inside the first phase; Block 1 and the cut
still start January 18, which he hasn't been asked to move. Earlier
paragraphs' "about January 15", 20- and 30-minute rides and 4 × 2 are the
old figures.

**A day with no `program.ts` entry is written out in
`src/data/lastStretchDays.ts`.** Asked for on December 19, 2026, when the
owner found the 2026 page's last two weeks empty: a `full-body`,
`conditioning` or `other` row had only its note. `DAY_PLANS` holds, by
date, the cell's two lines and the card's list for December 21 to January
3, and `dayView()` and `summaryOf()` read it. Change a day there in the
same commit as its row, and keep the row's note to what the list can't say.

**The house in BC has no headroom.** Said by the owner on December 15, 2026.
No approach or depth jump is done there: `BC_WEEK`'s Thursday lost the short
jumps, `JH` keeps the pogo hop as its only jump, and the gym day opens with
three approach jumps if that ceiling allows. He offered calf raises on the
stairs, which went into `home` on Thursday and Saturday, 2 × 12 a side, and
longer rides, which took BC's easy ones from 20 minutes to 30 and Sunday's to
60. Section 10 and Section 11 of `docs/training-plan.md` have the reasoning.

**Every lift has a suggested weight.** Asked for on December 15, 2026, from what
the log shows he has done. `LOADS` in `nextBlock.ts` holds one entry a lift:
where it starts, the logged sets behind that, and what moves it up. A card
prints the start in bold with the last logged sets after it. From January 4 a
climbing lift's line leads with its last sets and adds "up next" once every set
reached the top of its range; a lift marked `holds` keeps its number. Five
starts have no set behind them: the leg press at 230, the pushdown at 37.5 and
the reverse and wrist curls at 10 a hand, which their cards mark "a guess", and
the dumbbell press at 40 a hand (`PRESS_FROM`). No bike level, treadmill speed
or heart rate is in the log either, so the intervals and Zone 2 go by feel
until one is. The "Starting weights" table under the references prints every
entry with its basis. An entry's `log` lists the names the lift is filed under
in `data/workouts.csv`: log it under one of them, or add the name, or its card
never moves. The presses keep `PRESS_START`, and their cards print those
numbers as written, so change a tool's number in the same commit as the session
that moves it. Saturday's paused press reads its own sets, logged as "Paused
incline bench press" and the like. When December 21, 23 and 29 find a real
number, change the start.

**Every exercise on a card has a small moving stick figure.** Asked for on
December 15, 2026, as "a fun little addition", and drawn by Opus subagents
at his word. `src/data/exerciseAnims/` holds them as data, a side view in a
48 × 48 box: eleven joints, two to four keyframes and the kit (`types.ts`),
in `upper.ts`, `lower.ts` and `cardio.ts`. `ExerciseAnim` draws one as SVG
with SMIL `<animate>`, no script, so it moves in the snapshot too. A line
draws its `load`'s figure, or its own `anim` where it has no load, under its
number; a press line draws one beside each tool (`animFor()`). They are
pictures to know a lift by, not form instruction. A new lift needs a figure
under its `LoadId`, with every limb the same length in each frame, or its line
shows none.

**The pancakes are out of the heavy day's warmup.** The owner's call on
December 15, 2026. He had been told the day before to keep them as slow reps,
since they move the back without loading it; the warmup is now the bike or
sled and the shoulder warmup, and the trap bar keeps its own set at 150.
`program.ts` still lists them on the 2026 days, which are history. Don't put
them back unasked.

**Not built yet.** None of the new sessions has a `program.ts` entry or a
session type, and five starting weights are guesses with no set behind them.
Both are due before January 4. Until then, log a heavy full-body day as
`full-body`; the calendar ticks a day on any logged session, so nothing waits
on the types.

## The look, and what the nav shows

The nav carries three pages, by request on November 10, 2026: Today, Next Block
(2027) and Last Stretch (2026). The owner gave the two their years on December
15, 2026 and asked for the next block to come first; Today stayed ahead of
both, which was Claude's reading of that. On a phone each year sits under its
name so the three fit. History, Foods, Training and Program still build and answer
at their URLs but nothing links to them; don't put them back in the nav unasked.

The site outside `/next-block` wears **Iron**, picked the same day from three
samples: a speckled rubber-floor page, chalk panels with no outline, a dark bar
across the top, and Saira Condensed capitals for headings and big figures
(`font-display`). It is a skin: tokens, `.card`, the fonts and the radius
variables in `globals.css`. The owner asked that every calendar, chart and
figure stay as it was, so a restyle changes surfaces and type, never content,
and never what a macro, chip or status colour means. `.arena` resets the radius
variables and keeps its court.

## Before inventing an exercise, check the program

`src/data/program.ts` is the plan in code — the same object `/program` renders and
`comparePlan()` grades sessions against. If a session deviates, that's data, not an
error: log what happened and let the page report the gap. **Don't edit the program
to make a session look compliant.** `docs/training-plan.md` is the source of truth
for the reasoning; if the two disagree, the document wins and the file is stale.

## Before inventing a food, check the catalog

The catalog lives in `src/data/`, and reusing an entry keeps the numbers consistent:

| File | What's in it |
|---|---|
| `recipes.ts` | 46 entries from the [Templates](https://github.com/soldoutbudokan/Templates/tree/master/Recipes) recipes, one per serving-suggestion column |
| `staples.ts` | 21 staples plus packaged goods (bars, shakes, the Starbucks latte) |
| `pantry.ts` | 4 components of the Toronto catered plate |
| `restaurants.ts` | Restaurant and chain dishes. Nando's Canada is there in full: every chicken cut and side as an entry, and the rest of the menu's calories in the comment above them, read off the dine-in menu on October 14, 2026 |

```bash
grep -n -i -A6 'chilli' src/data/recipes.ts
grep -n 'id: "' src/data/*.ts          # every id
```

Copy the catalog entry's macros verbatim and use `servings` for the portion.

## Rules that matter more than the numbers

**Say where the numbers came from.** A manufacturer's panel, a USDA row and your
estimate from a photo deserve different trust. Every food in `src/data/` carries a
`note` recording which it is — follow that. If you add to the catalog, write the note.

**Check the arithmetic reconciles.** Protein × 4 + carbs × 4 + fat × 9 should land
within about 10% of the stated calories. Every entry in this catalog passes; if
yours doesn't, you've misread a label. Fibre counts inside carbs here. Alcohol is
the one exception: 7 kcal a gram that no column holds, so a drink's `note` states
the grams of alcohol and the sum is checked with them added back.

**Leave a value blank rather than guessing it.** Three recipes deliberately have
no sodium because they specify "salt to taste" and any figure would be invention.
A made-up number reads as authoritative and is worse than an absent one.

**But a column that is blank half the time answers nothing.** The rule above was
read too widely until August 8, 2026, and had left sodium missing on 23 of 42 log
rows — including Grenade bars and whey shakes, which have a printed panel, and one
row whose figure was already sitting in `recipes.ts` and simply hadn't been copied
across. None of that was "refusing to guess", it was just unfinished, and it made
every daily total a floor of unknown depth. Sodium is now carried on every log row.

The rule still holds where it was actually earning its keep. What stays blank:
`recipe-chicken-stock`, `recipe-paneer-bhurji` and
`recipe-parmesan-roasted-potatoes`, which salt to taste; and the staples that are
bought near-zero but reach the plate cooked and salted — rice, oats, eggs,
almonds, olive oil (see the header comment in `staples.ts`). For those the
as-bought figure would be a floor dressed as a total, which is the same failure in
a different costume.

Where a number had to be estimated — restaurant and catered food, mostly — the
entry's `note` carries the band and says what drives it, e.g. the Pantry plate is
±40%. An estimate with its error bar stated is a different object from a guess
presented as a reading, and only the second one is the thing this rule forbids.
Sodium bands are wider than calorie bands for the same dish: a portion can be
eyeballed, a sauce cannot.

**Keep a note to one paragraph.** Every `note` in `data/*.csv` and every catalog
entry's `note` in `src/data/`: one paragraph, and prefer four sentences to ten. Asked
for on August 20, 2026, after a session note ran to nine sentences and shouted three
of them in capitals — at that length the note stops being read, which costs more than
the detail buys. The rules above are unaffected and still bind: say where a number
came from, state the band on an estimate, record a correction rather than quietly
overwriting. They have to fit. If the reasoning genuinely will not, it belongs in
`docs/training-plan.md` and the note should point at it.

**Write notes like a person keeping a diary.** Asked for on September 22, 2026,
when every note on the site was rewritten because they had drifted into rankings
and restated columns ("the third-longest of the 41 nights recorded"). A check-in or
session note says what the numbers can't — a sore back, a big brunch, a flight — in
a sentence or two, in plain words. Don't restate the columns, rank the day against
the file, shout in capitals, or write "reads as X rather than Y". Catalog notes keep
the rules above, just plainly: "Estimated from a photo. Call it 550–900 kcal; the
mayo is the unknown."

**Dates are local, never UTC.** `toDateKey()` in `src/lib/nutrition.ts` exists
because `toISOString()` shifts the day for anyone behind UTC. Don't reintroduce it.

**Averages divide by logged days, not calendar days.** An unlogged day is missing
data, not a zero-calorie day.

**Protein is a band, not a line.** Over 180 g renders as success. Don't adjust real
data so it sits inside the band. This holds visually too: the protein ring's
overflow lap is green, never the critical red the calorie ring uses — over the
band is not a fault.

**A met target closes its ring.** The protein ring's circumference is the band's
*floor*, so hitting 160 g draws a complete circle and everything above it runs as
a green second lap, with a neutral tick where the band tops out. It was scaled to
`max × 1.15` until August 5, 2026, which drew 182 g as an 88% arc — a cleared goal
rendering as a near miss, and near-indistinguishable from a calorie ring that
really was 580 short. Don't rescale it for the sake of showing the band as an arc
on the first lap; that trade was made once and it cost more than it bought.

**The dashboard is one selected day, two columns.** Food on the left, training on
the right, and both show *only what was logged on that day* — stepping back to
yesterday moves both columns together. A session, a meal or a morning check-in
appears on its own day and nowhere else. The site records; it never schedules —
an empty day renders as an honest empty, not as a plan or a suggestion. The
standing (day-independent) elements are few because they are historical context,
not a day's record: the week strip and the goal-lifts chart in the training
column, and the bodyweight chart in the food column — moved there on August 9,
2026, because bodyweight follows diet more than it follows any single session.
The days- and weeks-on-target tiles joined them on October 20, 2026, by request
(`hitRate()`): a day is on target at or under its own calorie goal with protein at or
over the band's floor, a week on its average over the days logged in it. Both
leave out the diet breaks and the unfinished build day, with the figure counting
breaks given beside them. The calendar under them (`TargetCalendar`, same day)
colours each finished day by `targetStatus()`: green both, yellow protein only,
orange calories only, red neither. Break days follow the same rule at half
strength, as asked; unlogged days are a dashed outline, not a miss. Two thin
bars after each Sunday (November 9, 2026, by request) give the week's average,
calories then protein, green met and red missed, over the same days the weeks
tile counts, so the green pairs match its figure.

**A plan slot with a set count pools its alternatives.** `comparePlan()` counts
incline bench toward the heavy-day bench 3–4 × 5 (revised August 5, 2026 — see
`docs/training-plan.md`) because a volume prescription is about the slot's total
sets. Slots without a set count (the sled's "5–10 min") match one exercise only,
so a second sled bout stays visible as its own line.

**Don't invent units.** The old spreadsheet mixes pounds with machine pin numbers —
"6 Reps at 13" is a pin position, "5 Reps at 145 lbs" is a weight. Only the rows
whose units were unambiguous were imported into `data/workouts.csv`. The rest is
displayed verbatim on `/program` and computed on by nothing. Keep it that way.

**Hypermobility shapes the program.** Several rules that look like preferences
aren't: no hard lockouts, no passive stretching, deloads every 4–5 weeks. They're in
`HYPERMOBILITY_RULES`. Don't quietly relax one because a session would score better.

## Checks

```bash
npx tsc --noEmit
npm run build          # writes out/; also lints
```

`src/lib/logFile.ts` reads the CSV at build time using `node:fs`, so it can only be
imported from server components. If a client component imports it the build fails.

If you touched `src/data/`, re-check that Atwater reconciles and no `fiber` exceeds
its entry's `carbs`.

`docs/spreadsheet/*.csv` are read at build time too, by `/program`. They're derived
from `docs/irl-cdtw.xlsx`; if that file is ever updated, regenerate them rather than
hand-editing the CSVs.

## When the site is up but unreachable

```bash
npm run snapshot       # build, then fold out/ into one file: snapshot.html
```

Every page in a single self-contained HTML file — no server, no network, opens
offline. Every deploy uploads one as a downloadable `snapshot` artifact too, so a
failed publish still leaves something you can look at.

It exists because a push landing correctly on `main` doesn't mean anyone can see it.
GitHub Pages spent the afternoon of August 6, 2026 aborting the publish step at its
hard ten-minute ceiling while every build passed; the log was right the whole time
and simply invisible.

**The snapshot recomputes nothing.** `scripts/snapshot.mjs` inlines the stylesheet,
drops the JavaScript and stitches the exported pages together — every number in it
was rendered by the real app during `next build`. Keep it that way. A snapshot that
did its own arithmetic would be a second implementation of the maths, which is the
same mistake as a second copy of the log. If a figure is wrong in the snapshot, it
is wrong on the site.

Day-stepping, the theme toggle and the food search do nothing in it, because the
pages are frozen at their pre-rendered state. Those controls are marked `disabled`
rather than left looking clickable. Dark mode still works — it's a CSS media query,
not JavaScript.

`snapshot.html` is gitignored. It's derived from `data/*.csv`, and committing it
would put a second copy of the log in the repo.

**Don't raise the timeout in `deploy.yml` to fix a slow Pages day.** It looks like
the fix and isn't — `actions/deploy-pages` clamps the value to its 600,000 ms
maximum and logs that it did. That was tried on August 6, 2026 and cost a run to
disprove; the comment in the workflow records it.

## History, so nobody re-litigates it

This app has been through three storage designs. It briefly synced through a private
gist with a token in the browser, and before that kept everything in `localStorage`
and pushed to the gist on a button press. Both were abandoned because two copies of
the truth means merging, and merging means tombstones, conflict rules, and a button
you have to remember to press. One file, one writer, no sync. Keep it that way.

There were also two API routes — `/api/ai-lookup` calling Claude, and `/api/search`
proxying USDA. Both are deleted. The first is your job now; the second isn't worth a
server. `output: "export"` will fail the build if anyone adds a route handler back.

**A calories-burned estimate was built and removed the same day** (August 5, 2026).
MET × bodyweight × duration, shown on the session card and as a dashboard chart. It
was judged silly — MET figures are population averages dressed as data, and the
2,800 kcal target already assumes training, so the number informed no decision.
Don't reintroduce it, on the dashboard or anywhere else, without being asked.
A wattage estimate was considered on August 9, 2026 and turned down for the same
reason: watts need bar speed and range of motion, neither of which is logged, so
the figure would have been tonnage multiplied by invented constants — same chart,
fake units. A lbs-moved line chart was built instead, and removed on October 22,
2026, along with the day's lbs-moved card and the figure in the session card's
header: the owner judged that tonnage made no sense either. In its place the
dashboard charts the three weight goals' heavy-day top sets against their
targets (`heavyTopSets()`, rendered by `GoalLiftsChart`). Light days stay off it
because they run lighter on purpose, and a top set short of 5 reps draws hollow
and off the line rather than as progress.

**Estimated 1/3/5RM curves are the one estimate that made it in** — added
August 10, 2026, by explicit request, which is the bar the two paragraphs above
set. They live on `/training` under "Estimated maxes" (`rmSeries()` in
`src/lib/training.ts`, rendered by `RmChart`), computed from logged sets via
Epley and labelled as estimates with the ±5–10% band stated. Two rules keep
them tolerable where MET and watts weren't: the goals, their pace lines and the
lift charts are still graded on real top sets only — nothing estimated feeds
`goalProgress()` — and restating a set at its own rep count is the identity, so
the e5RM curve agrees with the log wherever the log actually speaks. Don't let
an estimated figure cross into the grading, and don't add rep counts the goals
don't use.

**The dashboard's training column went through three shapes in one day** before
landing where it is: first the *latest* session (read as today's schedule no matter
how it was labelled), then historical charts only, then the current form — pinned to
the dashboard's selected day. The rule that survived: a session shows on its own
day and nowhere else, and the site never schedules. See "The dashboard is one
selected day, two columns" above before rearranging it.

## Git identity

All commits are authored as `soldoutbudokan <68517314+soldoutbudokan@users.noreply.github.com>`,
never as Claude. A SessionStart hook in `.claude/settings.json` sets this, but verify before
your first commit: if `git config user.name` prints `Claude`, run

    git config --global user.name 'soldoutbudokan'
    git config --global user.email '68517314+soldoutbudokan@users.noreply.github.com'

and amend any commit you already made (`git commit --amend --reset-author --no-edit`).
Do not add `Co-Authored-By: Claude`, `Claude-Session:`, or "Generated with Claude Code"
lines to commit messages or PR bodies.
