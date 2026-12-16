# Dormosaur 2.0 | Master implementation plan

**16 December 2026 · Hardened scope approved · Implementation in progress · Mobile first**

The product promise is simple. Open Dormosaur, see what happens next, and handle a change of plans in seconds. A student with no friends on the app, no paid plan and no interest in collecting rewards should still get an excellent daily planner.

## 1. Release decision

Plan all seven features in the requested priority order. Ship in independently reversible stages. The first public story is a day that changes when a professor cancels class. A student confirms the announcement, sees their new break and invites a friend to lunch. The following releases give students reasons to spend that break together, manage their allowance and make Dormo their own.

| Scope for first implementation | Includes | Planning estimate | Tradeoff |
|---|---|---|---|
| Minimal | Today and Live, manual one-day changes | 2–3 weeks | Stronger home, no screenshot or social reveal |
| **Balanced · recommended** | Above plus Screenshot to Action and private Circles | 5–8 weeks | Launches the complete story, holds four features for later |
| Hardened | All seven, expanded device and abuse testing, staged pilots and room art | 14–22 weeks | Largest asset and maintenance commitment, longest path to full scope |

Estimates assume one full-time engineer with part-time design, illustration and device QA support, existing backend access and timely feedback. They include verification, exclude store review and depend on early alarm and invite experiments. Re-estimate after the first milestone. The earlier 3–5 week estimate for Balanced was optimistic given the recurring alarm and privacy work. Keep security, consent and data integrity in every scope.

**Permission boundary.** Hardened implementation was authorized after this plan was drafted. After explicit scope approval, start with the Today prototype and technical checks below. Review the visual direction before applying it across the app. Publishing, production migrations and changes to external services require separate approval.

## 2. Findings from the current product

| Evidence in the repository | Consequence |
|---|---|
| `mobile/src/app/(tabs)/today.tsx`, `mobile/src/ui/next-card.tsx` and the Big Bite Today capture | The greeting takes two large lines. ENG 205 appears above and below four equal shortcut tiles. A student has to scan past the same class twice to find a deadline. |
| `mobile/src/lib/time.ts` | Next class looks ahead at offsets 0–6. After the only weekly class ends, the next occurrence can be missed and a configured user may see “Add your schedule.” Distinguish missing data from an empty day. |
| `mobile/src/lib/repo.ts`, `mobile/src/lib/notifications.ts` | Class days repeat and device alarms recur weekly. A single cancellation must leave next week's class and alarm intact. |
| `mobile/src/state/app.tsx` | Six data reads share one load. Optional social, budget and reward failures must never prevent the schedule from opening. |
| `app/api/deadlines/parse/route.ts`, `lib/copilot/time.ts` | Authenticated parsing, usage accounting and free-time calculations exist. Reuse their conventions. Resolve all dated changes consistently before offering free time. |
| `mobile/src/lib/kitchen.ts` and Today | Budget filtering exists. Today picks the first planned meal for a day and may fall back to unfiltered recipes. Match the current meal and suppress suggestions when constraints fail. |
| `mobile/src/ui/tab-bar.tsx`, `mobile/src/app/add.tsx` | Four tabs and a separate plus already work. Preserve familiar destinations while new features earn a permanent spot. |

These are source and saved-capture findings. Live database configuration, device delivery, student demand, retention, provider data retention and asset rights still need verification.

## 3. Today | The design brief

**Design the moment a student unlocks their phone while walking across campus.** The room, time and next useful action must be readable at a glance. Keep the personality in the illustration and language. Let the timetable do most of the visual work.

### A morning example at 8:38 AM

| Reading order | Proposed content | Interaction |
|---|---|---|
| Header | Tuesday, Dec 8 · Morning, Maya | Small profile control opens personal tools. Long names shorten or drop from the greeting. |
| Main panel | **Leave in 7 min** · ENG 205 · Modern Literature · Humanities 310 · 9:00–10:20 AM | Open the dated class with room, instructor, reminder and change options. The example assumes a saved 15-minute travel allowance. |
| Glance row | **2 classes** · **1 due today** · **Alarms** | Jump to schedule, filtered tasks or alarms. Counts have visible labels. |
| Rest of today | 10:20 AM · 2 h 40 min break · Plan break / 1 PM · CS 150 · Tech Center 118 / 11 PM · Problem set 4 | Open a break, class or task directly. Completed rows collapse into Earlier. |
| Context when useful | Lunch · Saved recipe and estimated cost | Open Kitchen. Hide this row when irrelevant. |

