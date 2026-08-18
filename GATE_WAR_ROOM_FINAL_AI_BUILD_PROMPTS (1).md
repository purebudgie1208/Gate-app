# GATE WAR ROOM — FINAL AI BUILD PROMPT PACK

## Goal

Build a local-first personal study consequence/projection dashboard for GATE 2027.

The app should make the opportunity cost of procrastination visible:

> If I postpone today's work, what future work does it create, what does it displace, and how much revision buffer do I consume?

This is a planning/forecasting tool, NOT a GATE rank predictor.

---

# DEVELOPMENT RULES

## MVP FIRST

Stages 0–6.5 are the **MVP**.

The MVP is the actual product.

Stages 7–17 are **V2** and must NOT be implemented automatically after the MVP.

After MVP works, stop development and use it in real life.

Only begin V2 after:
- the user has used the MVP for at least 14 days, OR
- the user explicitly decides to continue development.

The purpose is to avoid spending more time building a productivity system than studying.

## BUILD-TIME LIMIT

Target MVP development:
**4–6 hours of actual coding-agent work.**

If the MVP becomes usable earlier:
**STOP BUILDING. START USING IT.**

## SCOPE KILL SWITCH

If a stage:
- becomes substantially larger than its stated scope,
- requires a major architectural change,
- touches unrelated systems,
- or cannot reasonably be implemented and tested in one focused coding session,

STOP.

Do not silently expand the stage.

Report:
1. what caused the expansion
2. what is actually needed
3. a proposed split-stage approach

Never optimize for feature count.

---

# STAGE 0 — ARCHITECTURE + MASTER BRIEF

You are the lead engineer responsible for building this application end-to-end.

## Project

**GATE WAR ROOM**

## Purpose

Build a local-first personal study consequence/projection dashboard for a student preparing for GATE 2027 who is currently behind schedule.

The purpose is NOT generic motivation.

The purpose is to make the opportunity cost of procrastination mathematically and visually obvious.

The application should answer:

> "If I don't do today's work, exactly what future work does that create, what does it displace, and how much revision buffer am I consuming?"

Never pretend that the application can predict an exact GATE rank loss.

Use a transparent:
**MODELLED PREPARATION RISK**
instead.

---

## TECH STACK

Use:

- React
- Vite
- TypeScript
- Tailwind CSS
- Zustand for application/source state
- Recharts for useful charts
- Vitest for unit tests
- React Testing Library where component tests are useful
- LocalStorage for persistence

Do NOT use:

- backend
- authentication
- cloud database
- API keys
- external database
- unnecessary services

The app must run entirely on localhost.

It must work without a network connection after dependencies are installed.

---

# ARCHITECTURE RULE

Use **Zustand for source state**, not for every calculated value.

Zustand should hold authoritative source data such as:
- tasks
- settings
- subjects
- study sessions
- daily records

Derived values must come from a shared pure TypeScript/domain layer.

Examples of derived values:
- backlog
- daily capacity
- GATE capacity
- revision buffer
- trajectory
- preparation risk
- recovery plan

Do NOT duplicate business formulas inside React components.

Architecture:

Zustand source state
        ↓
Pure domain/calculation functions
        ↓
Backlog / Capacity / Buffer / Projection / Risk
        ↓
UI

The dashboard, simulations, recovery engine, charts and risk display must use the SAME domain calculations.

There must be one authoritative planning/calculation layer.

---

# DATE + TIME RULES

This is a single-user local application.

Use the computer's **local timezone** for all calendar calculations.

A study day is:

**00:00:00–23:59:59 local time**

Use `YYYY-MM-DD` as the canonical calendar-day identifier.

Use actual time values only where time-of-day calculations are required.

Do not mix arbitrary date formats throughout the codebase.

At local midnight:
- the previous day's unfinished tasks become overdue/backlog according to their rules
- current-day tasks remain current-day tasks
- forecasts must never depend on UTC accidentally

Make date functions deterministic and test them.

---

# DATA SCHEMA VERSIONING

From the very first LocalStorage write, use a versioned root object.

Example:

