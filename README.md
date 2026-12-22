# Pace2Learn

**Turn YouTube courses into a personal learning plan.**

Pace2Learn is a study companion for students who learn from YouTube. Add a playlist or a single lecture, track how much you have watched, see what is left, estimate your completion date, and compare course transcripts against your syllabus.

## Features

- Track individual YouTube videos and playlists by URL.
- Watch inside the built-in player or mark lectures complete manually.
- View percentage completed, finished lectures, average daily study pace, estimated days remaining, and daily history.
- Sync newly added videos from a playlist.
- Check syllabus coverage with Google Gemini using available YouTube captions.
- Request lecture summaries from transcripts (see current development notes below).
- Use the Pace2Learn Sync browser extension to track supported YouTube watch pages outside the app.
- Manage accounts, timezone preferences, recovery codes, and data deletion.

## Screenshots

### Learning dashboard

![Pace2Learn dashboard with example courses and completion progress](docs/screenshots/dashboard-demo.png)

The dashboard screenshot uses fictional student and course progress data; no real account information is shown.

### Sign in

![Pace2Learn sign-in screen](docs/screenshots/login.png)

### Recover your account

![Password reset screen](docs/screenshots/reset-password.png)

### Browser extension setup

![Pace2Learn Sync configuration screen with blank token](docs/screenshots/extension-settings.png)

## Getting started

### 1. Prerequisites

- Git and Node.js **22.12+ or 24+** (the installed Prisma 7 version also supports Node 20.19+).
- npm.
- A PostgreSQL database for this application, such as a local PostgreSQL database or a dedicated hosted PostgreSQL instance.
- A YouTube Data API v3 key for fetching video and playlist details.
- A Gemini API key for AI-based syllabus analysis and summaries.

### 2. Clone and install

```bash
git clone https://github.com/namankumarsingh771-coder/Pace2Learn.git
cd Pace2Learn
npm ci
```

### 3. Set up environment variables

Create a file named `.env` in the project root (next to `package.json`). Replace each placeholder with **your own** value. Do not use someone else's keys.

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="REPLACE_WITH_RANDOM_SECRET"
YOUTUBE_API_KEY="REPLACE_WITH_YOUTUBE_API_KEY"
GEMINI_API_KEY="REPLACE_WITH_GEMINI_API_KEY"
GEMINI_MODEL="REPLACE_WITH_SUPPORTED_GEMINI_MODEL"
CRON_SECRET="REPLACE_WITH_ANOTHER_RANDOM_SECRET"
APP_TZ="Asia/Kolkata"
# Optional: ADMIN_USERNAME="your_admin_username"
```

For local PostgreSQL, adjust the connection URL and SSL options to match your database. Choose a currently available text-generation model your Gemini account supports; check the [Gemini model list](https://ai.google.dev/gemini-api/docs/models) and set its exact model ID. Generate independent random secrets for authentication and scheduled jobs with this command (run once for each secret):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

- **YouTube:** Enable YouTube Data API v3 in Google Cloud and create an API key. Follow the [official setup guide](https://developers.google.com/youtube/data/getting-started).
- **Gemini:** Create your key in [Google AI Studio](https://aistudio.google.com/app/apikey). Model access and quotas depend on the account.
- **Database:** Use a new or dedicated database, not a production database belonging to someone else.

The real `.env` file is ignored by Git. Keep all keys, database passwords, authentication secrets, extension tokens, and recovery codes private. Never add them to this README, browser-side code, screenshots, or Git commits.

### 4. Initialize the database

Run the following from the project directory after setting the database URL:

```bash
npx prisma generate
npx prisma db push
```

`db push` applies the schema to the configured database. Only run it against a database you intend to initialize or update; back up any existing data first.

### 5. Run the development server

```bash
npm run dev
```

Visit **[http://localhost:3000](http://localhost:3000)**. If Next.js chooses another port, use the address printed by the terminal and update `NEXTAUTH_URL` to match.

## How to use Pace2Learn

### Create an account

1. Open the app and select **Create an account**.
2. Choose a username (3–20 lowercase letters, numbers or underscores) and a password of at least 8 characters.
3. Save the recovery code somewhere private. It is shown only once.
4. Continue to the dashboard. Use your username and password to log in again later.

### Track a course

1. Copy a public YouTube playlist or video URL.
2. Paste it into the input on the dashboard and click **Track**.
3. Open the course card to view the lecture list and progress statistics.
4. Play a lecture in the embedded player to record watch time. You can also mark lectures complete manually or undo completion.
5. For playlists, select **Sync new videos** to import lectures added since you first tracked the course.

The progress page shows the percentage completed, lectures finished, estimated daily pace, estimated finish date, and daily history. Pace uses the average study time over the past seven days (or fewer for a newly added course). Completion estimates are unavailable until there is recorded progress.

### Check your syllabus

1. Open a tracked course.
2. Scroll to **Syllabus check** and paste the syllabus topic by topic (at least 20 characters).
3. Click **Analyze**.
4. Review the estimated coverage percentage, covered topics, missing topics, and any available evidence from lecture transcripts.

The feature depends on captions being available and on Gemini access. AI-generated analysis can be incomplete or mistaken, so verify results against the actual course. Do not paste sensitive information: the syllabus and relevant transcripts are processed by Google's Gemini API.

### Summarize a lecture

Start a video in the embedded player and select **Summarize this video**. The app requests a transcript-based Gemini summary. The current checkout has an unfinished integration between the summary API and its display component, so this feature needs a code fix before it can be relied on. Videos without accessible captions cannot be summarized.

### Set up the browser extension

Use the extension for supported YouTube video pages outside the app. This is a locally loaded extension, not a Chrome Web Store listing.

1. Start Pace2Learn and log in.
2. Open **Settings → Extension token → Generate token**. Copy your token and keep it private.
3. In Chrome, open `chrome://extensions` (or `edge://extensions` in Edge).
4. Enable **Developer mode** and select **Load unpacked**.
5. Select the repository's `extension/` directory (the folder containing `manifest.json`).
6. Open the extension's options. Enter `http://localhost:3000` and the token, then select **Save**.
7. Watch a lecture from a tracked course on YouTube and check progress in Pace2Learn.