Show the primary panel, next timeline entry and any imminent deadline within the first viewport at 390 × 844 with default text. At large text sizes allow vertical growth. Never truncate a room change or time to preserve the layout.

### Visual direction

- Follow the existing Campus Departures dashboard notes. Use the mobile theme's quiet off-white background, dark ink and emerald. Give the main panel one deep green surface, clear white type and a small original Dormo illustration at the trailing edge. Preserve subject color as a line beside the course code. In dark mode use the existing dark surfaces with a distinct green panel.
- Use the current mobile type system. Start with a 28–32 sp semibold main line, 17 sp subject and room, 16 sp body and 13–14 sp metadata. Use tabular time figures. Keep 20 dp gutters, 16 dp panel corners and a 4/8 dp spacing rhythm. Reduce the illustration before squeezing content.
- A thin vertical line links the times. A small current-time marker anchors the eye. Breaks have breathing room and a text action. Use separators for rows. Reserve shadows for floating controls. Avoid decorative gradients, repeated badges, generic AI sparkles, extra progress rings and grids of equal cards.
- Dormo carries a bag before class, reads during focus and rests after hours. One pose per state. No looping idle motion. Use a brief 160–220 ms transition only when the state changes. Keep scroll position and focus stable. Reduced motion switches instantly.
- Preserve Today, Schedule, Kitchen, Settings and +. Replace the four shortcut tiles with the glance row and a labeled Tools action for Copilot, Widgets, Circles, Study and Baon. Surface Circles directly inside breaks. Put Dormo and My room in the profile. Add Announcement and Expense to + as their features ship. Keep essential actions within two taps and show only enabled tools.

### Live state rules

| Situation | Main message and action | Guardrail |
|---|---|---|
| First use | Add your first class · Scan or enter manually | Offer a useful task list if the student skips setup. |
| Before class | Next start, room and departure time | Without a travel preference show time until class. Never infer current location. |
| In class | Current subject and time remaining | Show the next room if classes are back to back. Silence discretionary nudges. |
| Between classes | “You have 45 minutes” · Plan break | Subtract travel and preparation first. Show the exact next start. |
| Last class finished | Next commitment or tomorrow's first class | Never infer attendance from elapsed time. |
| Free day | One upcoming commitment or a quiet day off | No forced productivity or invented urgency. |
| Changed or conflicting class | Updated room or time, or Review conflict | Show both entries until resolved. Keep the source date visible. |
| Offline or failed load | Last verified data with its age, or Retry | Never show “free” or onboarding from a failed fetch. |

Prioritize a time-critical change, then current class or departure, then a usable break. Surface a deadline due before the next class ends directly beneath the main line. Rank break choices by fit, urgency and user preference. Offer at most three, including rest. Let students dismiss one for the day. A 45-minute interval with a 15-minute walk allows 30 minutes. An eligible 25-minute focus block fits. A 35-minute recipe does not. Cooking also needs preparation, cleanup, equipment and an explicit indication the student can cook here.

### Design review and references

The baseline capture is `showreel/big-bite/assets/captures/today.png`. Compare against `design-system/dormosaur/pages/dashboard.md` and `mobile/src/design/theme.tsx`. UI/UX Pro Max informed the flat hierarchy, accessible controls and React Native checks. Retain the established emerald palette over the tool's generic teal/orange suggestion.

Refero's [Notion study](https://styles.refero.design/style/2bf4c61f-de10-4614-ba1b-20c0453bd2a9) describes hairline separation and sparse accent use. Its [Superhuman study](https://styles.refero.design/style/418b374a-be64-44f0-b17e-1d45308c7e62) describes restrained headings paired with expressive imagery. Adapt those principles using one small Dormo scene. External references were reviewed as written design notes. Visual review of the proposed screens is pending.