{
  "schemaVersion": 1,
  "tasks": [],
  "settings": {},
  "subjects": [],
  "sessions": [],
  "dailyRecords": []
}

Create a small migration layer.

Do not build a complex migration framework.

Every future schema change must increase `schemaVersion`.

---

# GATE 2027

First exam date:
**6 February 2027**

Calculate countdown dynamically from the system clock.

Do NOT hardcode "days remaining".

Show:
- days remaining
- weeks remaining
- approximate months remaining

---

# DESIGN

The app should look like a personal mission-control / forecasting system.

Not:
- a generic habit tracker
- a cute productivity app
- a motivational quote page

Use:
- dark command-center aesthetic
- high contrast
- large important numbers
- restrained color
- red only for genuine danger/warnings
- amber for approaching danger
- green for healthy states
- subtle animations
- clean typography

Avoid unnecessary decorative animation.

---

# HARD DASHBOARD ACCEPTANCE CRITERION

A first-time user must understand today's situation without opening another page.

Within approximately five seconds, the dashboard must show:

- time remaining
- today's workload
- current backlog
- revision buffer
- immediate next action
- consequence of postponing today

---

# MAIN DASHBOARD

Show:

1. GATE 2027 countdown
2. planned study hours today
3. completed study hours today
4. remaining study hours today
5. current backlog/debt
6. revision buffer
7. today's tasks
8. "SHOW CONSEQUENCES"
9. "I'M STARTING NOW"
10. "YOUR TRAJECTORY"

---

# TODAY'S SEED TASKS

Seed the app with:

GATE DSA Lecture 1
Category: GATE
Duration: 1h

GATE DSA Lecture 2
Category: GATE
Duration: 1h

GATE DSA Lecture 3
Category: GATE
Duration: 1h

GATE DSA Problem Solving
Category: GATE
Duration: 1h

College UT Q&A
Category: UT
Duration: 1.5h

Coding Course Section
Category: CODING
Duration: 1h

Allow every field to be edited or deleted.

---

# TASK MODEL

Each task should support:

- id
- name
- category
- estimated_hours
- date
- deadline
- priority
- dependencies
- completed
- actual_time
- notes

Categories:

- GATE
- UT
- CODING
- OTHER

---

# STUDY CAPACITY

Configurable user settings:

- maximum sustainable study hours/day
- minimum sleep hours
- gym duration
- college hours
- other fixed commitments
- maximum study hours/day

Defaults:

- sustainable focused study: 6h/day
- gym: 2h/day
- minimum sleep: 7h/night

Never recommend sacrificing sleep.

Do not silently increase user capacity during recovery.

---

# BACKLOG / DEBT

Incomplete work past its intended study date becomes backlog debt.

Do not simply dump all debt on tomorrow.

Propagate debt across future days according to available study capacity.

Example:

Normal capacity = 6h
Normal workload = 5h
Backlog = 5.5h

Total required = 10.5h
Capacity = 6h
Unabsorbed debt = 4.5h

The domain layer must calculate this deterministically.

---

# REVISION BUFFER

Concept:

revision buffer =
available GATE study capacity before exam
minus
estimated remaining required GATE work

States:

Positive:
HEALTHY BUFFER

Approaching zero:
WARNING

Negative:
PLAN INFEASIBLE

Always display the assumptions used.

Do not claim revision buffer predicts actual rank.

---

# MODELLED PREPARATION RISK

Do NOT display:
"You lost 734 ranks."

Use:

**MODELLED PREPARATION RISK**

0–100.

Initial transparent weighting:

- 30% revision-buffer risk
- 25% syllabus-coverage risk
- 20% backlog/schedule risk
- 15% PYQ/practice risk
- 10% mock-test readiness risk

These are NOT empirically validated probabilities.

They are a planning model.

Show:
- total score
- each component
- contribution of each component
- "How is this calculated?"

Risk states:

0–24:
LOW

25–49:
MODERATE

50–74:
HIGH

75–100:
CRITICAL

Show this disclaimer:

> "This is a planning model, not a prediction of your actual GATE rank."

