# Least-cost feed formulator

A least-cost poultry feed formulation web app (linear programming) with farmer sign-up.

- `index.html` – the app (pages: Mix, Nutrients, Prices, Insights, Saved, Account, Guide)
- `data.js` – ingredient nutrient values, feed targets and the LP model
- `account.js` – sign-up / log-in, profiles, saved prices and formulas (Supabase)

Accounts and data are stored in the Supabase project `feed-formulator` (Mumbai region), protected by row-level security so each user sees only their own data.