First review after approval covers morning, in-class, break, cancellation, evening, first use and failed load in both themes. Test with five students. Proposed gate is four of five identifying the next time and room within five seconds without prompting, and all five finding a changed room. Compare with the existing Today capture. Revise before broad implementation if the new layout is slower.

## 4. Delivery sequence and acceptance tests

Each phase ends with a working flow, visual review, automated checks and device evidence. Estimates are cumulative for the first three phases. Launch each subsequent feature independently when its gate passes.

### 1 · Dormosaur Live and the schedule foundation | Weeks 1–3

1. Capture the current screen and navigation baseline. Prototype Today with fixed sample dates. Check Expo SDK 58 and the installed Next.js guides before writing code. Verify actual database keys, policies, server reminder jobs and supported Android versions.
2. Separate recurring classes from dated changes. Identify an occurrence by owner, class ID and original local date in the student's schedule time zone. Store a cancellation, moved time, room or modality override against that key. Represent a makeup class as a one-off. Show “Only this date” and “Every week” explicitly. Default to one date when editing from Today.
3. Build a shared resolver for the mobile timeline, week view, Copilot, reminders and availability. If sharing code across builds is impractical, enforce identical outputs with shared fixtures. Include moved-in and moved-out events, sorted deadlines and the same weekday next week. Label exports as recurring templates or dated weeks.
4. Replace the affected repeating alarm with verified dated reminders. Prototype a rolling schedule within device limits. Refresh on edit, foreground and time-zone change. Test prolonged inactivity before relying on replenishment. If coverage cannot be maintained, keep the limitation visible and hold automatic alarm changes from release. Isolate class alarm IDs from Kitchen and focus timers.
5. Build Today from deterministic local rules. Recompute on relevant boundaries and foreground. Refresh optional sources separately. Keep private cached data scoped to the active account, clear it on logout and surface stale or unsynced state. No language model call on opening Home.

**Pass when** a Wednesday cancellation removes only that occurrence, the following Wednesday still alerts, a class moved over midnight appears once, and Today, Schedule and Copilot agree. Test overlaps, travel allowances, same-day edits, denied notifications, sign-out, reboot and a week with only one class. Verify no stale alarm silently remains after failure.

### 2 · Screenshot to Action | Through weeks 3–5

**Flow.** + → Announcement → crop screenshot or paste text → review proposed edits → select changes → apply → see updated Today. Offer Android share-in after validating cold start, authentication and duplicate delivery. Never read group chats in the background.

- Start with cancellations, room or online changes, moved classes, makeup sessions, new tasks and moved deadlines. Support English, Filipino and mixed-language samples. Keep manual correction free. Do not change existing scan quotas or billing without a separate product decision.
- Add a dedicated authenticated parse route using existing file checks, rate limits and structured outputs. Treat image text as untrusted. Disclose processing before upload, offer cropping, exclude raw content from logs and verify provider retention before pilot. Never use screenshot text as executable instructions.
- Show one before/after row per change, matching subject and absolute date, with a short source excerpt. A screenshot saying “tomorrow” requires the announcement date when unclear. Never assume upload date. Ambiguous classes, conflicting times and missing deadlines need explicit correction. Allow discard and partial selection.
- Revalidate ownership and versions at apply time. Commit selected database edits atomically using a per-user request key. Record a minimal change set for undo. Prevent duplicate writes and duplicate usage charges on retry. Reconcile device reminders separately with a visible repair action. Undo checks for newer edits before reversing anything.

**Pass when** a mixed announcement produces independently selectable changes, a repeated upload creates no duplicate tasks, and a stale edit cannot overwrite a newer one. Test at least 50 synthetic or consented redacted examples across supported languages. Measure dates, subjects and actions separately. Require zero silent writes, zero unresolved high-impact changes accepted and at least 95% exact dates on unambiguous evaluation cases before pilot.

### 3 · Circles | Through weeks 5–8

**Flow.** Plan break → Find friends → accept a short-lived link, QR or code → choose sharing → select friends → find a common vacant → send “Tara kain?” or a study invite → accept, decline or suggest another time.