Keep all formulas in the domain layer and make weights easy to change later.

---

# DOMINO EFFECT

Show:

TODAY
→ TOMORROW
→ 7 DAYS
→ 30 DAYS
→ EXAM

Example:

Skip today's GATE lectures
→ backlog
→ tomorrow overloaded
→ UT consumes GATE time
→ PYQs pushed
→ revision buffer shrinks
→ final revision compressed

This must use calculated data.

---

# WHAT-IF SIMULATIONS

Implement:

- Skip 1 day
- Skip 3 days
- Skip 7 days
- Skip 14 days
- Protect today

Simulations MUST NOT modify real state.

Create simulations from immutable/cloned planning snapshots.

Test that simulation operations cannot mutate the live store.

Show:

IF I STUDY TODAY

versus

IF I POSTPONE TODAY

Compare:
- workload
- backlog
- GATE hours
- UT hours
- coding hours
- revision buffer
- syllabus completion

State clearly:

> "This is a projection based on your configured assumptions."

---

# FOCUS MODE

Button:

**I'M STARTING NOW**

Focus screen should show only:

- current highest-priority task
- task name
- category
- remaining time
- progress
- pause
- complete
- abandon

Timer presets:
- 25
- 40
- 50
- 60
- 90 minutes

Default:
50 minutes

On completion:
- record actual study time
- update task
- update daily completed hours
- update backlog
- update projections
- update revision buffer
- update preparation risk

Show:

MISSION COMPLETE

Then:

> "X hours of future workload prevented."

Do not show distracting dashboard data during focus mode.

---

# GATE SUBJECT TRACKER

Subjects:

- Engineering Mathematics
- Discrete Mathematics
- Digital Logic
- Computer Organization
- Programming and Data Structures
- Algorithms
- Theory of Computation
- Compiler Design
- Operating Systems
- DBMS
- Computer Networks
- General Aptitude

For every subject track:

- coverage %
- estimated hours remaining
- PYQ %
- revision status
- projected completion date
- priority

Show:
- overall syllabus coverage
- total GATE hours remaining
- subject completion projections

Do not invent progress data.

---

# PERSISTENCE

All important state persists in LocalStorage.

Implement:

- Export JSON
- Import JSON
- Reset Data

Protect destructive reset with confirmation.

Handle invalid/corrupted imported JSON safely.

Use the versioned schema.

---

# SETTINGS

Allow editing:

- exam date
- sustainable daily study capacity
- minimum sleep
- gym duration
- college hours
- other fixed commitments
- remaining GATE hours
- subject coverage
- PYQ progress
- mock progress
- target rank
- target score

Target rank/score must never be used to fabricate a rank prediction.

---

# TESTING REQUIREMENTS

Use Vitest.

Write pure-function tests for:

- daily capacity
- backlog
- backlog propagation
- revision buffer
- task dependencies
- deadline handling
- recovery feasibility
- simulation immutability
- preparation-risk components
- preparation-risk score
- date boundaries

Also test core UI interactions where useful with React Testing Library.

---

# MVP STAGES

## STAGE 0
Architecture + master brief

## STAGE 0.5
Schema versioning + date/time handling

Implement:
- canonical date handling
- local timezone rules
- `schemaVersion`
- migration function structure
- date-related tests

Do this before building advanced domain features.

## STAGE 1
Foundation

Build:
- app shell
- dashboard
- countdown
- task list
- add/edit/delete
- categories
- planned/completed/remaining hours
- Zustand store
- basic navigation
- responsive layout

Do NOT build advanced forecasting.

Run and verify.

## STAGE 2
Backlog / debt engine

Implement domain calculations and tests.

Build the visible:
TODAY'S STUDY DEBT

card.

## STAGE 3
Study capacity + revision buffer

Implement:
- available study capacity
- GATE-specific capacity
- remaining GATE hours
- revision buffer
- health states

        ## STAGE 4
        Consequence simulator

        Implement:
        - Show Consequences
        - Skip 1/3/7/14 days
        - Protect Today
        - domino visualization
        - scenario comparison

## STAGE 5
GATE subject tracker

