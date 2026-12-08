# Music advent calendar

A personal December 2026 gift: 24 numbered doors, each hiding a song and an optional note. Plain HTML, CSS, and JavaScript. No build, package installation, accounts, analytics, or embedded players.

## Calendar rules

- Uses the viewer's **device-local date and time**.
- Before December 1, 2026, all doors are locked.
- December 1–23 unlocks every door through that date. December 8 unlocks doors 1–8.
- From December 24, 2026, all 24 doors stay available permanently, including in later years.
- Updates at local midnight and when the page regains focus, becomes visible, or returns from browser history.
- YouTube opens in a new tab. Nothing autoplays. Thumbnails load only when a completed song opens.
- No opened-door history is saved.

**This is not private or tamper-resistant.** Anyone can read future songs and personal notes in the public source files. Changing the device clock can unlock doors. Only include content you are comfortable publishing.

## Preview locally

From this project's folder, start any static HTTP server. If Python is installed:

```sh
python -c "import http.server as s; s.SimpleHTTPRequestHandler.extensions_map['.mjs']='text/javascript'; s.ThreadingHTTPServer(('127.0.0.1',8000),s.SimpleHTTPRequestHandler).serve_forever()"
```

Open <http://127.0.0.1:8000>. Stop the server with `Ctrl+C`.

The command explicitly sets the JavaScript MIME type for `.mjs` files because some Windows installations otherwise serve them as plain text. On systems with correct MIME types, `python -m http.server 8000 --bind 127.0.0.1` also works.

Do not double-click `index.html`: browsers may block JavaScript modules and JSON fetching through `file://`. Python is only an optional preview tool, not a website dependency. Use a current Chrome, Edge, Firefox, or Safari with native `<dialog>` support.

## Add your songs

**All 24 supplied entries are intentional drafts, not a finished playlist.** They use placeholder titles and artists, `null` release years, and empty YouTube links. An unlocked draft shows **“Song not added yet”**, without a broken video preview. Categories are placeholders too; change them to fit your songs.

All content lives in [`songs.json`](./songs.json). In GitHub:

1. Open the repository, then `songs.json`.
2. Click the pencil (**Edit this file**).
3. Replace one day's placeholder values. Keep its `day` unchanged.
4. Click **Commit changes** and commit directly to `main` for an immediate website update after deployment.
5. After GitHub finishes deploying, reload the website and check the edited entry if its day is unlocked.

Copy-and-paste example of a **completed entry** (illustration only; not a playlist recommendation):

```json
{
  "day": 1,
  "title": "Never Gonna Give You Up",
  "artist": "Rick Astley",
  "releaseYear": 1987,
  "youtubeUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  "category": "classic",
  "notes": "A little note about why I chose this song.\nA second line, if you like."
}
```

This example shows one object. Keep it inside the existing array of 24 objects; do not replace the entire file with it.

### Content rules

| Field | Accepted value |
| --- | --- |
| `day` | A unique integer from 1 to 24; include every day exactly once. |
| `title` | Nonempty song title in double quotes. |
| `artist` | Nonempty artist name in double quotes. |
| `releaseYear` | Positive whole number, without quotes. `null` is allowed for a draft. |
| `youtubeUrl` | A full YouTube watch or short sharing link. Use `""` for a draft. |
| `category` | Exactly `"classic"`, `"christmas"`, or `"modern"` (lowercase). |
| `notes` | Optional plain text. Omit it or use `""` to hide the note. |

Supported links include `https://www.youtube.com/watch?v=VIDEO_ID` and `https://youtu.be/VIDEO_ID`, with a real 11-character video ID. Common sharing parameters such as `?si=...`, `&t=...`, and `&list=...` are accepted; the website generates a clean video link and does not preserve timestamps or playlists. Mobile and music YouTube watch links also work. Shorts, playlists without a video ID, embedded-player links, lookalike domains, and non-HTTP(S) protocols are not accepted. Copy a video's ordinary **Share** link instead.

