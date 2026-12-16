# Dormosaur launch film · production prompt

You are the motion director, editor, and sound designer for Dormosaur. Produce the finished **60.000-second landscape launch film** for **Dormosaur’s biggest update yet**. Deliver a 1920 × 1080 master at a constant 30 fps, exactly 1,800 frames from first image through the final brand hold. Promote the redesigned mobile experience to college students. Let viewers see how Dormosaur helps them get from their next class to dinner. Give Kitchen and its 200 dorm-friendly recipes the biggest visual payoff.

## Direction from the supplied video

Open `v1c044g50000d83kfvvog65h79b6qqg0.mp4` and watch it through with audio. In T3, its saved path is `C:/Users/LEGION/.t3/userdata/attachments/b26aef66-8fef-4303-b1a5-70c4b186bb0d-79a5eff6-354f-4203-8c64-579a7c4642b1-mp4.mp4`. The reference runs 37.07 seconds, with its editorial sequence ending at 33.07 seconds. The narration carries the edit through about 32.6 seconds, at roughly 180 words per minute. Adapt the following mechanics into a Dormosaur film with its own compositions and timing.

| Reference time | What to carry into Dormosaur |
| --- | --- |
| 00:00–00:07.8 | The opening question assembles a phrase at a time. A compact timer changes shape, then a Notes-like panel gets a tight punch-in right when its detail matters. Open just as quickly and use Today as the first readable payoff. |
| 00:07.8–00:16.3 | The stage flips to black around a single search pill, then returns to a light stage with expanding message bubbles. Use a single Dormosaur green-to-light stage change to mark the move from school to Kitchen. |
| 00:16.3–00:21.8 | A compact preview expands, tips away, and hands off to one big typographic idea. Give “200 dorm-friendly recipes” the same clarity and space. |
| 00:22–00:27.5 | A dot extends into a pill and opens into a product card. The product image stays recognizable through the collapse into a status pill. Carry one real recipe thumbnail from the Kitchen grid into its matching detail screen. Let the image and shape move together, then settle long enough to read. |
| 00:27.5–00:33.1 | Short graphic accents and a timeline insert lead into the creator’s mark. Build an original Dormo and wordmark finish with the Android CTA still visible at the last frame. |

Use one clear focal point per frame. Alternate between a readable full screen and a close crop of the actual control the voice is describing. Build transitions from shared edges, thumbnails and shapes. Use brisk starts, smooth settling, and restrained overshoot. Hold each result long enough to recognize it on a phone-sized video player. Keep the graphic stage primarily warm off-white and deep green, with limited mint accents and the food photos providing most of the color. Let official Dormo artwork punctuate the reveal and final brand beat. Use Claude Design if available and useful for comparing storyboards or typography treatments.

## Ground the film in the current mobile build

Work from `C:/Users/LEGION/Documents/DORMOSAUR`. Use the current Expo app in `mobile/` as the source for Today, Scan → Review → Schedule, Tasks, Kitchen search, recipe details, Ingredients/Grocery, and Cook Mode. Start in Expo demo mode and capture with synthetic student and timetable data. Keep the visible interface authentic at every step. The existing landing shots can guide framing, but check them against the running app before reuse. The Today shot predates the current tab layout, and some shots contain camera chrome or personal labels. Keep details such as recipe photos, copy, icons, and controls faithful to the app. If a shot cannot be captured as scripted, use a verified in-app action and adapt its narration and animation together.

- **Mobile source.** `mobile/src/app/(tabs)/{today,schedule,kitchen}.tsx`, `mobile/src/app/{scan,tasks}.tsx`, and `mobile/src/app/recipe/[slug].tsx`.
- **Brand and food.** `mobile/assets/images/icon.png`, `mobile/assets/mascots/`, and `mobile/assets/kitchen/`. Use app colors from `mobile/src/design/theme.tsx`. Use bundled Plus Jakarta Sans for editorial typography from `showreel/assets/fonts/` and keep the native type in the screen captures.
- **Existing shot references.** `public/landing/app-today-v2.webp` and `public/landing/screens/app-{schedule,tasks,kitchen}-v2.webp`.
- **Production scaffold.** Read `showreel/AGENTS.md` and inspect `showreel/` before building a new editable composition in a dedicated launch-film folder.
- **Claims.** The checked mobile catalog has 200 recipes and 200 photos. Say “200 dorm-friendly recipes.” Show costs as estimates per serving. For Grocery, use the recipe’s **Add missing to grocery** action. Weekly meal-plan grocery sync is a separate Pro feature. Use **Download free for Android** as the CTA.

## Timed storyboard and voiceover

Use this as one continuous English read, about 160 words. Timing marks are edit targets. Lock the selected voice take first, get word-level alignment, and fine-tune cuts around the actual delivery. Start speech on the opening beat and finish the CTA around 59.2 seconds so the brand sting can resolve on the last frame.

