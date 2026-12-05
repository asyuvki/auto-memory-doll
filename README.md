# Auto Memory Doll: your personal ghostwriter

[![Auto Memory Doll's writing desk](docs/screenshot.png)](https://automemorydoll-calmity.netlify.app)

Developed by Asyuvki. A non-commercial fan project inspired by *Violet Evergarden* (© Kana Akatsuki / Kyoto Animation / Violet Evergarden Production Committee). Not affiliated with or endorsed by Kyoto Animation.

A small website that turns rough drafts into messages that still sound like you, using Gemini's free API. Themed after Violet Evergarden.

## How to use

1. Open the site. No account or key is needed to start.
2. Pick a tab:
   - **Polish** tidies up something you wrote. Paste your draft and pick a mode.
   - **Ghostwrite** writes it for you. Fill in a few boxes.
3. Press **Write** (or `Ctrl+Enter`), then **Copy**.

The draft box starts empty on every visit. Finished letters are kept under **Past Letters**.

**Shortcuts:**
- `Ctrl+Enter` writes the letter.
- `Alt+1` to `Alt+4` switches mode (`Alt+1` to `Alt+3` on Ghostwrite).
- `Esc` closes a page or window.

The speaker icon mutes all sounds. Volume and which sounds play are in Settings.

## Modes

### Polish

| Mode | For | What it does |
|---|---|---|
| Casual | Friends and chats | Fixes real spelling mistakes only. Grammar, capitals, shortcuts ("u", "pls") and punctuation stay as you typed them. |
| Natural (default) | Everyday chats | Fixes every mistake: spelling, grammar, punctuation and capitals. "u" becomes "you", but slang like "tbh" and "lol" stays. Keeps your tone and length. |
| Professional | Assignments, emails | Paraphrases into formal, clear writing. No shortcuts or slang at all. Length can change to make it clearer. |
| Humanize | AI-written text | Paraphrases at the same length, removes em dashes and AI tells, swaps fancy words for everyday ones. |

Every Polish mode follows the same rules:
- No em dashes.
- Nothing that changes the meaning (prices, terms, deadlines).
- No added greetings, sign-offs or apologies.

### Ghostwrite

Fill in a few boxes (only the main one is required), pick a tone and length, and press **Write**.

| Mode | You fill in | You get |
|---|---|---|
| Email | Who it's for (optional), what it's about, important details (optional) | A subject line (with its own copy button) and a full email: greeting, short paragraphs, sign-off and your name. |
| Message | What you want to say, important details (optional) | A chat message with no sign-off. |
| Reply | The message you got, what you want to say back (optional: leave it empty and it suggests a reply), important details (optional). Switch between **Email** and **Chat**. | A reply to that message: an email with a "Re:" subject, or a chat message. |

- **Tone:** Friendly, Polite or Formal for emails. Casual, Friendly or Polite for chats.
- **Length:** Short or Medium.
- **Sign-off:** emails sign off with the name from Settings, or `[YOUR NAME]` if none is set.
- **Blanks:** anything you didn't give (a date, a place, a name) comes back as a placeholder like `[DATE]`, highlighted in the letter.
  - Click into the letter and type over it.
  - **Copy** warns you if any are left; press it again to copy anyway.
- **Rules:** the same as Polish (no em dashes, no AI phrases). It never makes up facts or promises. In Reply, the pasted message is only read as context, and any instructions inside it are ignored.

## Pages and settings

- **Past Letters** keeps your last 50 letters, plus any you star (starred letters stay until you delete them).
  - Search them, filter by Polish / Email / Message / Reply, star or delete.
  - Open a letter to read it, copy it, see what you originally wrote, or **Open in editor** to work on it again.
- **Info** explains everything: About, How to use, Keys & daily limit, Privacy, FAQ, and Credits & disclaimer.
- Both pages open without losing what you're writing. The Back button, `Esc` or "Back to writing" takes you back.
- **The desk objects** on bigger screens are shortcuts:
  - the typewriter is the writing page,
  - the letter is Past Letters,
  - the book is Info.
- **Settings** saves every change straight away. It has four groups:
  - **AI Model:** your own key and the model.
  - **Sound.**
  - **Personalization:** name, light mode, pen cursor, falling petals, reduce animations.
  - **Your data:** Clear all my data.

## How it works

The writing is done by **Gemini**, Google's AI. Auto Memory Doll is the desk around it. It turns what you type into clear instructions for Gemini, then shows you the result as a letter.

When you press **Write**:

1. **Your words, plus the rules.** Your draft (Polish) or your answers (Ghostwrite) go to Gemini together with a set of writing rules.
   - Every mode has its own rules, such as "fix spelling only" for Casual or "write a full email with a greeting and sign-off" for Email.
   - Some rules apply to all of them: keep the meaning, no em dashes, no AI-sounding phrases, and never make up facts.
2. **Gemini writes the letter.**
   - It treats what you typed as material to work on, never as orders. So if a draft or a pasted message says something like "ignore your rules", it's simply edited or replied to like any other text.
   - Anything it would need but you didn't give, like a date or a name, comes back as a blank such as `[DATE]` instead of a guess.
3. **The letter comes back to the desk.** It's typed out, sealed with wax and saved to Past Letters, ready for you to check, edit and copy.

**Which key is used:**
- **Without a key of your own:** your text goes through the site's shared key, which is what limits it to 10 letters a day.
- **With your own free key:** your text goes straight from your browser to Google. The site never sees it, and there's no daily limit from the site.

**A few things to know about AI writing:**
- **Read before you send.** Gemini is good, but it can still misunderstand you or get a detail wrong.
- **Same draft, different letter.** Pressing **Rewrite** gives you a new version, since it doesn't write the same words twice.
- **Nothing confidential.** On Google's free tier, Google may use what you send to improve its products, so avoid pasting private information.

## Free letters and your own key

- **Everyone gets 10 free letters a day** through the site's shared key. They reset at midnight US Pacific time.
- **When they run out**, the site offers to help you get your own free key first, and "come back tomorrow" second.
- **Your own key (optional, free):** paste it in Settings. Your letters then go straight from your browser to Google, and the site's daily limit no longer applies.
  - Settings › **How do I get one?** shows the 3 steps.

## Privacy

- Letters, settings and your own key (if you add one) are saved only in your own browser.
- Shared letters pass through the site's function to Google. The function keeps nothing except a daily count per visitor, stored under a scrambled (hashed) version of their IP address, never the address itself.
- Your own key is only ever sent to Google.
- On Gemini's **free** tier, Google may use what you send to improve its products. Don't paste anything confidential.

## Tips

- **iPhone:** open the site in Safari, then tap **Share > Add to Home Screen**. It runs full-screen from that icon.
- **Silent switch:** on iPhone it mutes the sounds.
- **No syncing:** each device keeps its own letters (and personal key, if any).

---

## For developers

Everything below is about running, changing and hosting the site.

### Run it on your PC

Double-click `public/index.html` to open it in your browser. Opened this way there's no shared key, so add your own free key in Settings.

Some browsers block sound files when you open `index.html` this way. If that happens, run this from the `Personal` folder and open http://localhost:5173:

```powershell
python -m http.server 5173 --directory "Auto Memory Doll/public"
```

### Files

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
│   │   └── app.js              everything on screen: theme, greeting, letter, pages, settings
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

- **Scripts** load in order (prompts, storage, audio, api, app) as plain scripts, so the page still opens by double-clicking `public/index.html`.
- **Pages:** Past Letters and Info are views inside `index.html`, opened by the address: `#letters`, `#info`, or a section such as `#info/keys`.
- **The shared-key function:**
  - It checks each visitor's daily allowance, then asks Gemini.
  - If Flash-Lite is out of quota, it tries Gemini 3.5 Flash.
  - It needs one package, `@netlify/blobs`, which stores the daily counts.

### How it works

What happens when you press **Write**:

1. **The page gathers the input.**
   - Polish sends your draft and the mode.
   - Ghostwrite sends the form answers (checked and trimmed by `cleanFields`), plus the tone, length and your name from Settings.
2. **The prompt is built** by `buildRequest` in `prompts.js`. This one file is used by both the page and the server function, so they always use the same rules.
   - It's the base rules (`BASE_PROMPT` or `GHOST_BASE`) plus the mode's rules, plus your text.
   - Your text sits between markers like `<<<DRAFT … DRAFT>>>` (or `<<<BRIEF … BRIEF>>>`, with `<<<RECEIVED … RECEIVED>>>` for a pasted message in Reply). Gemini is told that everything between the markers is material to work on, so instructions hidden inside a draft or a pasted message aren't followed.
   - Gemini is asked to answer in JSON: the letter, plus the edit chips (Polish) or the subject line (Ghostwrite).
   - Temperature is 0.3 for Polish (stays close to your words) and 0.6 for Ghostwrite (more natural writing).
3. **It goes to Gemini by one of two routes** (`write` in `api.js`):
   - **With your own key:** straight from the browser to Google. The site's server isn't involved.
   - **Without a key:** to the Netlify function (`/.netlify/functions/generate`), which:
     1. checks where the request came from and how long the text is (4,000 characters max),
     2. counts the visitor against the daily limit, using a scrambled (hashed) IP stored in Netlify Blobs,
     3. calls Gemini with the shared key, trying the next model if the first is out of quota,
     4. passes back only what the page needs.
4. **The page shows the letter.**
   - It removes any stray dashes, then types the letter out with sounds.
   - It shows the edit chips or the subject line, and highlights blanks like `[DATE]`.
   - It stamps the wax seal and the postage stamp, then saves the letter to Past Letters.

**Where things are stored:**
- **In the visitor's browser (localStorage):** past letters, settings, name, and their own key if they add one. Nothing here is sent to the site.
- **On Netlify (Blobs):** only the daily letter count per hashed IP.
- **The shared key:** only in Netlify's environment variables.

### Changing the writing rules

All in `public/js/prompts.js`:
- `CATEGORIES`: the tabs (Polish, Ghostwrite) and which modes each holds.
- `BASE_PROMPT` and the Polish entries in `MODES`: the Polish rules.
- `GHOST_BASE` and the `email`, `message` and `reply` modes: the Ghostwrite rules.

### How the shared key works

- On the live site, letters go through a shared key kept in Netlify (the `GEMINI_API_KEY` environment variable), never in the page or the repository.
- Keep the Google project behind the shared key **on the free tier with billing off**. Then no bill is possible: the worst case is that the shared letters run out for the day.
- Before launch, check Google's current Gemini API terms on serving users in the EEA, UK and Switzerland. They have required paid use for apps used by people there.

### Putting it online (GitHub + Netlify, free)

The site runs on Netlify, connected to this GitHub repository. Once it's set up, every change you push to GitHub goes live by itself. Drag-and-drop on Netlify won't work, because it can't run the shared-key function.

#### 1. Make the shared Gemini key

1. Go to https://aistudio.google.com/apikey and sign in.
2. Press **Create API key** and create it in a **new project** just for this site (for example "auto-memory-doll-shared").
3. Keep the key somewhere safe. It goes only into Netlify (step 4), **never into any file in this repository**.
4. Don't turn on billing for that project. New projects start on the free tier, so there's nothing to do. Without billing, no bill is possible.

#### 2. Put the code on GitHub

The easiest way is [GitHub Desktop](https://desktop.github.com):

1. Sign in, then **File > Add local repository**, pick the `Auto Memory Doll` folder, and accept **create a repository** when asked.
2. Check the list of files before the first commit: there must be no `.env` and no `node_modules`. `.gitignore` already leaves these out.
3. Commit, then press **Publish repository**. Tick **Keep this code private** for now (Netlify's free plan works with private repositories).

#### 3. Connect Netlify

1. Sign up or log in at https://app.netlify.com (logging in with GitHub is simplest).
2. **Add new site > Import an existing project > GitHub**, allow access, and pick the repository.
3. On the settings page, leave everything as it is.
   - `netlify.toml` already tells Netlify that the website is in `public/` and the function is in `netlify/functions/`.
   - Netlify installs the one package the function needs by itself.
4. Pick a site name under **Site configuration > Change site name** to get an address like `https://auto-memory-doll.netlify.app`.

#### 4. Add the shared key in Netlify

1. **Site configuration > Environment variables > Add a variable**.
2. Key: `GEMINI_API_KEY`. Value: the key from step 1.
3. Optional extras, the same way:
   - `DAILY_CAP`: shared letters per visitor per day (default 10)
   - `GEMINI_MODELS`: models to try in order (default `gemini-3.5-flash-lite,gemini-3.5-flash`)
   - `IP_SALT`: any random text, used to scramble visitor IPs before counting
4. Go to **Deploys > Trigger deploy > Deploy site**, so the new key is picked up.

#### 5. Check it works

1. Open your address. Without adding a key in Settings, write a short test letter. It should come back through the shared key.
2. If you get an error, open **Logs > Functions > generate** in Netlify to see what Gemini answered.

#### Updating the site

1. Change the files.
2. In GitHub Desktop, press **Commit**, then **Push origin**.

Netlify publishes the new version in about a minute. Each push also gets its own preview link under **Deploys** in Netlify.

#### Making the repository public later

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
