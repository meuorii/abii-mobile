---
name: abii-mobile-design
description: Use for any UI, styling, motion, mascot or UX copy work in the Abii mobile app (Expo, Android first). Holds Abii's colors, type, spacing, radius, shadows, mascot rules, Android conventions and required screen states. Wins over every other design skill when they disagree.
---

# Abii mobile design

## Priority
1. The user's current request
2. This skill
3. Other design skills (expo-design-system, expo-native-ui, impeccable, ui-ux-pro-max, emil-design-eng, expo-animation)

Override to remember: expo-design-system and expo-native-ui suggest platform semantic or
Material dynamic colors. Abii does not use them for its UI. Use the palette below.

## Sources in the web project (../abii, read only)
- app/globals.css (`.learner-theme` tokens), docs/design-system.md
- components/ui: button, card, input, toast, toast-config, progress-bar, modal, abii-page-hero
- components/abii: abii-frames.ts, abii-art.ts, abii-props.ts, abii-mascot.tsx

If the web values change, the web project is the source of truth. Update this skill.

## Colors (light theme only)
| Token | Value | Use |
| --- | --- | --- |
| background | #FFF9FC | screen background (about 60%) |
| secondarySurface | #FFE8EF | hero and blush panels (about 30%), selected state |
| primary | #F8769C | primary action and accent (about 10%) |
| primaryHover | #EC658D | focus ring |
| primaryActive | #D9547D | pressed |
| primaryForeground | #FFFFFF | text on primary |
| surface | #FFFFFF | cards, fields, dialogs, sheets |
| surfaceHover | #FFF1F5 | subtle press or disabled field background |
| foreground | #30262B | headings and body |
| muted | #6F5964 | supporting text |
| border | #E8DDE1 | borders and dividers |

| Status | base | background | text |
| --- | --- | --- | --- |
| success / correct | #69CFA5 | #EAF8F0 | #245E45 |
| warning | #F2C66A | #FFF7E5 | #775315 |
| error / wrong | #F07875 | #FFF0EF | #8A3535 |
| info | #F8769C | #FFF1F5 | #30262B |

- Study calendar levels: #FFF9FC, #FFE8EF, #FBC9D9, #F9A2BD, #F8769C
- Status colors are for real status only. Always add an icon or label. No decorative gradients.
- Known limitation: white on #F8769C (about 2.6:1) and #F8769C text on light surfaces fail WCAG AA.
  Approved for short labels only. Do not use for long text, and do not silently swap the color.

## Type
- Onest for everything. Cute Dino only for the Abii wordmark (../abii/font/Cute Dino.otf).
- Onest is loaded from Google Fonts on the web; there is no Onest file in the repo.

| Role | Size | Weight |
| --- | --- | --- |
| eyebrow | 12 | 600 |
| hero heading (phone) | 18-22 | 700 |
| description | 14 | 400 |
| welcome display | 34 | 700 |
| section heading | 18 | 600 |
| card heading | 16 | 600 |
| statistic | 24 | 700 |
| body, button label | 14 (large button 16) | 400 / 600 |
| form label | 14 | 500 |
| helper | 12 | 400 |

Line heights: eyebrow 1.35, heading 1.2, description 1.5. Respect the system font scale and let text wrap.

## Spacing, radius, shadows
The approved mockups (Phase 2) set these. They replace the web values on mobile.
- 4-point scale. Screen padding 24, gap between items 12 to 16. Card padding 20.
- Radius: button and input 16; selectable card and toast 20; card 24; bottom sheet and hero bottom corners 32; pill 999.
- Button, field and search height 52. Touch targets at least 48.
- Card: no border, shadow 0 8 24 rgba(48,38,43,0.06). Floating tab bar: shadow 0 12 32 rgba(48,38,43,0.12).
- Toast: no border, shadow 0 8 24 rgba(48,38,43,0.07)
- Dialog: shadow 0 24 80 rgba(53,28,39,0.24)
- Shadows stay faint. No cards inside cards.