- Show a compact list with “Available until 2 PM”, “Unavailable” or “Unknown”. Allow a manual busy override and invisible mode. Default to private. Preview exactly what a friend can see. With zero friends, keep solo break actions useful and offer one quiet invite link.
- Model mutual connections, private groups, individual sharing grants, blocks, invitations and responses. Joining a group never grants access to everyone's schedule. Authorize each participant on each read. Return permitted time intervals only, bounded to selected dates and hours. Keep subjects, rooms, dorms, tasks, spending and location private.
- Intersect open intervals after subtracting classes, accepted commitments, travel and manual blocks. Offer exact matches first, partial matches with explicit counts second. Treat stale or missing data as unknown. Recheck the slot on acceptance. Record accepted plans once and show conflicts instead of double-booking.
- Rate-limit invites, expire and revoke codes, add mute, leave, block and report. Make membership changes effective on refresh and invalidate cached access. Use generic lock-screen text. Start with preset invitations and in-app responses. No public feed, unrestricted chat or contact upload.

**Pass when** three students find the same common break on different devices, a blocked fourth account cannot retrieve it through direct requests, a revoked link fails and simultaneous acceptances create one plan. Verify a student can revoke sharing without leaving the app.

### 4 · Study Together | 2–3 additional weeks

**Flow.** Open a task or break → choose solo or Circle → select duration and break → start → finish, extend or leave → review progress. Use one large timer, small seated Dormo illustrations and a quiet participant strip. Keep task titles private unless explicitly shared. Avoid leaderboards.

Store sessions, membership and start/end timestamps. Derive remaining time from a common clock and resync after backgrounding. Solo timers work locally. Group sessions continue when the host leaves. Presence expires on disconnect. Make completion idempotent. Completing a timer never marks the assignment done automatically.

**Pass when** background, reconnect, late join, host departure and duplicate completion preserve the correct session and credit. A focus reminder must coexist with a cooking timer and a class alert.

### 5 · Baon | 1–2 additional weeks

**Flow.** Set a weekly or monthly allowance and reset date → add an expense using a numeric keypad and category → see remaining funds, days left and recent entries → edit or undo. Offer an optional Kitchen filter for meals within the student's chosen amount. Keep balances hidden on Today by default.

Use private periods and ledger entries in integer centavos. Distinguish actual spending, refunds, top-ups and estimated meal prices. Divide the available amount by remaining local days including today, rounding down. Show overspending plainly and avoid negative daily recommendations. Start each period fresh unless carryover is explicitly enabled. No bank connection or automatic expense on recipe view.

**Pass when** ₱840 over four days yields ₱210 per day, a repeated save counts once, an edited expense recalculates the correct period, and a planned recipe changes no balance. Cover month ends, leap day, refunds and offline retries.

### 6 · Raise your Dormo | 1–2 additional weeks

**Flow.** Profile → choose a Dormo → see the next unlock → complete an eligible action → preview or equip a cosmetic. Let students silence celebrations. Use small illustrated reactions after completion and a separate wardrobe. No hunger, decay or streak loss.

Define a versioned asset catalog, reward events, inventory and equipped slots. Start with a small original set of study, cooking and rest poses plus accessories. Deduplicate by source and achievement. Enforce ownership on equip. Avoid rewards for spending, repeated toggles or inviting strangers.

**Pass when** offline replays and task toggles cannot duplicate an unlock, a missing asset falls back gracefully and a student who disables rewards loses no planning functions.

### 7 · Virtual dorm rooms | 2–4 additional weeks

**Flow.** Profile → My room → choose an owned item → preview placement → save or undo → optionally share a read-only view with selected friends. Begin with an illustrated room and fixed desk, wall, floor and shelf positions. Provide tap-to-place and an accessible list alternative to dragging.

Persist a versioned layout referencing owned catalog items. Validate slots, layers and ownership before saving. Handle simultaneous edits with a reload or keep-my-draft choice. Visitors get a sanitized room snapshot. No student photos, real addresses, free-text signs or public room search. Load full art only on entry.

**Pass when** layouts survive reinstall, blocked visitors immediately lose future access, invalid items cannot be placed and low-memory devices can exit without losing a draft.

Allow another 2–3 weeks in Hardened for cross-feature regression, pilot feedback, art revisions and staged rollout. Asset production can overlap engineering. If illustration work slips, keep room features disabled without delaying the planner.

