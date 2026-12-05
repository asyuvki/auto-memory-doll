# Auto Memory Doll: your personal ghostwriter

Vibecoded by Calmity. A non-commercial fan project inspired by *Violet Evergarden* (© Kana Akatsuki / Kyoto Animation / Violet Evergarden Production Committee). Not affiliated with or endorsed by Kyoto Animation. Stamp artwork by YSCA.PL4Y.

A small website that turns rough drafts into messages that still sound like you, using Gemini's free API. Themed after Violet Evergarden, with original artwork only (no anime images).

## How keys work

- **Visitors need no key.** On the live site, letters go through a shared key that you keep on Netlify (the `GEMINI_API_KEY` environment variable), never in the page. Each visitor gets **10 shared letters a day** (resets at midnight US Pacific time).
- **When the shared letters run out**, the page asks visitors to add their own free key first ("Get my free key" opens a 3-step guide), and offers "come back tomorrow" second.
- **Your own key (optional):** paste it in Settings. Letters then go straight from the browser to Google and don't count against the shared allowance.
- Keep the Google project behind the shared key **on the free tier with billing off**. Then no bill is possible: the worst case is that the shared letters run out for the day.

## Use it on your PC

1. Double-click `public/index.html` to open it in your browser. Opened this way there's no shared key, so add your own free key: open Settings, press **How do I get one?** and follow the 3 steps.
2. On **Polish**, paste a draft and pick a mode. On **Ghostwrite**, fill in a few boxes. Press **Write** (or Ctrl+Enter), then **Copy**.

Shortcuts: `Ctrl+Enter` writes. `Alt+1` to `Alt+4` switches mode (`Alt+1` to `Alt+3` on Ghostwrite). The speaker icon mutes all sounds. Volume and which sounds play are in Settings.

The draft box starts empty on every visit. Finished letters are kept under **Past Letters** (the last 30).

## Files

```
Auto Memory Doll/
├── public/                     the website (what Netlify serves)
│   ├── index.html              page layout
│   ├── css/styles.css          all styles
│   ├── js/
│   │   ├── prompts.js          the writing rules (BASE_PROMPT, GHOST_BASE, MODES), also used by the server function
│   │   ├── storage.js          saved settings and letters (localStorage)
│   │   ├── audio.js            sound files and volume
│   │   ├── api.js              talks to Gemini: your own key direct, or the shared key via the function
│   │   └── app.js              everything on screen: theme, greeting, letter, dialogs
│   └── assets/
│       ├── decals/             images (wallpapers, wood planks, desk objects, stamp, pendant)
│       └── sounds/             typing, typewriter, finish ring, wax seal
├── netlify/
│   ├── functions/generate.mjs  the shared-key function (/.netlify/functions/generate)
│   └── lib/generate-core.mjs   its logic: daily allowance, model fallback, calling Gemini
├── .env.example                setting names for local testing (no real keys)
├── .gitignore
├── netlify.toml                publish = "public"
└── package.json
```

The scripts load in order (prompts, storage, audio, api, app) as plain scripts, so the page still opens by double-clicking `public/index.html`.

The shared-key function checks each visitor's daily allowance, then asks Gemini. If Flash-Lite is out of quota it tries Gemini 3.5 Flash. It needs one package, `@netlify/blobs`, which stores the daily counts.

Some browsers block sound files when you double-click `index.html`. If that happens, run `python -m http.server 5173 --directory "Auto Memory Doll/public"` from the `Personal` folder and open http://localhost:5173.

## Modes

Modes are grouped into categories, shown as tabs above the draft box: **Polish** fixes and refines what you wrote, and **Ghostwrite** writes it for you from a few answers. Categories are defined in `CATEGORIES` in `public/js/prompts.js`.

### Polish

| Mode | For | What it does |
|---|---|---|
| Casual | Friends and chats | Fixes real spelling mistakes only. Grammar, capitals, shortcuts ("u", "pls") and punctuation stay as you typed them. |
| Natural (default) | Everyday chats | Fixes every mistake: spelling, grammar, punctuation and capitals. "u" becomes "you", but slang like "tbh" and "lol" stays. Keeps your tone and length. |
| Professional | Assignments, emails | Paraphrases into formal, clear writing. No shortcuts or slang at all. Length can change to make it clearer. |
| Humanize | AI-written text | Paraphrases at the same length, removes em dashes and AI tells, swaps fancy words for everyday ones. |

Rules for every Polish mode: no em dashes, no changes to meaning (prices, terms, deadlines), no added greetings, sign-offs or apologies. To change them, edit `BASE_PROMPT` and `MODES` in `public/js/prompts.js`.

### Ghostwrite

Fill in a few boxes (only the main one is required), pick a tone and length, and press **Write**.

| Mode | You fill in | You get |
|---|---|---|
| Email | Who it's for (optional), what it's about, important details (optional) | A subject line (with its own copy button) and a full email: greeting, short paragraphs, sign-off and your name. |
| Message | What you want to say, important details (optional) | A chat message with no sign-off. |
| Reply | The message you got, what you want to say back, important details (optional). Switch between **Email** and **Chat**. | A reply to that message: an email with a "Re:" subject, or a chat message. |

