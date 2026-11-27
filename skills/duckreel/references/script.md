# Script

Voice: conversational, second person, a friend showing a trick. Captions stay in the
language of the reel (`language` in `videos/brand/brand.json`).

The examples below are Russian, from the DuckBug reels (second person singular, «ты»).
Russian is the language this skill is tuned for; what changes in another language is
listed under Language at the end.

## Structure first: three candidates

Before the script, write three structures in a few lines each in the reel README and pick
one with a reason. The first idea is usually the previous reel again. Shapes that fit a
feature promo:

| Structure | Spine | Fits |
|---|---|---|
| Pile-up → one place | chaos of many items, then one screen holds them, then one decision | inboxes, lists, aggregation |
| Before / after | the same task twice: the old way slow and long, then with the feature | speed-ups, automation |
| Countdown | a number shrinks line by line to zero or to one tap | setup, onboarding, «за три шага» |
| One journey | follow one object (a task, a message) from start to done | pipelines, agents handing work over (`pull-requests`) |
| List that turns | three plain facts, the fourth flips the meaning | features with a non-obvious benefit |

**Not the previous reel.** Before delivery compare with the last reel on six axes:
structure, opening, signature scene, camera path, music shape, ending. The opening, the
signature scene and at least one more axis must differ; the `cta` slide and the caption
style stay the same by house rule. Put the table in the report.

## Shape (25 to 40 s, about 70 to 100 words)

| Part | Length | Job | Example |
|---|---|---|---|
| Hook | 0 to 4 s | a situation or a number, not the product name | «Пока ты пил кофе, агенты открыли пятнадцать пулл-реквестов.» |
| Promise | 2 s | the feature in one line | «Все они на одном экране.» |
| Proof, 3 to 6 lines | 12 to 18 s | one fact per line, each visible on a captured screen | «Вот этот уже проверил ревьювер, первый запуск ревью занял три минуты.» |
| Payoff | 4 s | the action, stated | «Проверил ревьювер, починил фиксер. За тобой одно решение: «Слить».» |
| Twist | 3 s | why it matters; or an **echo of the opening**: the first image again, changed (the pile of PRs now merged, the counter at zero) | «Ноутбук не нужен, сливаешь с телефона.» |
| CTA | 3 to 4 s | try this feature on the brand's domain. One short sentence | «Попробуй пулл-реквесты на DuckBug.io.» |

## Rules

- One line is one scene and one voice clip: 2 to 7 words, 1.1 to 2.6 s of speech.
  Split a long sentence at commas; the comma keeps the intonation hanging.
- Lead with the verb or the number.
- Every claim is on screen in the captured data. Do not promise what the screens do
  not show.
- Mark 1 or 2 words per line with `*...*`: they get the highlight and usually the beat.
- Numbers are written as words in `caption` so they are spoken naturally, and the
  digit animates on screen from `fromScreen`. After every new capture check that the
  spoken number still equals the value `validate` prints.
- **Numbers must agree with each other and support the benefit.** If the story says a
  review took three minutes, do not follow it with a two-hour total. Sum only what the
  screens show (`{"sum": [...]}`) and say what the sum counts. Round honestly
  (2м 50с is "три минуты").
- Voice rate `+12%` to `+18%`; a scene may set its own `rate`.
- Speech is about 80% of the runtime. Extra time goes to `hold` on the payoff (0.9 s),
  the CTA (1.5 s) and one declared breath (0.4 to 0.6 s, see Timing in motion.md).
- **One signature scene per reel**: a move only this material can do (a card lifting out
  of the real screen, a button changing state), placed on the payoff. Name it in the README.

## Several actors: who does what

When the feature has roles (agents, teammates, a bot and a person), name the roles the
app shows and give each a fact from the screen; all roles and numbers belong to the same
object. The benefit is a number on screen. DuckBug's version of this rule is in its brand
notes (`videos/brand/README.md`).

## Project glossary

Use the words the product uses. They live in the project's brand notes,
`videos/brand/README.md`: a "say / not / meaning" table. Check it before writing a line;
if the project has none yet, ask the user for the product's own words and write it.

If a screenshot still shows an older word, do not edit the picture: say the current word
in the voice, avoid a close-up of the old label where it is cheap, and re-capture after
the app ships the new wording.

## House style

- No long dashes in `caption` or `say`. Use a comma, a colon, or two phrases.
  `validate` fails on them.
- No full stop shown on screen. Keep the «.» in `caption` (the voice needs the pause);
  the caption component hides it and turns a mid-caption stop into a line break.
- On screen the brand in the sign-off and the CTA is the domain (`domain` in
  `brand.json`), one caption word. `pronunciations` in `brand.json` maps it to the
  spoken name (DuckBug: `DuckBug.io` on screen, «Дакбаг» in the voice).
