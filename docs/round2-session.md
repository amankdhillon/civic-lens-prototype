# Round 2 session page (session.html)

A focused prototype for the Week 10 role-play: one fictional city (Bayview), one decision (the Maple Avenue protected bike lane), two agenda items, and four roles. It uses the same Supabase project as the main app. index.html is unchanged.

## Set up (once)
1. In the Supabase SQL Editor, run `supabase/migration-9-session.sql`.
2. Change the facilitator code on the last line of that file first (default: `maple-facilitator`). Share it only with your team.
3. Push to GitHub Pages. Peers open `.../session.html`.

## Roles
- Resident of Hillside (District 2): can post on both items.
- Resident of Eastgate (District 3): can post on the City Council item only; read-only on the planning group item.
- Neighbor with background: Hillside resident with a fact sheet in the app; posts Explanations with sources.
- Facilitator (needs the code): moves everyone through the 3 steps, checks the AI summary, reads error reports, posts the result.
- The hidden "AI" teammate also signs in as Facilitator and writes summaries in Facilitator tools (menu).

## Running the session
1. Step 1, Discuss: residents post. Posts appear for everyone within about 4 seconds.
2. Step 2, Check the summary: the hidden teammate uses "Insert starter draft" (it contains one planted error), edits it to match the discussion, and saves it as an AI draft. Watch whether residents report the error or the facilitator catches it. Then "Save and mark checked".
3. Step 3, Vote held: save the result and "How the discussion was used", then switch to step 3. Posting closes; everything stays readable. The planning group's result is fixed text in `js/session/scenario.js` (`plannersOutcome`).
Everyone gets a short notice when you change the step. Residents don't see any summary until step 2, so the hidden teammate can draft early.
Use "Reset the session" between rehearsal and the real run.

## Notes
- Joining sets your profile's districts to Bayview ones. Pick a San Diego address again in the main app if you go back to it.
- Explanations are stored as kind `information`, with the source on a final `Source:` line.
