# OSRS Bingo — Paid Players Roster

A static, Old School RuneScape-themed webpage ready to host on **GitHub Pages**.

## Included Files
- `index.html` — Main page structure
- `styles.css` — OSRS-inspired dark stone, gold & amber styling
- `data.js` — All 33 paid players (sorted by EHB) and 3 questionable entries
- `app.js` — Search, sorting, tier filtering, summary stats, and Wise Old Man links

## How to Host on GitHub Pages
1. Create a new public repository on GitHub (e.g. `osrs-bingo-roster`).
2. Extract this zip and upload `index.html`, `styles.css`, `data.js`, and `app.js` to the root of the repository.
3. Go to **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**, choose `main` (and `/ (root)`), then click **Save**.
5. After ~1 minute, your site will be live at `https://<your-username>.github.io/<repo-name>/`.

## Updating Players Later
Just edit `data.js` directly in GitHub and commit — no build step required.
