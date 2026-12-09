# Least-cost feed formulator

A least-cost poultry feed formulation web app (linear programming) with farmer sign-up.

- `index.html` – the app (pages: Mix, Nutrients, Prices, Insights, Saved, Account, Guide)
- `data.js` – ingredient nutrient values, feed targets and the LP model
- `account.js` – sign-up / log-in, profiles, saved prices and formulas (Supabase)

Accounts and data are stored in the Supabase project `feed-formulator` (Mumbai region), protected by row-level security so each user sees only their own data.

## Admin page
`#admin` lists every sign-up (name, phone with WhatsApp link, email, farm, city, role, birds, saved formulas, dates), with search, role filter and CSV download.
Only confirmed accounts whose email is in the `public.admins` table can open it; the database refuses everyone else.
To add another admin, run in the Supabase SQL editor: `insert into public.admins(email) values ('someone@example.com');`
