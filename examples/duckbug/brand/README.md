# Example brand: DuckBug

What the engine and the `promo-video` skill know about DuckBug, a real product, as a
filled-in example of `videos/brand/`. For your own app, write the same two files in
`videos/brand/` (see "Set up for your app" in [`videos/README.md`](../../../videos/README.md)).

- `brand.json`: colours, font, logo, domain, CTA button, voice, language, unit letters,
  pronunciations. Field reference in [`videos/README.md`](../../../videos/README.md#brandjson-reference).
- `logo.png`: the app icon, square. DuckBug's mark is not included here (`logo` is `null`).
- This file: the product's words and the brand rules a script must follow.

## Colours

| Token | Value | Source |
|---|---|---|
| `accent` | `#8f52cc` | DuckBug frontend, `--g-color-private-brand-550-solid` |
| `accentDeep` | `#633d88` | `--g-color-private-brand-750-solid` |
| `accentLight` | `#d2baeb` | `--g-color-private-brand-250-solid` |
| `accentPale` | `#eee5f7` | `--g-color-private-brand-100-solid` |
| `positive` | `#30aa6e` | the UI kit's light-theme `--g-color-base-positive-heavy`: merge and other positive actions |
| `warning` | `#ff8c00` | `--g-color-base-warning-heavy` |
| `danger` | `#ff3d57` | `--g-color-base-danger-heavy` |

The app draws the merge button in another green (`#1a7f37`), so the reels map it with
`"recolor": [{"from": "#1a7f37", "to": "positive"}]`. A merged PR is brand purple
(`accent`): after the tap the button reads «Слито» in `accent`.

## Name, voice, sign-off

- Language: Russian, second person singular («ты»). Voice `ru-RU-SvetlanaNeural`, `+15%`.
- On screen the brand is the domain, `DuckBug.io`, one caption word. The voice says
  «Дакбаг» (`pronunciations`).
- The CTA line is «Попробуй <фича> на DuckBug.io.», the button «Попробовать». No
  «бесплатно» in the voice or as a badge: the owner removed it, it pulls the ending
  away from the feature.

## Glossary

Use the words the product uses. Check the list before writing a line.

| Say | Not | Meaning |
|---|---|---|
| запуск | раунд, прогон | one run of an agent on a task or PR: «два запуска ревью, один запуск фиксера» |
| ревьювер | ревьюер, проверяющий | the agent that reviews a PR |
| фиксер | исправитель | the agent that closes review remarks |
| кодер | разработчик, бот | the agent that writes the code |
| слить, «Слить», «Слито» | смёржить, замёржить | merge; the button is «Слить» |
| пулл-реквест, PR | пул-реквест, МР | in captions `PR` is read «пи-ар» |
| база знаний, память | вики, заметки | project knowledge sections |

If a screenshot still shows an older word (the app said «Раунды ревью» for a while),
do not edit the picture: say the current word in the voice, avoid a close-up of the old
label where it is cheap, and re-capture after the app ships the new wording.

## Agent reels: who does what

Name the roles the app shows and give each a fact from the screen: the bot opens the
PR, the reviewer checks it (run duration), the fixer closes the remarks (run duration,
number of runs), the person decides and merges. The benefit is a number on screen:
minutes per run, the number of runs, a total. All roles and numbers belong to the same PR.

## Reels

- [`pull-requests`](../reels/pull-requests/reel.json): pile-up, then one place.
- [`pull-requests-b`](../reels/pull-requests-b/reel.json): the same feature and screens
  as one journey told from the end.

Only the scripts are here: the screenshots show a private account, so the screens, voice
clips and renders stay in DuckBug's own repository.
