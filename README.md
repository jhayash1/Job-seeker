# Careerflow Job Portal

A React dashboard with a Node.js API that displays recent software developer
openings matched to the resume's React, Next.js, TypeScript, and Node.js skills.
Listings stay in the dashboard; the app does not open job-board pages.
Each listing shows its source, and its **Apply** action opens the provider's
application page only when clicked.

## Setup

1. Install Node.js 18.17 or newer.
2. Create a JSearch subscription on RapidAPI and copy its API key.
3. Copy `.env.example` to `.env` and set `RAPIDAPI_KEY` to your key.
4. Run `npm install`, then `npm run dev`.
5. Open `http://localhost:5173`.

The Node API calls JSearch from the server, filters results to the last 24 hours,
and caches the response for 24 hours. API keys are never sent to the browser.
Use **Refresh jobs** to request a fresh result set. Provider plans and coverage
determine which boards and listings are available.

## Production

Run `npm run build`, then set `NODE_ENV=production` and start the server with
`npm start`. The API listens on port `4000` by default; set `PORT` to change it.