- Abbreviations and brand names keep their spelling in the caption. Their
  pronunciation lives in `pronunciations` (DuckBug: `CI` to «си-ай», `PR` to
  «пи-ар», `main` to «мейн»), one word for one word. `say` on a scene is the escape
  hatch for a whole phrase and needs the same number of space-separated words.
- **No rhetorical questions.** The synthesized voice flattens question intonation, and
  a question followed by its answer is a staged reveal. State it.
- **Stress the voice gets wrong is fixed by rephrasing, not by marks.** The Russian voice
  read «числа» (plural) as «числА» and ignores a combining stress mark. Rewrite so the
  form does not occur («набор чисел», «эмбеддинги»), then check every other use of the
  word in the script. `npm run pron -- "variant 1" "variant 2"` writes test clips to
  `videos/out/pron/` for the user to listen to before anything depends on a guess.
- Avoid slang the voice stresses wrongly. In Russian «Тапнул» comes out wrong at any
  rate or stress mark: use «Нажал». Ask the user to listen-check any new slang verb.
- CTA texts live in `reel.json`; the domain and the button default to the brand's.
- **The sign-off is a feature CTA, never a service slogan.** The last line invites to
  try the feature the reel was about, on the brand's domain («Попробуй пулл-реквесты на
  DuckBug.io.»), and the `cta` slide names that feature (`headline`) and says in one line
  what it does (`feature`). No "free" («бесплатно») in the voice or as a badge. A line
  like «DuckBug.io. Пулл-реквесты с телефона» reads as the motto of the product while
  the reel showed one feature. Claim only what the reel has shown.
- **A beat is one idea.** «Код писал не ты, проверял тоже не ты» followed by «CI и ревью
  зелёные, осталось нажать» are two thoughts that do not lead to each other. Say who did
  the work, then what is left for the person: «Код написал кодер, замечания закрыл
  фиксер. За тобой одно решение: «Слить».»

## Humanizer pass (after drafting, before `npm run voice`)

Adapted from [blader/humanizer](https://github.com/blader/humanizer) (MIT), which is
based on Wikipedia's "Signs of AI writing", for short Russian voice-over. Read the
script aloud once, mark the tells, rewrite, then re-check every fact against the
screens. List the tells you removed in your reply.

This catalogue is written for Russian: the categories hold in any language, the quoted
phrases do not. For another language keep the nine categories, take that language's
phrases from the source (it is English) or from your own ear, and say in the report that
the pass ran without a tuned list.

Tells that matter in a reel, strongest first:

1. **Staged reveal instead of a statement**: «Сразу видно:», «и вся история:»,
   «Секрет в том, что...», a question answered by the next line. Say the thing.
2. **Contrast with a claim nobody made**: «Не X, а Y». Keep at most one per reel and
   only if the viewer really believes X.
3. **Rows of dramatic fragments**: two or more verbless lines in a row. Merge them
   into one line with a verb.
4. **Rhythm by rule**: triads everywhere, every line three words, the same opener
   twice in a row. One triad per reel, and only if there are three things on screen.
5. **Slogan endings**: «под контролем», «новый уровень», «всё в одном месте»,
   «удобно и быстро». End on the last concrete fact or the action.
6. **Marketing vocabulary**: «удобный», «мощный», «эффективный», «решение»,
   «экономия», «оптимизация». Name what it does and give the number.
7. **Vague numbers and actors**: «много», «несколько», «каждый» when you cannot show
   it. Use the number from the screen and the real actor.
8. **Long dashes.** Banned by the house style.
9. **Grammar slips of machine drafts**: «в одном экране» instead of «на одном экране»,
   calques like «сделать мерж» instead of «слить».

Keep the «ты» voice, a joke, and the specific everyday detail («пока ты пил кофе»).

## Language

Russian is the fully supported path. Another language works; these parts depend on it:

| Part | Where | Other languages |
|---|---|---|
| voice | `voice` in `brand.json` (or in `reel.json`) | any edge-tts voice: `.venv/bin/edge-tts --list-voices` |
| glyphs | `font.subsets` in `brand.json` | the font must have the subset (`validate` checks) |
| pronunciations | `pronunciations` in `brand.json` | respell for the voice of that language |
| speech check | `npm run asrcheck` | Whisper listens in `language`; the number check is Russian only, other languages get plain similarity: listen to the numbers yourself |
| durations | `as: "minutes"`, the `meter` | reads ч м с and h m s off the screen; draws with `units` of `brand.json` |
| numbers off the screen | `ocrLanguages` in `brand.json` | macOS Vision language codes |
| Humanizer pass | above | the phrase lists are Russian; adapt them |