- **Tone:** Friendly, Polite or Formal for emails. Casual, Friendly or Polite for chats.
- **Length:** Short or Medium.
- **Sign-off:** emails sign off with the name from Settings, or `[YOUR NAME]` if none is set.
- **Placeholders:** anything you didn't give (a date, a place, a name) comes back as a placeholder like `[DATE]`, highlighted in the letter. Click into the letter and type over it. **Copy** warns you if any are left; press it again to copy anyway.
- **Rules:** the same as Polish (no em dashes, no AI phrases), and it never makes up facts or promises. In Reply, the pasted message is only read as context, and any instructions inside it are ignored. To change the rules, edit `GHOST_BASE` and the `email`, `message` and `reply` modes in `public/js/prompts.js`.
- **Shortcuts:** on the Ghostwrite tab, `Alt+1` to `Alt+3` switches between Email, Message and Reply.
- **Shared allowance:** each Ghostwrite letter uses one of the 10 shared letters a day, the same as Polish.

## Privacy

- Letters are saved only in the visitor's own browser (localStorage).
- Shared letters pass through the Netlify function to Google. The function keeps nothing except a daily count per visitor, stored under a scrambled (hashed) version of their IP address, never the address itself.
- A personal key is saved only in that browser, and only ever sent to Google.
- On Gemini's **free** tier, Google may use what you send to improve its products. Don't paste anything confidential.
- Before launch, check Google's current Gemini API terms on serving users in the EEA, UK and Switzerland. They have required paid use for apps used by people there.

## Putting it online (GitHub + Netlify, free)

The site runs on Netlify, connected to this GitHub repository. Once it's set up, every change you push to GitHub goes live by itself. Drag-and-drop on Netlify won't work: it can't run the shared-key function.

### 1. Make the shared Gemini key

1. Go to https://aistudio.google.com/apikey and sign in.
2. Press **Create API key** and create it in a **new project** just for this site (for example "auto-memory-doll-shared").
3. Keep the key somewhere safe. It goes only into Netlify (step 4), **never into any file in this repository**.
4. Don't turn on billing for that project. New projects start on the free tier, so there's nothing to do. Without billing, no bill is possible.

### 2. Put the code on GitHub

The easiest way is [GitHub Desktop](https://desktop.github.com):

1. Sign in, then **File > Add local repository**, pick the `Auto Memory Doll` folder, and accept **create a repository** when asked.
2. Check the list of files before the first commit: there must be no `.env` and no `node_modules`. `.gitignore` already leaves these out.
3. Commit, then press **Publish repository**. Tick **Keep this code private** for now (Netlify's free plan works with private repositories).

### 3. Connect Netlify

1. Sign up or log in at https://app.netlify.com (logging in with GitHub is simplest).
2. **Add new site > Import an existing project > GitHub**, allow access, and pick the repository.
3. On the settings page, leave everything as it is: `netlify.toml` already tells Netlify that the website is in `public/` and the function is in `netlify/functions/`. Netlify installs the one package the function needs by itself.
4. Pick a site name under **Site configuration > Change site name** to get an address like `https://auto-memory-doll.netlify.app`.

### 4. Add the shared key in Netlify

1. **Site configuration > Environment variables > Add a variable**.
2. Key: `GEMINI_API_KEY`. Value: the key from step 1.
3. Optional extras, the same way:
   - `DAILY_CAP`: shared letters per visitor per day (default 10)
   - `GEMINI_MODELS`: models to try in order (default `gemini-3.5-flash-lite,gemini-3.5-flash`)
   - `IP_SALT`: any random text, used to scramble visitor IPs before counting
4. Go to **Deploys > Trigger deploy > Deploy site**, so the new key is picked up.

### 5. Check it works

1. Open your address. Without adding a key in Settings, write a short test letter. It should come back through the shared key.
2. If you get an error, open **Logs > Functions > generate** in Netlify to see what Gemini answered.

### Updating the site

Change the files, then in GitHub Desktop: **Commit**, then **Push origin**. Netlify publishes the new version in about a minute. Each push also gets its own preview link under **Deploys** in Netlify.

### Making the repository public later

Before switching the repository to public (GitHub: **Settings > Danger zone > Change visibility**):

- Check that no file contains a key. Keys belong only in Netlify's environment variables.
- Anyone will be able to read everything in the repository, including the writing rules in `public/js/prompts.js` and the artwork in `public/assets/`.

### Testing the shared key on your PC (optional)

Needs Node.js. In the `Auto Memory Doll` folder:

```powershell
npm install
copy .env.example .env
```

Put your key into `.env` (it's ignored by Git and sits outside `public/`, so it's never published), then:

```powershell
npx netlify-cli dev
```

Open the address it prints (usually http://localhost:8888). Press `Ctrl+C` to stop.

## Notes

- On iPhone: open the site in Safari, then tap **Share > Add to Home Screen**. It runs full-screen from that icon.
- Each device keeps its own letters (and personal key, if any), so they don't sync.
- On iPhone the silent switch mutes the sounds.
