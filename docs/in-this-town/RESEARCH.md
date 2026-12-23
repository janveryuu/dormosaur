# Production research  ·  Let’s Eat Sometime

## Reference study

I watched and listened through the supplied 86.4-second *IN THIS TOWN 2.mp4*. FFprobe reports 720 × 1280, 30 fps H.264 and AAC. The reference is available locally in the owner’s Downloads folder. It is excluded from the ZIP.

| Reference time | What happens | How our version uses it |
|---|---|---|
| 0–6 s | Aerial plunge, yellow word captions, a rule with an immediate demonstration | A hill blinks. A promise physically doubles a dino. A shared bite reverses it. |
| 6–18 s | The camera visits town characters to show unequal outcomes | Cut from a pocket-sized dino to a jeepney stop named after a foot. |
| 18–25 s | First-person confession makes the absurd rule personal | The friends once split a single egg. The viewer learns what Mia misses. |
| 25–40 s | Two schemes fail in different ways | Bad dates, three growing promises, then the loophole with the portrait. |
| 40–52 s | Quiet walk, sound cue, discovery of someone working alone | An empty chair and two spoons reveal the other half of the story. |
| 52–72 s | A payoff makes earlier characters and sounds return | The shared break, double tap and bunny ears bring back the spoons. |
| 72–86.4 s | A large reversal, then a small final callback | Tiny Dormo gets the whole egg and prevents the next growth spurt. |

The reference has a bright, quick voice, dry asides, very short quoted reactions, a light repeating musical phrase and metallic gain sounds. It uses concentrated yellow captions near the middle of the vertical frame. Don’t import the money economy, named cast, footage, voice sample or basketball plot.

## Which skill to use

