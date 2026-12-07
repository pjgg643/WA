# Winter Arc

A static, offline-capable progressive web app. No build step, dependencies, accounts, analytics, or remote data store. The prep screen is dated December 6, 2026; the challenge covers December 7, 2026 through March 6, 2027, inclusive, in the device's local calendar. Clearing the mountain never changes those dates.

## Publish the app code only

1. Create or choose a **dedicated** GitHub repository. Extract the code ZIP and commit its contents, including the hidden `.nojekyll` file, at the repository root. The root should contain `index.html`. Do not commit any starter setup or exported backup.
2. In the repository choose **Settings → Pages → Deploy from a branch → main → /(root)** and Save. Use the HTTPS URL GitHub shows there. See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
3. On iPhone, open that URL in Safari. Choose Share → Add to Home Screen, enable Open as Web App if offered, then Add. Launch from the icon while online once. See [Apple's installation instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios).
4. From the installed app, open **Settings & backups**. Before logging anything, import the separately supplied **starter JSON** to load the tailored routine. Enter the elimination habit in **Progress → Breaking the Cycle** after clearing the mountain. Never upload the starter or backup to GitHub.

The GitHub Pages app files may be publicly viewable. They contain no personalized starter, private habit name, reflections, or history. Hosting the code does not make app use anonymous to the host: GitHub can receive normal page requests. No logged activity or personal entries is sent by the app.

## Backups and privacy

Data is stored in localStorage on this device. Keep the same installed icon and site URL. Safari and an installed app can have separate data stores; if so, move data with export/import. Clearing site data, changing URLs, uninstalling, or automatic storage cleanup can affect access. Export regularly. Standard backups omit the entire Breaking the Cycle section. Enable the checkbox only if you want the private name and history in the file. Exports are plain JSON; other entered data such as reflections is also readable. Save them to a location you trust (choose “On My iPhone” if you don’t want iCloud storage). The private view is not PIN-locked. Normal imports restore your backup; starter imports fill unmodified routine slots and add missing presets without touching existing history.

## How progress works

Daily consistency is the number of checked scheduled items divided by scheduled items through the current local day. Weekly reset completion is shown separately. Calendar milestones are fixed. An unlogged day is not a lapse and missed commitments do not reset anything. Before Day 1 the dashboard allows setup without logging future checkmarks. Study the prior dates using the Today date picker or the private calendar. The ten-minute timer survives closing the app but does not guarantee an alert if the Home Screen app is closed or backgrounded.

## Maintain and test

Serve the folder locally over localhost, e.g. `python -m http.server 8000`, then open http://localhost:8000 (opening the HTML file directly will not run the PWA). Layout and styling are in `style.css`, HTML and navigation in `index.html` and `app.js`, arc views in `arc.js`, persistence and civil-date logic in `model.js`, and daily quotes in `quotes.js`. Update the cache version in `sw.js` whenever you release modified shell files. Close all app windows and reopen after the new worker has installed to get the new version. Use a dedicated origin/repository for personal apps; never install unknown scripts on the same origin.

## Guided program and capacity training

Today shows a 13-week curriculum, a daily cue, and a lighter option. Build Capacity trains one skill at a time: focused work, engagement with non-urgent work, or submission-driven work. Non-urgent work starts at 20 protected minutes and increases to 30, 40 and beyond. Submission-driven work lowers the ceiling for optional polish (15, 10, 7, 5, 3, then 0 minutes at the recommended starting level). Required substantive, accuracy and professional checks are never timed or skipped. Focused work starts at a recommended 25 minutes, with larger next steps (35, 45, then 60 minutes). An increase can begin after seven calendar days at the current level, at least four full doses in the last five scheduled weekdays, and a current readiness check confirming the user has room. Light practice is recorded, but doesn't count as a full dose. Weekends are recovery. The first step-up does not wait for Day 31. Users may hold their level or step down without erasing their history. The training schedule uses blocks already available; it does not call for less sleep or longer workdays. The dates, routines, private tracker, and prior backup format remain unchanged; update on the same URL without clearing browser data.

## Break and conference modes

Edit ranges under Today → Schedule modes. Holiday break starts December 19 and runs through January 3 by default. On break, optional work touchpoints do not count toward scores; regular work and office-only checklist items are paused. One personal practice can train separately and progress during break. A conference range is opt-in and replaces the office routine with an optional takeaway. The first seven calendar days back are for repeating your prior work dose. Edits to the ranges can recalculate the score for past days without deleting their saved checkmarks.