The manifest currently grants server access only to `http://localhost:3000/*`. For a different host or port, update the corresponding manifest permission and reload the unpacked extension. The current checkout's options page also references `options.js` while the script is named `option.js`; until corrected, update that script reference to `option.js` before loading the extension. The options screenshot shows the real configuration form, not a verified end-to-end extension connection.

### Settings and password recovery

Use **Settings** to set your time zone so daily progress reflects your local day, or to delete your account and progress. If you forget your password, use **Forgot password?**, enter your username and saved recovery code, and choose a new password.

## How it works

```mermaid
flowchart LR
    A[Student] --> B[Next.js web app]
    C[YouTube sync extension] -->|Authenticated watch events| B
    B -->|Metadata| D[YouTube Data API]
    B -->|Captions| E[YouTube transcripts]
    B -->|Syllabus and transcripts| F[Gemini API]
    B --> G[Prisma ORM]
    G --> H[(PostgreSQL)]
```

- **Frontend:** Next.js App Router, React, TypeScript, CSS.
- **Backend:** Next.js route handlers, NextAuth credentials authentication, hashed passwords/recovery codes, and token-authenticated extension requests.
- **Database:** PostgreSQL with Prisma ORM records users, playlists, videos, progress, transcripts, and daily snapshots.
- **AI:** Google Gemini generates syllabus coverage analysis and intended lecture summaries based on captions.
- **Extension:** Manifest V3 browser extension sends watch events for tracked videos; ads and unsupported video pages are skipped.

## Project layout

```text
Pace2Learn/
├── src/app/           # Pages and server-side API routes
├── src/components/    # Player, dashboard controls, progress and study UI
├── src/lib/           # Authentication, pace, YouTube, Gemini and database logic
├── prisma/            # PostgreSQL data schema
├── public/            # Static assets and service worker
├── extension/         # Pace2Learn Sync browser extension
├── docs/screenshots/  # Application screenshots
├── .gitignore
├── package.json
└── README.md
```

## Production and troubleshooting

- The current source starts in development mode, but the production build has an existing TypeScript error in the playlist-summary route: `summarizeVideo` expects a third argument. Resolve the summary API/UI integration before relying on `npm run build` and `npm start`.
- A blank or failed course import can indicate a private, unavailable, deleted or live video, invalid URL, or YouTube API quota/key issue.
- If Gemini analysis fails, check model availability, captions, API quota and server configuration.
- If database initialization fails, verify PostgreSQL connectivity and the `DATABASE_URL` value.
- For hosted deployments, configure secrets in the hosting provider's environment settings, set `NEXTAUTH_URL` to the deployed URL, and use HTTPS. The protected `GET /api/cron/midnight` endpoint can be scheduled with an Authorization bearer header containing your own `CRON_SECRET` to finalize daily history. Do not put that secret in a public URL.

The GitHub repository contains the source code. Use the local tutorial to start the app; GitHub alone does not host the running Next.js backend.

## Author

Naman Kumar Singh — [GitHub](https://github.com/namankumarsingh771-coder).