## 5. Engineering and release controls

| Area | Implementation contract |
|---|---|
| Data | Add migrations in dependency order. Start with dated changes and change history, then connections and grants, sessions, ledger, inventory and layouts. Test migrations on disposable data and check old clients. Avoid destructive rewrites. |
| Access | Owner-only row policies by default. Keep social projections separate from raw tables. Test anonymous, owner, friend, stranger, revoked and blocked access. Include account deletion and cache cleanup in every phase. |
| Reliability | Give each feature an independent switch. Disable new writes first on rollback. Continue reading existing dated changes so cancelled classes cannot return unexpectedly. Reconcile pending reminders after recovery. |
| Notifications | A single preference screen separates academic, social and focus alerts. Respect quiet hours and deduplicate local and server deliveries. Never report an alert as scheduled without checking device results. |
| Performance | Measure cold start and Today usability against the existing Android build on the same device. Investigate a regression above 10%. Keep room art, presence subscriptions and scan processing off the launch path. |
| Visual QA | Compare saved screens at 320, 390 and 430 dp plus tablet and landscape. Test light and dark, long names, 200% type, TalkBack, VoiceOver where supported, keyboard access and reduced motion. Target 48 dp Android controls, 8 dp separation, 4.5:1 normal text and 3:1 large text and meaningful controls. |
| Recovery | Every network screen needs loading, empty, offline, permission-denied, expired and retry states where applicable. Preserve form input, return focus to the triggering control and explain what was actually saved. |

### Verification before any release claim

1. Record a pre-change baseline. Run root npm run typecheck, npm test, npm run lint and npm run build. In mobile run npx tsc --noEmit, npx expo lint and npx expo-doctor. Add pure rule fixtures, API contract tests, database policy tests and multi-device scenarios as the features land. Report actual output and separate existing failures.
2. On a physical Android device, exercise scan → correction → one-day change → reminder reconciliation → break → invitation. Repeat offline, with permissions denied and after account switching. Check current Kitchen, scanner, Pro, login and wallpaper paths for regressions.
3. Pilot with 10–15 consenting students for two school weeks before broad exposure. Compare Today comprehension, corrections per scan, invitations accepted, repeat planning days and seven-day return against the existing baseline. Treat small samples as directional. Track aggregate events only with consent. Exclude screenshots, names, exact schedules, rooms and financial amounts.
4. Stop rollout for any unauthorized disclosure, lost class, unrecoverable duplicate, incorrect cancellation or unexplained reminder regression. Exercise rollback with old and new clients. Keep a dated release checklist and refresh launch footage from the verified build before making public claims.

## Test build status · 16 December 2026

Today, Schedule, dated Copilot queries and device reminders use one-day edits. Changed classes use 35 days of local reminders replenished on foreground. Original recurring entries survive cancellation and restore. The scanner offers class drafts and a separate deadline review. Baon supports editing entries. Dormo tracks the highest completion count, and room finishes support undo.

Circles supports private one-use connection codes, two-hour availability snapshots, half-hour overlap, individual invitations, responses, blocking and optional palette sharing. Shared study uses an expiring code and common finish time. Save and restore are explicit snapshot operations under Tools, with version checks. The live server requires migrations 0004 and 0005 in order. They have only been exercised in disposable PostgreSQL. Do not apply them to production without separate authorization.

### Try locally

Run the mobile Expo project with EXPO_NO_DOTENV=1 and no public Supabase variables to try the seeded demo. Use Today → Tools. Real accounts, cloud features and the announcement model require configured services. A mobile bundle export does not replace the downloadable APK.

### Remaining release gates

- Automatic multi-device synchronization, atomic mixed announcement batches with conflict-aware undo, share-in and the redacted scanner evaluation set.
- Group event coordination, reporting, participant presence, full room visits, server-verified cosmetic ownership and broader original artwork.
- Test notification delivery across restart and long inactivity, denied permissions, multiple devices and offline transitions. Verify the alarm schedule on a physical Android device before promoting this build.
- Complete accessibility and pilot checks, resolve Expo dependency alignment and review the remaining moderate audit advisory. This is a test build.
