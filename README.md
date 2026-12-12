# Civic Lens · UC San Diego edition

Civic Lens mirrors city and local government on a campus. Students learn what's being decided, talk it over, and vote until the meeting starts. Officials then get that input before they decide.

This is the final class prototype for COGS 123 (Social Computing). **All content is sample content written by our team.**

## Open it
- `index.html`: **the main link.** The plain app, with no demo banner or controls. It runs entirely in the visitor's browser with sample data. There's no server, no login and no database.
- `index.html?demo=1` (or `demo.html`): the same app plus **Demo controls**, for graders who want to see every decision state quickly. Its data is kept separate from the main link's.
- `prototype-v1.html`: our first design prototype, kept as evidence of the design process.

Nobody needs to run anything. Anyone with the link can use it for as long as it's hosted.

## How it works
- **Create a profile** (Student or Guest) → **Welcome** (shown once) → **Home**.
- **Tabs:** Home · Calendar · Discuss · Profile. The bell on Home opens Activity.
- **Every decision belongs to a meeting.** Its status comes from the meeting time (America/Los_Angeles):
  - **Open** before the meeting: discuss, vote, and star the post that helped most. Results stay hidden until input closes.
  - **Closed** after the meeting: the student input summary is shown. It has the vote split overall and by college and year, with groups under 5 votes hidden, plus the most-starred posts and top questions.
  - **Outcome** when the sample data has one: the result, whether the council voted with the student majority, and any note from officials.
- **Demo controls** (only on the `?demo=1` link; beside the phone on a laptop, or the banner button on a phone): **Jump to Open / Closed / Outcome** for the decision on screen, and **Start the demo over**.
- Votes, posts and stars are saved only in the visitor's browser.

Because the dates are real, the calendar follows today's date. December meetings are past and January meetings are open. After the last meeting (Jan 21, 2027) every decision shows as closed or decided. The `?demo=1` link can still reopen any of them.

## Files
| File | What it is |
|---|---|
| `meetings-data.js` | Source of truth: 16 college council meetings, 56 agenda items, sample discussions, outcomes, and the sample-content notice |
| `past-discussions.js` | Extra sample discussion for the December (past) meetings |
| `demo-db.js` | The in-browser data store: status from meeting time, sample voters, votes, stars, posts, activity |
| `app.js` | All screens |
| `app.css` | The look |
| `common.js` | Icons, time formatting (always shown in America/Los_Angeles) |
| `old-live-version/` | The previous live version (Supabase + team console). Not used anymore and safe to delete. |

## Editing content
- **Add or change a meeting or agenda item:** edit `meetings-data.js`. Each meeting has `date` (`YYYY-MM-DD`) and `time` (`HH:MM`, 24-hour, Pacific time). Give a past item an `outcome` and it shows the Outcome screen after the meeting.
- **Location:** meetings show "Location to be announced" until you replace `"[Location]"` with a real place.
- **Sample voters** for the summary are generated to match each past item's `outcome.students` split. For upcoming items they're generated from a fixed seed, so the numbers are the same for every visitor.

## Publish on GitHub Pages
1. In your repo on github.com, click **Add file → Upload files** and drag in everything in this folder (you can skip `old-live-version`). Click **Commit changes**.
2. Go to **Settings → Pages**. Set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, then click **Save**. Use the folder your files are in if it isn't the root.
3. After 1–2 minutes the page shows your link. Open it on your phone to check.
