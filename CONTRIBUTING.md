# How to change this site

## Change a word, without installing anything
1. Open `apps/web/site/index.html` on GitHub and press the pencil.
2. Change the words between the tags. Leave anything inside `< >` alone.
3. Press Commit changes, choose to make a new branch, and open the pull request.
4. Wait for the green tick, then merge. It is live a few minutes later.

If the change is a fact, add it and its source to `docs/research.md` in the same pull request.

## The proper way
```bash
npm start
```
Make the change, look at it on a wide and a narrow window, then:
```bash
npm run check
```
If it changed how things look, take the pictures again with `npm run screens`, and the films with `npm run film` (needs ffmpeg).

## Common jobs
**Add an episode.** Save its cover as `apps/web/site/img/episodes/4.webp`, 1280 by 720. Copy an `<li class="episode">`, change the link, cover, title and guest. The newest should be `episode--lead`.

**Add a question.** Add a line to `questions__list`. The flower grows a petal. Only add a question if the episode really covers it. The check expects nine, so change that number in `packages/checks/check.cjs`.

**Change a number card.** Edit `look__num` and `look__fact`. Keep the fact under about twelve words.

**Change the clinic details.** They are in the folds under Ruthu Taare. Check them against the state's own notice.

## Reviewing
Read it aloud. Is it true, and is the source in `docs/research.md`? Would it frighten someone who is already worried? Could it be shorter? Then look at it on a phone.

## You see this, do that
| You see | Do |
|---|---|
| "words do not fit their card" | Shorten the fact |
| "still hidden at the end" | Something with `data-rise` never appears. Check it isn't inside something hidden |
| "one file: it still loads" | Use a relative path to a file in `apps/web/site`, not a web address |
| The page didn't change after merging | Actions tab, open the latest run, read the red step |
| "Get Pages site failed" | Settings, Pages, Source: GitHub Actions, then run it again |
