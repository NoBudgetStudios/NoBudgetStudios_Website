# NoBudgetStudios website

Plain HTML, CSS and JavaScript. Nothing to install or build: what is in this folder is the site.

## Everyday changes: `js/config.js`

- **Steam:** add a game's App ID (the number in its store link). Its "Tell me" button becomes a wishlist button. The official Steam box is the `data-steam` line in `index.html` (Mechanis Obscura has one): copy it into another game once it has an App ID.
- **Game colours:** each game's accent (`--hue`), background (`--deep`) and backdrop picture (`--art`) are one line per game in `css/style.css`, under "Each game's own world".
- **Demo:** put the demo's own App ID under `demo` to add a "Play the free demo" button.
- **Newsletter:** the receipt sends the email and the ticked games to your Google Form (`newsletter` in the file above). If you rename a game, rename it in the form's "Games" question too.
- **Visitor counter:** `stats` is the GoatCounter account name; the numbers are at https://nobudgetstudios.goatcounter.com. What gets counted is in `js/stats.js`. To leave your own visits out, open `https://nobudgetstudios.github.io/NoBudgetStudios_Website/#toggle-goatcounter` once in each browser you use.
- **Links:** Discord, YouTube and so on. Empty links stay hidden.

The AboutMe page (`creator.html`) is your story in short: texts in `creator.html`, skills in the `tech` lines and papers in the `papers` list there, styles in `css/creator.css`, the clips of the first games (`assets/video/early-*.mp4`), the AR film (`assets/video/about-ar.mp4`) in `js/creator.js`, photos `assets/img/about-*.webp`, `creator-portrait.webp`, `creator-stage.webp` and `award-hega.webp` (the Hellenic Game Awards owl) and `award-critcutscene.webp` (the winner badge). The awards are the `laurels` list in `creator.html`: copy one line to add another. The optional playable version is `journey.html`, opened by the big gamepad button (`.playme`) at the top of the page; nine levels in two cities (Kozani, Thessaloniki); the university logos, the Mechanis Obscura eye and the award are one picture, `assets/tex/journey.webp`; the towers stand far behind the road (`cities()` in `js/journey.js`); the bandmates on the guitar stage are hidden, set `SHOW_BAND` to `true` in `js/journey.js` to bring them back; its texts are in the `LEVELS` list at the top of `js/journey.js`, and the same words are written out in the quest log in `journey.html`.

The studio logo is redrawn from the original NBS artwork: `assets/logo/nbs-logo.svg` (full, white) and `nbs-logo-dark.svg` (full, black), `nbs-mark.svg` and `nbs-mark-dark.svg` (short, for small places), `nbs-icon.svg` (square, for profile pictures). The browser icon is `assets/img/favicon.svg`. The interactive sign on the start page is `nbs-sign.svg` (without the gamepad) plus `js/sign.js`; each game's light colour is in `COLORS` there. The Mechanis Obscura pictures (`mo-*.webp`, `hero-mechanis.webp`) come from its Steam page.

On AboutMe each game has a `reel` of four pictures; the first is the one shown until you hover.

The Vox Ultima logo is `assets/logo/vox-ultima.svg`, drawn after the game's title screen. The Cards Versus logo (`assets/logo/cards-versus.svg`) uses the game's title font, Jacquard 12. The Sanctum Ignis logo with a transparent background is `assets/logo/sanctum-ignis.png`.

Texts are in `index.html`, colours and layout in `css/style.css`, pictures in `assets/img`, videos in `assets/video`.

## Put it online with GitHub Pages

The repository is https://github.com/NoBudgetStudios/NoBudgetStudios_Website (branch `main`).

1. In the repository: Settings > Pages > Source "Deploy from a branch", branch `main`, folder `/ (root)`.
2. After a minute or two the site is at `https://nobudgetstudios.github.io/NoBudgetStudios_Website/`.

If that address is not `https://nobudgetstudios.github.io/NoBudgetStudios_Website/`, replace it in the first lines of `index.html`, `creator.html` and `journey.html` (3 places each). Link previews in Discord and on social media need it.

Every later push to `main` updates the site.

## Try it on your computer

Run `python -m http.server 8137` in this folder and open http://localhost:8137.

## Good to know

- GitHub does not accept files over 100 MB, so compress new trailers first.
- Fonts are Manrope, Unbounded, Cinzel and Cormorant Garamond, all under the SIL Open Font License (`assets/fonts/OFL.txt`).