An entry remains a draft while its year is `null` **or** its YouTube link is empty. A nonempty invalid link or an invalid field is an error, not a draft. A malformed entry prevents the calendar from loading and shows a useful error rather than publishing silently broken content.

JSON tips:

- Use double quotes, not single quotes, around field names and text.
- Separate objects with commas, but do not add a trailing comma after the last object or field.
- Keep the outer `[` and `]`, and each object's `{` and `}`.
- Write `null`, not `"null"`, for a draft year.
- Escape quotes inside text as `\"`; use `\n` for line breaks.
- Do not add comments or HTML. Editable text is displayed as plain text, never executed.

YouTube videos can become private, unavailable, or region-restricted. A valid URL does not guarantee playback. A failed thumbnail leaves the **Watch on YouTube** text link usable.

## Test

Install **Node.js 22 or later** for development checks only. No `npm install` is needed:

```sh
node --test tests/calendar.test.mjs
```

Tests cover local midnight/year boundaries, permanent unlocking, next-local-midnight scheduling, day ordering, content validation, drafts, optional notes, safe YouTube URL parsing, and the actual `songs.json`. Drafts are valid test input; passing tests do not mean the playlist is finished or videos are playable.

For UI checks, preview at 320, 390, 768 px, and desktop width. Use Tab, Shift+Tab, Enter/Space, and Escape; check dialog focus returns to its door. Verify long notes, missing notes, broken thumbnails, fetch/JSON errors, and all-locked/partly-unlocked/fully-unlocked dates. Check current Chromium, Firefox, and Safari/iOS when available. Use browser clock emulation for date tests; there is no production unlock override. Check a tab across midnight and after returning from the background.

## Host for free on GitHub Pages

The repository is `nrgrotty/music-advent-calendar`. On a free GitHub account, use a **public** repository. Do not make private notes public by accident.

1. Add your 24 songs and check their links, release years, and categories before sharing the finished gift.
2. Commit and push the website to `main`. From this folder, for the initial implementation:

   ```sh
   git add index.html styles.css app.js calendar.mjs songs.json tests/calendar.test.mjs .nojekyll README.md
   git commit -m "Build music advent calendar"
   git push origin main
   ```

3. On GitHub, open the repository's **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select **main** and **/(root)**, then click **Save**.
6. Wait for GitHub's Pages deployment to finish. Check the **Actions** tab if needed; GitHub supplies the deployment workflow.
7. Open the exact address shown in **Settings → Pages**. For this repository, the expected address is <https://nrgrotty.github.io/music-advent-calendar/>.
8. Test that address on your phone and computer, then send it to your boyfriend by message or email. He needs no GitHub account or app.

No custom domain, API key, paid service, or custom GitHub Actions workflow is required. `.nojekyll` serves the static files directly. All site paths are relative, so a repository subpath works without configuration. Do not enable hosting until you are ready for the files and notes to be public.

## Update after publishing

1. Edit `songs.json` on GitHub using the steps above. For heading or design changes, edit `index.html` or `styles.css` instead.
2. Commit changes to `main`. Pages automatically redeploys; there is no manual rebuild or upload.
3. Wait for deployment to finish, then reload the same website URL. If old content persists, try a hard refresh or a private tab.
4. Check the updated entry. The shared URL stays the same, so there is no need to resend it.

If you edit locally instead, run the tests, commit the edited files, and `git push origin main`. If you also edit through GitHub, first run `git pull --ff-only` with a clean working tree before making local changes. If an edit breaks JSON, use GitHub's file history to restore that file's previous content and commit the correction.

### Before sharing the finished gift

- Replace **every** draft title, artist, year, URL, and category as needed.
- Open all 24 links yourself and verify the release years and categories.
- Remove anything you do not want in public source files.
- Run the tests and check the deployed page on a phone and a computer.
- Remember: doors follow the viewer's date, not the owner's date, and remain open permanently after December 24, 2026.
