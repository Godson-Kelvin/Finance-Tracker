# KelFinance Tracker

React + Vite app backed by Supabase (Auth and Postgres with row level security).

## Run it

1. Install Node.js 18 or newer.
2. In this folder run `npm install`, then `npm run dev`.
3. Open the address Vite prints (usually http://localhost:5173).

`.env` already holds the URL and publishable key of your Supabase project `kelfinance-tracker`.
The publishable key is safe in browser code because row level security limits every user to their own rows.

## Account setup in Supabase

Users create accounts with their real email address and choose a separate username.
To let users log in immediately without confirmation emails, open Authentication, Sign In / Providers, Email in the Supabase dashboard and turn off **Confirm email**.
Do not reuse or expose Supabase service-role keys in browser code.

## Using a different project

Run `supabase/schema.sql` in that project's SQL editor and put its URL and key in `.env`
(see `.env.example`).

## Deploy

`npm run build` creates a `dist` folder you can upload to Netlify, Vercel or Cloudflare Pages.
Set the two `VITE_` variables in the host's settings.
# Finance-Tracker
