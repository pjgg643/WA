# Winter Arc

The challenge runs December 8, 2026 through March 7, 2027.

- **Today:** The daily checklist sits at the top. Tap **Edit list** to add, rename, remove or drag items. Below it are the AM and PM routine cards for today's routine. Tap **Edit** on a card to change that routine.
- **Days:** Tap the small < > arrows beside the date on the Today page to see other days. Past days can be checked off; upcoming days are view-only.
- **Routines:** Each item has an emoji, a time (or a length) and a task. The default routine is used unless an override matches. Add weekday overrides (such as Saturday) and date-range overrides under **Settings & backups**. A date range beats a weekday override.
- **Live view:** With set times, the live view opens on its own during a routine. Without set times, opening the app starts it. Tap ✕ to close it and **Open live view** to bring it back. It keeps the screen awake where the browser allows.
- **Arc:** Dec 14, 2026 – Mar 13, 2027 (90 days).
- **Routine checkboxes:** Tick the box in the top-right corner of the AM or PM card when that routine is done.
- **Bonuses:** Optional extras below the PM routine. They never count toward checklist or routine completion.
- **Progress:** Checklist completion (month, 90 days, weekly) and, separately, routine completion for the month and the 90-day arc, plus how many times you have done each bonus.

## Update GitHub Pages

1. Export a JSON backup first. Keep backups off GitHub.
2. Upload these files to your Pages folder, include `.nojekyll`, and **delete `app.js`, `model.js` and `arc.js`** (replaced by `main.js` and `data.js`). Commit once.
3. After Pages deploys, reload the app (or close and reopen it). It switches to the new version on its own. Don’t clear site data.
4. To get the new snowflake icon, remove the Home Screen app and add it again from Safari. Then restore your backup if your data doesn't appear.
