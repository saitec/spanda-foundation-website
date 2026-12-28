# Spanda Foundation website

A one-page site for Spanda Foundation, which works on women's health in midlife and beyond.

![The opening: each woman's clothes and hair fill with colour first, then a number appears](docs/film/opening.gif)

**This is a draft for the foundation to read.** It has not approved the words yet. The footer says so, and the page asks search engines not to list it.

**Hosted version:** https://saitec.github.io/spanda-foundation-website/ (or [the whole site as one file](https://saitec.github.io/spanda-foundation-website/spanda.html))

**Films of it in use:** [laptop](docs/film/laptop.mp4) and [phone](docs/film/phone.mp4). Every screen is in [the tour](docs/tour.md).

## Start

```bash
npm start
```

Open http://localhost:8000. That is the whole site. It needs Python 3 and nothing else.

To run the checks as well, you need Node 22 once:

```bash
npm ci && npx playwright install chromium
```

```bash
npm run check
```

## What the page does

Spanda is Sanskrit for a pulse. So one drawn line runs through the page. It starts as a heartbeat, and later you meet it as a plait of hair and a row of moons.

![Scrolling through the page](docs/film/scrolling.gif)

1. **The lookbook.** Six women, seen from behind. Point at one, or tap, and a number about midlife takes her place.
2. **The promise.** A window onto the sea opens until it fills the screen.
3. **How it began.** One sentence that lights up as you read it.
4. **The quote.** The founder's words about losing a thread. The sentence loses its own.
5. **The years.** A dial from 20 to 80. Scroll it or drag it.
6. **The work.** Four sheets that slide over each other, each with a drawing that makes itself.
7. **The podcast.** Three episodes with their real covers.
8. **The flower.** Nine petals, nine questions, each leading to the episode that covers it.
9. **Ruthu Taare.** The state's clinics.
10. **The conference.** 22 and 23 January 2027. After that the page changes its own wording.
11. **Sources.** Folded away, but there for anyone who wants to check.

## Where things are

```
apps/web/site/        the site: one HTML page, one stylesheet, a few small scripts
apps/web/build.py     makes apps/web/dist, which is what gets published
packages/checks/      opens the site like a visitor, takes the screenshots, makes the films
docs/                 research, plan, tour, screenshots, films
.github/workflows/    checks every push, then publishes main
```

| I want to change | Go to |
|---|---|
| Words, links, numbers | `apps/web/site/index.html` |
| Colours, type, spacing | `apps/web/site/css/site.css`, starting with the top lines |
| What happens as you scroll | `apps/web/site/js/scenes.js` |
| What the dial says at each age | `said` in `scenes.js` |
| The questions in the flower | the list under "Pick a petal" in `index.html`. Add a line and it grows a petal |
| How the opening cards fill | `apps/web/site/js/shadow.js` |
| How the episode covers open | `apps/web/site/js/reach.js` |
| Which card starts open | `data-open` in `index.html` |
| A picture | swap the file in `apps/web/site/img/` and keep its name and shape |

[CONTRIBUTING.md](CONTRIBUTING.md) walks through the common jobs, including changing words in the browser without installing anything.

## How it goes live

Push to `main`. GitHub runs the checks. If they pass, it publishes the site and opens the page to make sure it answers. If they fail, the old page stays up. It takes a few minutes.

**Switching it on, once:** Settings, Pages, Source: **GitHub Actions**. Then Actions, Site, Run workflow.

**Undoing something:** open the commit on GitHub and press Revert. The old version goes live the same way.

The build also makes `spanda.html`, the whole site in one file. It opens from a laptop, a pen drive or an email, with no internet except for the links.

## What the checks protect

`npm run check` opens the page in a real browser and says what is wrong in plain words. It fails if:

- the page scrolls sideways, or text is under 15 pixels, at any of six widths from 360 up
- a card's words don't fit, a link on the page goes nowhere, or a picture has no description
- the cards, the dial or the flower stop working by keyboard, or the cards stop working by touch
- something is still hidden after scrolling to the end
- the page depends on WebGL, on scripts, or on animation being allowed
- the one-file version tries to load something from elsewhere
- the page still asks people to register after the conference
- the opening weighs more than 750 KB

They can't tell whether a sentence is true. A person has to do that.

## Rules worth keeping

- **No fact without a source.** If it isn't in [docs/research.md](docs/research.md), it doesn't go on the page.
- **Ruthu Taare belongs to the state.** The page must never read as if the foundation runs the clinics.
- **The women in the pictures are not real.** They are AI-made, and always turned away. Never caption one as a patient, a doctor or the founder.
- **One thought to a screen.** If a section needs a second paragraph, it probably needs a second section, or a fold.
- **Four colours, two typefaces.** Cream, oxblood, teal, earth. Manrope for plain lines, EB Garamond italic for the turn at the end.
- **Motion follows the visitor.** Scrolling drives it, forwards and backwards. Nothing loops or plays by itself after the first few seconds.
- **No fear, no miracle cures, no medical advice.**

## Before it stops being a draft

1. The foundation reads every line. What they need to confirm is listed at the end of [docs/research.md](docs/research.md).
2. They send the real logo file. Ours is cut out of their YouTube picture.
3. Remove the `noindex` line near the top of `index.html`.
4. Remove "Draft for the foundation's review" from the footer.
5. If it moves to their own domain, set `SITE_URL` in the workflow so shared links show the right picture.

## Looking after it

Once a month, five minutes:

- Open the page on a real phone and scroll to the end.
- Click each episode. Videos get renamed or removed.
- Check that the Ruthu Taare pilot is still running as described. This is the part most likely to go out of date.
- Add new episodes.

After 23 January 2027, decide what replaces the conference section. The page will say it has happened, but that won't stay interesting for long.

## Agents and people

An agent should read [AGENTS.md](AGENTS.md) first. It is one page: the commands, what never to do, and how the tricky parts behave.

People should treat this as someone else's voice. The foundation's name is on it, and women will read it when they are worried. Change words slowly.

## What is still not perfect

- Not tried on a real phone yet, only a simulated one.
- The logo is a little soft at large sizes.
- One figure, that hot flashes can last 7 years, comes from the title of the foundation's own video. It should have a study behind it.
- The page is only in English. Kannada and Hindi would reach far more of the women it is for.
- There is no way to write to the foundation, because we don't have an address for them.

[THIRD-PARTY.md](THIRD-PARTY.md) says what belongs to others.