| Time | Voiceover | What the viewer sees and hears |
| --- | --- | --- |
| 00:00–00:04.1 | “Your next class, three deadlines, and no idea what’s for dinner?” | Three quick phrases with three anchored visual cues drawn from the captured class card, task list, and dish photo. The question lands with a short percussive accent. |
| 00:04.1–00:10.5 | “Meet Dormosaur’s biggest update yet. Open the redesigned app and see what’s next on Today.” | Dormosaur icon and Today appear together. Bring the real next-class card into focus. Hold enough of the full screen to establish the redesigned navigation. |
| 00:10.5–00:18.1 | “Got a timetable screenshot buried in your camera roll? Scan it, review your classes, and add them to your weekly schedule.” | Show the sample timetable entering the real scanner. Cut through Review into Schedule, matching one course row to its weekly calendar block. Give the confirmation a soft chime. |
| 00:18.1–00:24.5 | “Open Tasks to see what’s due this week, from your next assignment to the end-of-term project.” | Cut from the calendar block to a real upcoming task with a matching shape or color. Show the week’s priorities and pause on one readable due date. |
| 00:24.5–00:32.0 | “Then head to Kitchen. There are two hundred dorm-friendly recipes, and you can search by dish or whatever ingredient you already have.” | Change stages into the real Kitchen grid, land a large **200 dorm-friendly recipes** headline, then show one actual ingredient search. Let the food photos do the work. |
| 00:32.0–00:39.8 | “Pick a dish and check what you’ll need, how long it takes, and the estimated cost per serving, all before you start.” | Expand one real thumbnail into the same dish’s detail hero. Land the recipe’s time, equipment, and peso estimate with short, separate highlights. Keep the values visible. |
| 00:39.8–00:47.2 | “Check off what you already have and add what’s missing to your grocery list, so you know what to pick up.” | Show the ingredient checklist and the real **Add missing to grocery** action, then match the same ingredient into Grocery. Use a quiet tap and a confirmation tick. |
| 00:47.2–00:55.1 | “When you’re ready to cook, follow one step at a time, with a built-in timer right where you need it.” | Use Cook Mode for the same dish. Show one readable step and activate its timer. Let the timer or progress shape motivate the transition into the final icon. |
| 00:55.1–01:00.0 | “Your classes, deadlines, and dinner, together. Download Dormosaur free for Android.” | Reveal the official icon, Dormo and wordmark. Hold **Download free for Android** for at least the last 3 seconds. Play one short branded sting under the ending and resolve at exactly 01:00.000. |

## Voice, music, and sound effects

- **Voice.** Use my configured ElevenLabs account and the exact library voice **Hope - upbeat and clear**. Audition two or three takes for a warm, bright, confident product-explainer read. Direct the promise, number, and CTA with a natural lift. Say “two hundred” clearly and check that “Dormosaur” sounds like “DOR-muh-sore.” If the exact library voice is unavailable to the account, audition the closest upbeat, clear voice and identify the selection in the handoff. Use the [ElevenLabs voice listing](https://elevenlabs.io/voice-library/hope) and [speech timing output](https://elevenlabs.io/docs/api-reference/text-to-speech/stream-with-timestamps) where available.
- **Music.** The reference suggests a roughly 120 BPM electronic pulse with a sparse opening and denser bright ticks under the explanation. Choose or create commercially cleared instrumental music in that lane. Use the exact track only if its identity and usage rights are confirmed. Start the bed immediately, bring in the groove with the update reveal, lift it into Kitchen, and give the end card a deliberate cadence with an original low accent. Keep music underneath natural breaths and between every phrase.
- **SFX and mix.** Sync a small set of distinct sounds to meaningful events. Use dry clicks for real taps, a short air movement for the thumbnail morph, and light confirmations for successful actions. Find the pocket between words. Keep narration consistently in front with gentle music ducking, clear consonants and clean peaks. Audition on headphones and phone speakers. The final must have **zero dead air** from 00:00.000 to 01:00.000. Keep normal breaths inside the continuous bed and resolve the final audible cue at the cut.

## Delivery and final verification

Render the H.264/AAC MP4 and include the editable source plus separate VO, music, and SFX stems. Record where the captures, voice, music, and effects came from. Before delivery, watch the rendered master from beginning to end at normal speed, then review the busiest section at a small player size. Check that each advertised feature has an on-screen action or result, the real app text stays readable, all sound cues land cleanly, and the CTA holds. Verify 1920 × 1080, constant 30 fps, exactly 1,800 frames and 60.000 seconds with `ffprobe`. Check the final audio for silent sections, including the start and end, and listen through transitions to catch perceptual gaps. Fix anything that fails and rerender. Hand back the tested master, editable project, and media sources.
