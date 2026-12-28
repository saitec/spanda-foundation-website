# For agents

A one-page static site for a women's health foundation. No framework. Read `docs/research.md` before touching any words.

## Commands
- `npm start` serves `apps/web/site` on port 8000
- `npm run check` builds and tests. Must pass before you finish
- `npm run screens` and `npm run film` retake `docs/screens` and `docs/film`

## Never
- Add a claim, number, name or quote that is not in `docs/research.md` with a source
- Suggest the foundation runs the Ruthu Taare clinics. The Government of Karnataka does
- Give medical advice, or write copy that frightens
- Describe the women in the pictures as real, or make a picture of a real person
- Remove `noindex` or the draft line. The foundation decides that
- Edit `apps/web/dist`. It is generated
- Add a fifth colour, a third typeface, a loader, or anything that plays by itself in a loop

## How the tricky parts behave
- The HTML is complete and visible without scripts. `main.js` adds `js` to `<html>`, and `moving` unless the visitor asked for less motion. Every hidden starting state in the CSS must sit under `.moving`.
- `scenes.js` keeps a list of acts. Each gets a number from 0 to 1 as its section passes and must look right at any value, in either direction. `pin` is for tall sections with a sticky child, `pass` for the rest.
- `.panel` is sticky, so its position is not a guide to how far the page has scrolled.
- `shadow.js` paints each card's text onto a canvas from the page's own layout. Change the text in the HTML and it follows. Without WebGL the card slides in with CSS.
- `build.py` joins the modules in a fixed order. Add a new module to that list, and use plain `import { x } from './y.js'` lines and `export function` or `export const`.
- A finger on the years dial counts only once it moves sideways, so the page can still scroll.

## Done means
The check passes, you looked at the change at 390 and 1440 wide, any new fact has a source, and the screenshots match the page.
