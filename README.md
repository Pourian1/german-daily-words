# German Daily Words

Word list (`words.json`) and iOS **Scriptable** widget (`widget.js`) for learning one German word per day with its English meaning, grammar form, and example sentence.

## Features
- **Offline-first caching:** Syncs `words.json` silently when online and caches it on-device for instant offline display.
- **Color-coded by article/type:** `der` (blue), `die` (red), `das` (green), `verb` (amber), `adj/adv` (violet).
- **Automatic Dark & Light mode** support for both Small and Medium iOS Home Screen widgets.
- **Daily rotation:** Picks one deterministic word per local calendar day and refreshes after midnight.

## Quick Setup
1. Install **Scriptable** from the iOS App Store.
2. Create a new script named `German Word` and paste the contents of `widget.js`.
3. Add a **Scriptable** widget (Medium recommended) to your Home Screen, edit it, and choose `German Word`.