## Components (match the web)
- Button variants primary, secondary, outline, ghost, danger. Heights 36 / 44 / 48 visual. Disabled 50% opacity.
  secondary: secondarySurface background, primary text. outline: surface, border, primary text.
  Destructive entry points use outline or ghost; the explicit confirm button uses danger (#8A3535, white text).
- Input: surface, border, radius 12, focus border primaryHover with a soft primary ring.
  Visible label; error text uses error text color next to the field.
- Progress bar: height 10, track secondarySurface, fill primary.
- Toast: status background, status icon and label, message, dismiss button, progress bar, Abii at bottom left.
  Durations: success 4500, info 5000, warning 6000, error 7000 ms.
- Hero: solid secondarySurface, no border, at least 224 high, bottom corners 32, two columns: text left, Abii (46% of the screen width, at most 184) right
  (Profile shows the avatar). Only text and Abii or avatar inside; actions go outside.
- Choices use selectable cards, not radio buttons. Segmented tabs: blush track, white active tab.

## Abii the mascot
- Use the official art and frames from components/abii. Port to react-native-svg.
  Never redraw, recolor, replace with AI art or substitute an emoji.
- Show head to about 3/4 body in the interface. No feet. A jump may reveal more of the body so Abii looks floating.
  Web crops: heroes "130 40 1000 930", answer feedback "130 30 1000 910".
- No held object except the book on subjects and flashcards on review.
- No confetti, floating particles, "!" marks or thumbs-up.
- Clips: idle, welcome, correct, wrong, results; hero-*, modal-*, toast-* (see abii-frames.ts).
- Idle keeps a gentle small smile. No large open mouth, and the mouth keeps its outline.

Animate when:
- A hero, modal, toast or answer feedback is visible. Heroes loop; toasts and modals play the gesture once,
  then only breathe and blink (`settle`). correct and wrong play once, and welcome too except on the Welcome screen.

Quiz answer feedback: the panel sits directly under the question, above the choices. Abii is cropped to about
three-quarter body by the panel's bottom edge, so it never looks like it floats. Next question stays at the bottom.

Account screens: each has its own looping room (src/mascot/auth-scene.ts): login by the door, register a new
room, forgot and new password at night, both code screens in the garden. Abii closes its eyes while a hidden
password is typed, nods per code digit, smiles when a code is sent and looks sad when a code is refused. The
scene shrinks to head and shoulders when the keyboard is open. Each screen arrives in parts (scene, sheet,
heading, fields) and leaves in 260ms with the scene lifting away and the sheet dropping; the request itself
never waits for it. Reduced motion keeps only the fades.

Splash: the head fades in and scales from 0.85 (400ms). It plays one whole loop, loops again while the app
is still loading, then the head lifts away as the background fades (420ms).
Welcome: its parts arrive one after another, and Abii loops sit, stand, wave, sit.
Reduced motion keeps the fades only.

Onboarding (first launch, signed out): three swipeable pages, each with its own vector scene and its own
6 second story in src/mascot/onboarding-scene.ts: study desk (cards drop, Abii claps), afternoon park
(dozes, wakes to the clock, turns a flashcard), sunset hills (looks along medals, jumps, winks). Sleeping
eyes and the wink belong to onboarding only. Only the page in front animates, the background moves at 0.7
of the swipe, and reduced motion shows an awake still pose with fades.

Stay still when:
- The system asks for reduced motion (show the still pose).
- The mascot is off screen, or the app is in the background.
- A loading skeleton is showing: use a plain placeholder shape, never a static mascot image.

Performance: target about 30 fps, one animating mascot per screen where possible,
and test on a real Android phone. Fall back to the still pose if it stutters.

## Android first (platform conventions, not taken from the web project)
- Touch targets at least 48x48 dp (use hitSlop when the control looks smaller).
- System back and predictive back work on every screen; back closes a sheet or dialog before leaving.
- Respect safe areas, status bar, gesture bar and keyboard insets.
- Bottom tabs: Home, Subjects, Review, Profile. A floating white pill with icons only; the active tab is a
  primary circle. Every tab needs an accessibility label. Tabs fade with a slight
  horizontal shift. On tab screens the hero arrives first; each block arrives when it
  scrolls into view, and again on every return to the screen. Reduced motion keeps the fades.
- Use a bottom sheet for pickers and short actions; a dialog for confirmations.
- Press feedback on press-in. Haptics only as an extra, never the only feedback.
- Content descriptions on icon buttons; decorative mascot hidden from TalkBack.

## Required states for every data screen
- Loading: skeleton matching the final layout (base #E8DDE1, surface #FFF1F5, radius 10).
- Empty: what is missing, plus a next action. Abii may support it but never replaces the text.
- Error: what happened and a Retry or other way out. Keep what the user typed.
- Offline (the app is online-only): say there is no connection and offer Retry.

## Avoid generic AI-looking design
- Purple or blue gradients, glassmorphism, glows, neon
- A card around everything, identical grids of icon plus title plus text
- Emoji as icons, random icon sets (web uses Lucide)
- Big hero marketing copy inside the app, filler subtitles, "Unlock your potential" wording
- New colors, new fonts or new mascot styles

## Safety for agent work
- Keep Expo skills telemetry off (EXPO_SKILLS_TELEMETRY=0).
- Do not send feedback or reports (for example the agent CLI `feedback` command) unless the user asks.
- Do not read or copy .env files or secrets.

## Not found in the web project
No React Native tokens, no dark theme, no named spacing scale, no Android touch or back rules,
no Onest font file, and no mobile haptics or screen transition values. Ask before inventing them.
