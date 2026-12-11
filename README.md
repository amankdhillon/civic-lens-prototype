# Civic Lens live prototype

A phone app where students talk over a UC San Diego student government decision before their rep votes on it. A facilitator runs live sessions from a laptop console.

| Page | What it is |
|---|---|
| `index.html` with no `?s=` (also `demo.html` or `?demo=1`) | **Demo mode.** Opens straight into the app with sample data. Nobody needs to be running a session. Link to this one from your site. |
| `index.html?s=CODE` | The tester app for a live session (the team console's QR code points here). |
| `team.html?s=CODE` | The team console (passcode protected). |
| `prototype-v1.html` | The original offline design prototype, kept for reference. |

All the files sit together in one folder. There is no build step.

---

## Put it on your own GitHub (about 5 minutes)

1. On github.com, click **New repository**. Give it a name (for example `civic-lens`), set it to **Public**, and click **Create repository**.
2. On the new repo's page, click **uploading an existing file**. Drag in **every file from this folder** (not the folder itself) so `index.html` sits at the top level of the repo. Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Build and deployment*, set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, then click **Save**.
4. Wait 1–2 minutes, then refresh that page. It shows your site address: `https://YOUR-USERNAME.github.io/civic-lens/`.

Demo mode works as soon as the site is live. It doesn't need Supabase at all. **This is the link for graders, employers and your portfolio:**

- `https://YOUR-USERNAME.github.io/civic-lens/` (opens the demo)
- `https://YOUR-USERNAME.github.io/civic-lens/demo.html` (same thing)

To update the site later, upload the changed files the same way. They replace the old ones.

---

## Set up Supabase (only needed for live sessions)

### 1. Create the project
On supabase.com, click **New project**. Any name and region will do. Save the database password somewhere safe, although the app never uses it.

*Already have the old Civic Lens project? You can reuse it. Skip to step 2. Running the new script keeps your sessions, posts and passcode.*

### 2. Run the database script
1. Open `schema.sql` in a text editor. Near the top, change `PUT-YOUR-PASSCODE-HERE` to a team passcode. Pick something long, like three random words. Only your team should know it.
2. In Supabase, open **SQL Editor → New query**. Paste in the **whole** file and click **Run**.
3. You should see *Success. No rows returned*. Notices like "already exists, skipping" are normal.
4. Don't save your passcode back into the copy of `schema.sql` that goes on GitHub. Change it back to `PUT-YOUR-PASSCODE-HERE` before you upload.

The script is safe to run again whenever `schema.sql` changes. It never deletes data and never resets the passcode. To change the passcode later, run this in the SQL Editor:
```sql
update priv.config set value = 'new-passcode' where key = 'team_passcode';
```

> **You no longer need `sql-patch-optional-source.sql`.** Its change is now part of `schema.sql`, with a safety check added. You can delete that file.
>
> Supabase's *Security Advisor* may flag `posts_feed` as a "security definer view". That's intentional. Phones read posts through this view so they never see who wrote an anonymous post.

### 3. Connect the app
1. In Supabase, go to **Project Settings → API Keys**. Copy the **Project URL** and the **publishable** key (it starts with `sb_publishable_`). On older projects this is the `anon` `public` key.
2. Open `config.js` and paste them in:
   ```js
   SUPABASE_URL:'https://YOUR-PROJECT.supabase.co',
   SUPABASE_ANON_KEY:'sb_publishable_…',
   ```
   Both values are meant to be public. **Never** paste the `secret` / `service_role` key.
3. Upload the changed `config.js` to GitHub.

### 4. Check that it works
1. Open `https://YOUR-USERNAME.github.io/civic-lens/team.html?s=TEST1`, enter the passcode, and click **Create session**.
2. Open the tester link the console shows (`…/civic-lens/?s=TEST1`) on your phone and join.
3. If the tester page says *"This copy of the app isn't connected"*, check `config.js`. If it says *"This session isn't open yet"*, create the session in the console first.

---

## Links for a live session (replace CODE with your session code)
- Testers: `…/?s=CODE` (the team console shows this as a QR code). A link **without** `?s=` opens the demo instead.
- Team console: `…/team.html?s=CODE` (asks for the passcode; don't share it).
- Teammates who post live (e.g. "College council chair"): `…/?s=CODE&team=1`. They enter a title and the passcode.
- Several fake phones in one browser for testing: add `&as=1`, `&as=2`, … to the tester link.

## Run-day checklist
1. Open the team console with a fresh code (e.g. `?s=SUNGOD`) and click **Create session**.
2. Project the QR code. Wait for people to join (the count updates live).
3. Optional: **Add starter posts** so discussions don't open empty.
4. **Start the session** (tap twice). Check the preview first; use *Number of reps* to override it.
5. For each decision: **Open the discussion → Close → Start the vote → Show the result** (two taps each; "Step back" if you misclick).
6. Before closing a discussion, go to the Summaries tab and click Publish. Reports arrive live in the Reports tab. "Fix the planted error" rewrites the bullet.
7. In the Results tab, type the "what changed" note before showing the result.
8. In the Export tab, download the CSVs before you reset. Anonymous posts are marked in `posts.csv`.

## Dry run
After Start, click **Add 15 test bots**, then **Make bots act** at each stage (posts while Open, reports while Closed, votes while Vote). When you're done, reset (type RESET) or just use a new code for the real session.

## Notes
- Phones update by live subscription plus a 7-second safety refresh. The console refreshes every 3 seconds and only reacts to its own session.
- Votes, rep votes and reports can't be read from any phone. Phones only get totals.
- **Anonymous posts** hide the name and college from other students. They can't be read from the posts table, and live updates don't carry them. The facilitator still sees the author in the console and the export, and the app tells students so.
- Source links on explanations are optional, but must be `http(s)://` links. Explanations with a source get a **Sourced** badge and appear first.
- Late joiners after Start are dropped into a random group.
- Demo mode keeps its sample data in the visitor's browser only (*Start the demo over* resets it). It never contacts Supabase.
