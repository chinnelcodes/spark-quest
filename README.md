# Spark Quest ✨

A small, friendly fitness web app for iPhone, built around **tiny workouts you can do several times a day**. It's made for starting from zero, with a bad back, scoliosis and an old knee surgery in mind: no kneeling, no jumping and nothing hard on the knees.

It installs to the iPhone Home Screen like an app, works offline, and keeps all its data on the phone.

## What's inside

**Workouts**
- **Spark** (1 move, about 2 minutes), **Quest** (3 moves, about 4 minutes) and **Boss battle** (5 moves, about 7 minutes)
- 32 moves for legs, upper body, core and mobility: standing, seated and lying-down moves using a chair, a wall, a mat, resistance bands and dumbbells
- Turn off any equipment you don't have handy (chair, bands, dumbbells, floor/mat) and the app only picks moves you can do
- An animated demo for each move, with start and finish pictures, form cues, a "watch out for" list and a link to search for video demos
- A suggested next workout on the Today screen, picked to keep your streak going, level you up or finish your daily goal
- **Squat unlock**: a six-stage path toward a deep squat, plus a monthly ankle-mobility check
- **Relax & release**: calm breathing, a guided head-to-toe release, and stretches for tight necks, shoulders and hips

**Getting stronger over time**
- After each workout, log the weight or band, reps and how it felt (easy, good or hard)
- The app sets your next targets from what you logged: more reps first, then a heavier weight or stronger band
- "This hurts" stops the move right away and rests it, and a "Something hurt" check after each workout lets you rest any move

**Steps and walking**
- Type in your step count from your Apple Watch, or copy it with an optional iPhone Shortcut
- A step goal that starts small and climbs gradually toward 10,000
- Three short walk quests a day (morning, lunch, evening) and timed walks for a walking pad or elliptical

**Motivation**
- XP, levels, badges, daily streaks and streak shields that cover a missed day
- An encouraging coach message on the Today screen
- **The Spark Trail**: an optional story in 11 chapters. Steps and workouts carry a lantern up a mountain to relight the beacon at the summit, with optional side quests worth bonus XP

**Progress**
- A weight chart toward the 30 lb goal, daily food and sleep habits, a strength log and a badge collection
- **Copy summary**: a text summary of your training to paste into a chat with an AI coach for a bigger tune-up

## Safety

Spark Quest is not medical advice. Stop and get urgent care for chest pain, fainting or unusual breathlessness, new leg weakness, numbness around the groin or buttocks, or new bladder or bowel changes. Stop and get checked for sharp pain, joint swelling, a knee giving way, or pain or tingling down a leg. If you have a back or joint condition, it's worth showing these moves to a physiotherapist.

## Install on iPhone

1. Open the app's address in **Safari** (other browsers on iPhone may not install it properly or show the icon).
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Always open Spark Quest from the new Home Screen icon. Safari and the icon keep separate data.

## Your data

- Everything (workouts, weights, steps, notes, badges) is saved in the browser storage on your phone. Nothing is sent anywhere, and there are no accounts.
- The app asks iOS to protect its storage so it isn't cleared when the phone is low on space. Settings → Backup shows whether iOS agreed.
- Deleting the Home Screen icon or clearing Safari's website data can erase it, and it doesn't sync to iCloud. Use **Settings → Copy backup** now and then and paste the text into Notes. **Restore backup** puts it back.

## Files

| File | What it does |
|---|---|
| `index.html` | The page that loads the app |
| `app.js` | All the app's screens and logic: workouts, XP, streaks, steps, story, progress |
| `exercises.js` | The moves: names, cues, safety notes and the stick-figure poses |
| `story.js` | The Spark Trail chapters and side quests |
| `scene.js` | The night-sky illustration for each story chapter |
| `styles.css` | The look, in light and dark mode |
| `sw.js` | Service worker that makes the app work offline |
| `manifest.webmanifest` | App name, colours and icons for installing |
| `icon-*.png`, `apple-touch-icon.png` | The Home Screen icons |

Plain HTML, CSS and JavaScript, with no build step and no outside libraries.