Implement full subject tracking and persistence.

## STAGE 6
Focus mode

Implement timer, current-task execution, session recording and completion effects.

## STAGE 6.5
MVP persistence + backup + QA

This is the MVP subset of the Stage 17 final self-audit checklist — every item here reappears there. Nothing in this list should be skipped when V2 eventually runs Stage 17.

Confirm:
- LocalStorage
- schema version
- JSON export/import
- reset
- refresh persistence
- production build
- unit tests
- no console errors
- no major broken interactions

# STOP AFTER STAGE 6.5

The MVP is complete.

Do NOT automatically implement V2.

At this point the user should use the application.

---

# V2 RULE

Only proceed when explicitly instructed.

V2 stages are:

7. Long-term trajectory engine
8. Trajectory visualization
9. Daily check-in + procrastination analytics
10. Consequence calculator
11. Weekly report
12. Modelled preparation risk refinement
13. Recovery engine
14. Advanced persistence/backup improvements
15. Full QA
16. UX/accessibility polish
17. Final self-audit

If V2 begins, still respect the scope kill switch.

---

# STAGE 7 — LONG-TERM TRAJECTORY

Track:

- planned study hours
- completed study hours
- GATE hours
- UT hours
- coding hours
- backlog
- syllabus coverage
- PYQ completion
- mock completion
- revision hours
- revision buffer
- average daily study
- average weekly study
- missed-task rate

When sufficient data exists, calculate:
- 7-day average
- 14-day average
- 30-day average

For each:
- planned hours/day
- completed hours/day
- completion rate
- GATE hours/day
- backlog generated/day

Scenarios:
1. CURRENT PACE
2. RECOVERING
3. TARGET PACE
4. CONTINUED PROCRASTINATION

Use actual recorded behavior where possible.

Milestones:
- today
- 30 days
- 60 days
- 90 days
- 120 days
- 30 days before GATE
- 14 days before GATE
- 7 days before GATE
- exam day

Calculate:
- GATE coverage
- PYQ coverage
- mock status
- revision hours
- backlog
- revision buffer

If insufficient historical data exists, say so instead of inventing a trend.

---

# STAGE 8 — TRAJECTORY VISUALIZATION

Main chart:

REVISION BUFFER OVER TIME

X-axis:
Today → GATE

Y-axis:
revision buffer hours

Lines:
- current pace
- target pace
- continued procrastination
- recovery

If a scenario crosses zero:

REVISION WINDOW LOST

Other useful charts:
- syllabus coverage trajectory
- backlog trajectory
- weekly study hours
- capacity vs required workload

Use calculated data only.

---

# STAGE 9 — DAILY CHECK-IN + PROCRASTINATION ANALYTICS

At end of day ask:

- GATE hours
- UT hours
- coding hours
- other hours
- planned tasks completed
- missed tasks
- reason for missed task

Reasons:
- YouTube/TV
- phone/social media
- college
- gym
- fatigue
- underestimated task
- unexpected event
- other

Store locally.

After enough data exists, show:
- most common derailment
- average lost time/week
- most dangerous transition
- most frequently postponed category
- average backlog/week

Do not infer patterns from insufficient data.

---

# STAGE 10 — CONSEQUENCE CALCULATOR

Create:

> "If I waste X hours today, what does it cost?"

Input:
hours wasted

Calculate:
- immediate backlog
- tomorrow impact
- 7-day impact
- 30-day impact
- revision-buffer impact
- syllabus impact
- PYQ/mock impact

Allow user to choose what category the time would otherwise have been used for.

Never convert it into fake rank loss.

---

# STAGE 11 — WEEKLY REPORT

Create:

THIS WEEK

Show:
- planned
- completed
- completion %
- GATE
- UT
- coding
- backlog
- revision buffer
- comparison with previous week

Identify:
- biggest positive change
- biggest negative change

Use actual recorded data.

---

# STAGE 12 — PREPARATION RISK REFINEMENT

