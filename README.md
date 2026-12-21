# KelFinance Tracker

React + Vite app backed by Supabase (Auth and Postgres with row level security).

## Run it

1. Install Node.js 18 or newer.
2. In this folder run `npm install`, then `npm run dev`.
3. Open the address Vite prints (usually http://localhost:5173).

`.env` already holds the URL and publishable key of your Supabase project `kelfinance-tracker`.
The publishable key is safe in browser code because row level security limits every user to their own rows.

## One setting to change in Supabase

Usernames are stored as `username@kelfinance.app`, so no real email exists to confirm.
In the Supabase dashboard open Authentication, Sign In / Providers, Email and turn **Confirm email** off.
Until you do, sign-up shows a message explaining this.

## Using a different project

Run `supabase/schema.sql` in that project's SQL editor and put its URL and key in `.env`
(see `.env.example`).

## Deploy

`npm run build` creates a `dist` folder you can upload to Netlify, Vercel or Cloudflare Pages.
Set the two `VITE_` variables in the host's settings.
# Finance-Tracker