**Best overall fit** — [playlikemen/roblox-reels-skill](https://github.com/playlikemen/roblox-reels-skill/tree/fd5397d9f4dd28640caabd70c4ccf7bcf8c03047) at commit `fd5397d9f4dd28640caabd70c4ccf7bcf8c03047`. I inspected the README, three skill files, selected direction notes and the notices. The project’s existing renderer and the skill’s Three.js method can share one timeline. I did not execute its code. The ZIP’s `reference-only/` folder contains selected text files with original notices and licenses, saved as inert TXT files. It’s a reading pack, not a complete installation. Scripts, example films, bundled audio and automated installers are excluded.

| Source | Use here | Cost or limitation |
|---|---|---|
| [roblox-reels](https://github.com/playlikemen/roblox-reels-skill/tree/fd5397d9f4dd28640caabd70c4ccf7bcf8c03047/skills/roblox-reels) | Use the 3D staging, timed words, still-frame review and export checks. | Adapt its 30–60 s target, local TTS and multiword captions to the longer supplied reference. |
| [roblox-in-this-town](https://github.com/playlikemen/roblox-reels-skill/tree/fd5397d9f4dd28640caabd70c4ccf7bcf8c03047/skills/roblox-in-this-town) and [original authors](https://github.com/laSenu/roblox-in-this-town) | Rule writing, staging, eye-lines and timing a reaction. | Studio-specific instructions require a different setup. Use only the direction notes here. |
| [captions](https://github.com/playlikemen/roblox-reels-skill/tree/fd5397d9f4dd28640caabd70c4ccf7bcf8c03047/skills/captions) | Word timing and checks for social platform overlays. | The upload calls for centered yellow captions. Override the default lower white text. |
| [ElevenLabs official skills](https://github.com/elevenlabs/skills/tree/main/text-to-speech) and [timed speech API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) | Generate once after approval, save alignment and group characters into words. | Uses credits. Check voice access and commercial terms for the selected account before release. |
| [Remotion ThreeCanvas](https://www.remotion.dev/docs/three-canvas) and [frame timing](https://www.remotion.dev/docs/use-current-frame) | One seekable 3D scene with consistent rigs. | Requires compatible Three.js, React Three Fiber and @remotion/three packages. Verify [Remotion licensing](https://www.remotion.dev/license) for the production team. |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Existing films make a good reference for audio management and phone presentation. Optional for separate promo cutdowns. | A second master timeline complicates caption and camera sync. Keep this film in Remotion. |
| [FFmpeg](https://ffmpeg.org/ffmpeg-filters.html) and [FFprobe](https://ffmpeg.org/ffprobe.html) | Audio metering, encode checks and contact sheets. | Inspect captions, hands and props by eye too. |

**Other repos considered** — [29Sandesh](https://github.com/29Sandesh/roblox-in-this-town) targets Antigravity and Studio MCP. [aaksa](https://github.com/aaksa/robloxanimax) adds Meshy and Blender, useful when a model pipeline is already in place. [bibek0k](https://github.com/bibek0k/Roblox-Shorts-Engine) has promising browser-based staging but a [custom engine license](https://github.com/bibek0k/Roblox-Shorts-Engine/blob/main/LICENSE). For this brief the first choice has fewer handoffs. This is a source review, not a benchmark of rendered output.

## Audio evidence

- The [matching @neyroblox23 post](https://www.tiktok.com/@neyroblox23/video/7712482559254400286) has the same premise and approximately 1:26 duration. [MakeViral’s music table](https://www.makeviral.ai/tools/in-this-town-ai-video-generator) reports a Shazam match to **saztt — PESADILLAS** for that particular story. [Spotify lists it as track 4 on VULNUS](https://open.spotify.com/album/2M3b1Mmew0EOiaqoADtLBj). The catalogue entry confirms the track exists. It does not verify the underlying sample, mix or edit used in the MP4. I did not independently fingerprint the music. Ask for the cleared matching instrumental or compare against the authorized master.
- The same analysis associates **TEMPOREX — Numbers** with a different creator’s clips. The [repo’s audio notice](https://github.com/playlikemen/roblox-reels-skill/blob/fd5397d9f4dd28640caabd70c4ccf7bcf8c03047/THIRD_PARTY_NOTICES.md#audio) explicitly notes the lack of supporting audio-license statements. Keep unverified audio out of campaign files.
- The ElevenLabs workspace lists **Bella** `hpp4J3VqNfWAUOO0d1Us`. This matches `showreel/circles/source/continuation.json`. Its bright, clear narration makes it my first audition for the uploaded version. Some guides suggest pitched-up Adam for the original trend. That doesn’t establish the narrator in this upload. If Bella sounds too polished, audition **Adam** `pNInz6obpgDQGcFmaJgB` with a modest speed and pitch lift on the same two lines, then choose by listening. No cloned voices or paid takes are included.

## Project evidence and setup

- Read `mobile/src/app/circles.tsx` (BreakCard, InviteSheet and PlanCard) and `mobile/src/lib/circle.ts` (openSlots, refresh). Half-hours are based on free time in the next 24 hours. The UI looks up eligible friends by slot. A single eligible friend produces “Invite Kai.” Refresh can be periodic. The vendor exchange happens at 12:35 PM, placing tomorrow’s noon within the window.
- Verify endpoint availability on the release build. The project plan `docs/DORMOSAUR_2_MASTER_PLAN.md` records deployment gates for the backend. The film demo is evidence of the interaction design only.
- Source assets live in `design-system/dormosaur/source-assets/campus-buddy-v3/` and `design-system/dormosaur/source-assets/logo-2026-12/`. Use the supplied PNGs as model references. For typography use `showreel/circles/assets/fonts/PlusJakartaSans_800ExtraBold.ttf`. Review `showreel/circles/SOURCES.md` and `showreel/circles/assets/captures/light-{new-circles,lunch,request,confirmed}.png` before capturing the new demo.
- Root `package.json` and installed Remotion both show 4.0.546. The root install includes @remotion/captions. Three.js and @remotion/three were absent at review. Keep dependencies isolated to the film workspace, align Remotion package versions and test a short GPU render before building the full scene. Use explicit ThreeCanvas width and height. Frame timing comes from useCurrentFrame. Record the lockfile and renderer choice.
- CSV times are provisional, expressed in seconds and zero-based frames, with exclusive ends. After final speech, check the first and last word of each line manually and update the frame sheet. Preserve the three “sometime” repeats and avoid advancing the punchline with a caption.

## Verification commands for the future master

Run inside the film folder after export. A successful decode should be silent. Check the audio report and inspect the movie on a phone with the platform controls visible.

```powershell
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,pix_fmt,avg_frame_rate,nb_read_frames,sample_rate,channels,duration -of json renders/Dormosaur-Town.mp4
ffmpeg -v error -xerror -i renders/Dormosaur-Town.mp4 -f null -
ffmpeg -hide_banner -i renders/Dormosaur-Town.mp4 -af ebur128=peak=true -f null -
```

## Two stories worth saving for later

**The Last Peso** — Every unused peso becomes a grain of rice. A student with a very small bowl feeds a giant when the entire floor tips in its leftovers. Kitchen is the natural product moment. The tradeoff is less time with a single relationship and a more complicated food simulation.

**The Room That Moves** — Each time a class changes rooms, the classroom grows legs and runs away. Dormo and a lost freshman chase it past increasingly ridiculous landmarks. An announcement scan and review reveal the new location. More spectacle, more environments, less emotional payoff. Keep it for a second episode about schedule changes.