Only attempt this stage if Stage 9's procrastination analytics show a specific, recorded mismatch between a risk component and actual outcomes (e.g. backlog risk consistently understates real slippage). If no such evidence exists yet, skip this stage entirely — do not refine the model speculatively.

Use the initial transparent risk model from Stage 0.

Do not invent a new weighting system.

Any refinement must:
- be explicit
- be documented
- preserve transparency
- remain a planning model
- never become a fake GATE-rank predictor

---

# STAGE 13 — RECOVERY ENGINE

Implement:

RECOVER

When backlog exists, calculate the least-damaging recovery plan.

Priority:
1. GATE prerequisites/dependencies
2. GATE PYQs/problem solving
3. UT deadlines
4. coding
5. lower-priority tasks

Never sacrifice minimum sleep.

Show:
- current backlog
- available capacity
- proposed recovery
- days required
- revised revision buffer
- protected work
- deferred work
- feasibility

If infeasible, say:

> "Current plan is mathematically infeasible."

Then identify the smallest actionable change(s) needed.

Do not silently alter:
- sleep
- capacity
- deadlines
- user settings

---

# STAGE 14 — PERSISTENCE / BACKUP IMPROVEMENTS

Improve:
- import validation
- schema migrations
- backup safety
- export metadata
- recovery from malformed data

Do not add cloud sync unless explicitly requested.

---

# STAGE 15 — FULL QA

Audit:

- TypeScript errors
- console errors
- broken routes
- broken buttons
- state synchronization
- LocalStorage
- calculations
- date handling
- timezone handling
- timer behavior
- simulation immutability
- responsive layout
- empty states
- invalid inputs
- negative values
- impossible schedules

Run:
- unit tests
- component tests where useful
- lint if configured
- production build

Fix issues; do not merely report them.

---

# STAGE 16 — FINAL UX / ACCESSIBILITY POLISH

Review as a real user.

The dashboard must immediately answer:

1. How much time remains?
2. What must I do today?
3. How much backlog do I have?
4. What happens if I postpone?
5. What should I start now?

Improve:
- spacing
- typography
- hierarchy
- desktop responsiveness
- mobile responsiveness
- loading states
- empty states
- animations
- accessibility
- keyboard navigation
- contrast

Do not add unnecessary features.

---

# STAGE 17 — FINAL SELF-AUDIT

Before declaring completion:

1. Run the app.
2. Create a task.
3. Edit it.
4. Complete it.
5. Start a focus session.
6. Complete a focus session.
7. Generate backlog.
8. Run a 7-day skip simulation.
9. Run recovery.
10. Change study capacity.
11. Verify revision buffer changes.
12. Change exam date.
13. Verify countdown changes.
14. Add subject progress.
15. Export data.
16. Reset data.
17. Import data.
18. Refresh browser.
19. Verify persistence.
20. Run production build.

Also verify architecture:

- one authoritative planning/calculation layer
- no duplicated business formulas in UI components
- dashboard/simulations/recovery/trajectory/risk use the shared domain layer
- calculated values are distinguishable from estimates
- forecasts identify insufficient-data states
- infeasible plans are reported rather than silently overloaded
- simulations cannot mutate real state

Do not claim anything works unless you actually tested it.

Final report:
- architecture
- important files
- commands
- tests completed
- known limitations
- recommended initial settings

---

# OPERATING RULE — EVERY STAGE

For every stage:

1. Inspect the existing implementation first.
2. Modify the existing project instead of rebuilding unnecessarily.
3. Implement only the requested stage.
4. Reuse the shared domain/calculation layer.
5. Run the application.
6. Run relevant tests.
7. Fix errors.
8. Check scope against the kill switch.
9. Summarize changes.
10. Stop.

Never replace working functionality merely to change its style.

Never silently begin the next stage.

Never add unrelated features.

If a stage is complete and the MVP is reached, stop.

---

# FINAL PRODUCT PRINCIPLE

The app is successful only if it helps the user perform the loop:

PLAN → STUDY → MEASURE → PROJECT → RECOVER

A smaller working app used every day is better than a sophisticated unfinished app.

When the MVP is functional enough to use:
**STOP CODING AND STUDY.**
