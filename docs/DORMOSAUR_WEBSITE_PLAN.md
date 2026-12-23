# Dormosaur website redesign

**Proposal for approval · 18 December 2026**  
Scope covers the public website, help guides and staff sign-in presentation. The mobile app supplies the footage. Changes to app behavior, private dashboards, authentication, releases and deployment stay separate.

## The idea

**Your class schedule, from one photo.** Keep this promise. Then show what happens when the day changes.

A student imports Tuesday’s timetable. The 11 AM class gets cancelled. A gap opens. A friend is free too. They make lunch plans, then start a study timer. That single gap gives Circles a reason to exist on the homepage. Carry the same sample student, class colors, times and wallpaper through the whole story.

The signature transition is a **free hour**. A class clears from the timetable, the space holds for a beat, then two availability windows overlap. The overlap becomes the real Circles invitation. Use this once. It should be the moment someone remembers.

## What I found

I inspected [production](https://dormosaur.xyz/) at 1168 × 730, 390 × 844 and 320 × 720, reviewed the supplied desktop screenshots, checked public routes, and compared them with the current checkout. Viewports simulate layout only. Device-specific behavior still needs device testing.

| Evidence | Design consequence |
| --- | --- |
| At 1168 × 730 the floating desk scene and headline fill the first screen. Only the header download is visible. At 320px it overlaps the brand. | Put the main action beside the promise on desktop and ahead of the phone on mobile. Collapse the narrow header to icon, action and menu. |
| The first-visit intro sets a 1.3–2.6s wait before its exit. The phone uses a still. | Show the headline, action and poster immediately. Move the shutter effect into the phone. |
| The ranking animates for 1.35s with fixed times and percentages. At 390px its right edge clips and names truncate. | Retire the leaderboard. Show the actual work saved. |
| At 390px the scanner heading begins about 5,649px down. The install heading starts around 11,837px. The global motion button overlaps content in all four areas. | Move scanning directly below the hero. Combine the feature cloud, tiles and repeated phone showcases. Put motion settings in navigation and playback controls on media. |
| The scanner automatically changes state after 950ms. On phones the result sits below four format buttons. | Keep the input and the outcome together. Let visitors pause, inspect and replay. |
| The install tutorial separates the active instruction from its phone by other steps and controls. Its simulated download reads “Download complete”. | Keep one instruction adjacent to one clearly marked demonstration. Never imply that the visitor’s device has finished a download. |

## Proposed homepage, in reading order

### 1. Hero · “Your class schedule, from one photo.”

Desktop uses a roughly 45/55 split. On the left, a short headline, one sentence, **Download for Android** and **Watch the 20-second tour**. On the right, a crisp Android phone on warm paper. Keep the green backpack and alarm clock as edge framing. Save the rice cooker for Kitchen. No objects covering the screen.

On phones, lead with the promise and action, then a wide, readable crop of the app. The poster shows a populated Today screen. A short silent sequence shows the paper schedule slip into the phone, then settles on the next class. Stop there. The tour is optional, captioned and user-initiated. Keep the download usable before any media loads.

### 2. Screenshots 1 and 3 · “Skip the typing. Check your week.”

Merge the race and scanner into one interactive demonstration. The first frame places a sample timetable next to its finished week. Select **Watch import** to see the real steps. No personal upload required.

| Time | Direction |
| --- | --- |
| 0–2s | Enlarge one row of the example portal screenshot. Hold long enough to read the class, room and time. |
| 2–4s | Show the actual import interaction. Match the highlighted row to the corresponding draft. Indicate any time compression. |
| 4–7s | Pause on review. Show a room correction and confirmation so students know they can fix mistakes. |
| 7–10s | Land on the weekly grid. Emphasize the same class, then hold the result. Offer replay and a full-screen view. |

Desktop shows source and result side by side. Mobile uses one fixed-size media area with **Original / Review / Week** controls. A compact source chooser switches screenshot, PDF, photo and text examples without pushing the result away. Use matching samples for every format. Record the primary journey first. Secondary formats may use real selectable frames.

Drop “No. 1”, the invented race order and fixed speed comparisons unless evidence supports them. Verify the school count, quotes, scan limits and offline claims against the release. Put recipe counts next to food and alarm details next to reminders.

### 3. Screenshot 2 · “Make it yours.”

Replace the moving feature labels and tilted sample cards with a working preview gallery. One generous phone preview anchors three choices. Each choice changes the same student’s day.

- **Today** shows the next room, then a task checked off in the real interface.
- **Home screen** shows real Android widgets. Select an available style and watch the same class reappear with the new appearance.
- **Wallpaper** switches among three actual exports. Keep time and system areas clear. Label a static wallpaper separately from a widget that updates.

Use a warm paper base, forest ink, a pale mint field behind Today and a light sky field behind personalization. Let the chosen wallpaper supply the saturated color. Show selected state with a check and label. Keep the preview stable while switching. On mobile, controls sit directly above it, with tap and keyboard equivalents for swiping.

### 4. Circles · “Class cancelled. Who’s free for lunch?”

Give Circles the page’s strongest contrast change, a deep forest background with cream type and yellow time markers. Show a dated cancellation, then a shared break, an invitation and acceptance. End on **Focus together** with the shared timer. On desktop, two views converge on one time. On mobile, use sequential close-ups with the time anchored in place.

Show the privacy control before sharing. In the current source, free-time sharing turns off after two hours. Show shared availability without exposing a friend’s full timetable. Use fictional identities and inactive codes. If unavailable in the downloadable build, clearly label this section **Preview** and keep it out of install promises.

### 5. Beyond class · “What can I cook with eggs and rice?”

Bring back the hero’s rice cooker here. Show a real ingredient search, dish selection, cooking step and grocery action. Use food photography against warm butter paper. Follow with a compact, selectable library covering tasks and syllabus import, alarms, meal planning, Ask Dormo and other verified tools. Give each one useful example and a direct guide link.

Keep a small **What’s new** area for changes between releases. Check dated changes, announcement scanning, Circles, Focus, Baon, Dormo progression, room customization and backup against the actual build. Roadmap entries alone do not qualify. Map each to Android, web, preview or unavailable before writing copy.

### 6. Trust, install and closure

Keep a short, readable set of approved student quotes and verified school evidence. Remove competing marquees. End with one installation experience, a short FAQ and a useful footer. Group links by getting started, using Dormosaur, help and privacy. A small resting Dormo closes the page.

**Screenshot 4 — “Get to your first class.”** One active step, one visual, one next action.

1. **Get the app.** Android gets the current APK button. Desktop gets a QR code to the official install guide, copy link and direct download. Only offer browser access once verified. On unsupported devices, explain availability plainly.
2. **Open the file.** A short, pausable Android recording shows Downloads and the system install prompt. Add a branch for a blocked installation and link to device-specific help. Keep version, size, publisher and expandable checksum details available.
3. **Set up your week.** Show sign-in with demo data, import, review and the first reminder. Keep notification troubleshooting beside the relevant step.

On desktop, keep the viewer beside the selected instruction. On mobile, place the clip inside the open step. Remove the duplicate step buttons. Preserve the last selected step when visitors return from Downloads. Never advance on a timer. Provide a text-only path and a direct link to each step.

## Art direction and motion

Use the existing Campus Departures palette from [the project design system](../design-system/dormosaur/MASTER.md). Paper #F4F4E9, forest #2F7356, ink #26362C, night #173A2C and highlighter #E5C75D. Use semantic tokens. Keep yellow for emphasis with dark ink. Reserve pink and lilac for actual subject colors. Set headlines and controls in Geist Sans, times in Geist Mono, and use the current italic serif sparingly for an occasional human aside. Use the approved Campus Buddy V3 poses at meaningful moments.

Adapt the visual rhythm of [Reelmark’s media strip](https://motionsites.ai/design/reelmark-v2) for selectable wallpaper previews and the [Scootch footer](https://www.footer.design/sites/scootch) for a direct FAQ-to-footer ending. Both were inspected in their galleries.

- Buttons respond in 120–180ms. Preview changes take 220–320ms. Reserve 450–650ms for the class-to-break transition. Keep controls stationary.
- Use natural scrolling. Avoid pinned multi-screen sequences, full-page loaders and automatic tutorial changes. Offset anchors for the sticky header. Preserve back navigation and focus.
- One moving scene at a time. Pause offscreen and in hidden tabs. Honor system reduced motion, save the site preference, and provide still sequences, captions and replay. Never autoplay sound.

## Remaining website routes

| Surface | Upgrade |
| --- | --- |
| [Help](https://dormosaur.xyz/docs) and article template | Put search and the most common tasks first. Add device labels, numbered steps, matching stills, optional clips, troubleshooting and next actions. Reuse the install guide component. |
| [About](https://dormosaur.xyz/about) | Tell the student story with one annotated day, the mascot and real app moments. |
| [Support](https://dormosaur.xyz/support) | Offer setup, account, scan and alarm shortcuts. Make contacting support immediately discoverable. Preserve form fields, drafts on error and clear submission feedback. |
| [Privacy](https://dormosaur.xyz/privacy) | Use readable line lengths, jump links and plain-language summaries alongside the complete policy. Check Circles disclosures against actual behavior. |
| Staff sign-in and error pages | Align spacing, focus, contrast, input feedback and recovery links. Keep staff screens quiet. Audit authenticated admin pages separately once accessible. |

## Production plan

1. **Inventory and prototype.** Preserve pending local edits. Check release metadata, available app builds, media rights and claims. Review the installed Next.js guides. Prototype the hero, scanner and Circles transition at 390px and 1440px before extending the style.
2. **Capture and edit.** Review [existing capture provenance](../showreel/circles/SOURCES.md). Use an isolated demo account and a consistent example week. Record real app actions for the tour, import, personalization, Circles, Kitchen and install chapters. Use Android hardware or an emulator for system prompts and launcher behavior. If unavailable, keep those parts as labeled previews or text until verified. The existing 90-second film uses staged data and audio pending rights review. Reuse cleared visuals only.
3. **Build the shared components.** Adapt the current landing components, navigation, footer and device actions. Create one accessible media player, one chapter selector and one shared tutorial. Retain existing URLs, anchors, release metadata and backend contracts. Reuse the current motion library.
4. **Apply across routes.** Update guides and shared pages, then reconcile headings, metadata, FAQs and calls to action with the verified platform list.
5. **Verify and review.** Deliver a local preview, device screenshots, media inventory, before/after measurements and actual lint, typecheck, test and build output. Publishing requires separate approval.

### Acceptance checks

- Test 320, 360, 390, 430, 768, 1024, 1366, 1440 and 1920px, landscape, keyboard, zoom, touch, Android Chrome and iOS Safari. No clipped headings, covered controls or horizontal page overflow. Aim for 44px touch targets and WCAG AA contrast.
- Ensure a first-time visitor can find the download immediately, inspect a scan correction, distinguish wallpaper from widgets, explain what friends can see and recover from a blocked install.
- Serve responsive posters first. Defer video downloads until near view or requested. Target ≤250 KB for the hero poster and ≤2 MB per short mobile clip. Test slow connections, data saving, failed video and reduced motion. Target LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 at the 75th percentile where field data exists. Report lab results separately.
- Validate all links, APK destination, QR and copy behavior, tutorial resume, search, support states and auth redirects. Keep real support submissions and production changes out of testing.

### Separate access findings

Signed out, both [custom domain](https://dormosaur.xyz/admin) and [Vercel](https://dormosaur.vercel.app/admin) reached their own staff sign-in with the admin return path. No Vercel-only restriction was demonstrated. A separate investigation should reproduce the signed-in failure and inspect callback allowlists, session cookies and role checks before changing anything.

[The proposed browser app](https://app.dormosaur.xyz/) returned `404 DEPLOYMENT_NOT_FOUND` during review. Keep web calls to action and availability claims disabled until the destination works.

## Approval options

Estimated hands-on work assumes access to usable builds and demo data. Device availability, external account fixes and publishing are separate.

- **Minimal · 1–2 days.** Homepage and four priority sections with existing captures. Limited new footage and no full secondary-page pass.
- **Balanced · 4–6 days, recommended.** Full public site, refreshed help templates, staff sign-in visuals, real feature clips, short tour, accessibility and responsive verification.
- **Hardened · 7–10 days.** Balanced plus wider physical-device testing, additional platform-specific recordings, automated visual regression coverage and performance budgets in CI.

**Status: awaiting scope selection and permission.** No implementation or recording has started.
