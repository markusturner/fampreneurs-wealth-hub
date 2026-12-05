# Add Banking to the Digital Family Office

## Keep your current design
- Keep the current light page, gold and blue controls, Family Office navigation, dashboard, Reports, and Documents.
- Add **Banking** as one destination inside the existing Family Office area. Its tabs will be **Accounts**, **Transactions**, and **Reconciliation**. Remember the last tab and Accounts section.
- Keep Markus members inside their own Family Office page with only Dashboard and Family Office at the top.
- Use the same table style across the six Accounts sections. On phones, stack row details so the page never needs sideways scrolling.
- Add Business, Personal, and Trust books, plus the specified All books views, and an eye control that hides every money amount in Banking.

## Accounts
Add the six sections from your prompt:
1. **Bank & cards:** grouped by books, account source, sync/history status, asset kind, owner, and balance. Add, edit, move, merge, and confirmed deletion. Moving between asset sections will not remove transactions.
2. **Retirement:** linked accounts and manual holdings, value history, value updates, and contribution room using sourced annual IRS limits. Automatically place clearly named retirement accounts here while excluding checking, savings, and cards.
3. **Investments:** brokerage and crypto holdings, values, history, and year-to-date changes when enough history exists.
4. **Property & heirs:** group by actual owner, track assets, heir shares, title documents, and review dates; flag missing owners/heirs/documents and overdue reviews. Include a reviewed Kickbooks import.
5. **Insurance:** policy details, beneficiaries, renewal dates, coverage, and yearly premiums; flag the specified umbrella-policy gap.
6. **Debts:** lender, rate, payment, payoff estimate, and balance updates. Highlight the highest rate. Linked loans stay synchronized, respect removal, and are not subtracted twice from net worth.

Owner choices will use the member's personal name and named trusts/companies. “Assign from my trusts” will propose ownership from uploaded documents for approval, never silently change legal ownership.

## Transactions
- Keep existing bank-feed and uploaded-statement transactions without creating duplicate records.
- Add description/amount search, account/category/review filters, month and From/To dates, and search across all books.
- Add aligned money-in/out controls and bulk category, books, sign, review, and balanced journal-entry actions.
- Learn rules from category choices with an **Only this one** option. Rules never replace manual choices.
- Handle incoming Zelle signs and person-specific rules, transfers between owned accounts, refunds against the original expense category, and moves from manual adjustments into real accounts.
- Add the Business, Personal, and Trust category lists from the prompt.

## Reconciliation and dashboard
- Show monthly opening balance, money in/out, closing book balance, bank/statement ending balance, difference, and status.
- Keep a missing bank balance **Not verified**, not falsely reconciled. Mark matching verified balances Reconciled and differences Needs attention.
- Open the matching account/month in Transactions when a Needs attention row is selected. Support explicitly grouped sub-accounts.
- Update dashboard totals from the same saved accounts and holdings: cash, investments, retirement/insurance, property, and debts. Avoid counting linked loans and linked investment holdings twice.
- Include the requested automatic-category and tax-advice note.

## Connections and uploads
- Use **SimpleFIN** for new bank connections, as you selected. Keep existing Teller links and their records intact unless you choose to disconnect them.
- Add a secure SimpleFIN one-time setup-token claim, account-to-books mapping or Skip, encrypted server-only access credentials, newest-first 45-day current-year imports, catch-up sync, year re-check, balance dates, pending-item exclusion, duplicate protection, missing-history alerts, and disconnect. Users pay SimpleFIN directly, about $15 a year.
- Add a separate read-only Stripe connection for each member's own Stripe account, not the app's payment-processing key. Validate restricted access before accepting the connection, and import charges, fees, refunds, and payouts with payouts/advances treated as transfers.
- Add CSV, OFX, QFX, and PDF statement imports with a review step, duplicate checks, and reported running/ending balances. Do not invent balances when a file does not contain them.
- Use the attached finance template as bookkeeping reference material only; do not replace the site's design or install its Python server workflow.

## Technical details
- Extend the connected external Supabase project, reusing existing account/transaction records and keeping any additional books, rules, holdings, statement balances, and journals user-scoped.
- Use migrations with explicit grants and row-level security. Private connection credentials will be encrypted on the server and never returned to the browser, stored in browser storage, or committed to source.
- Keep manual classifications and ownership assignments stable during sync. Paginate transaction reads beyond the default 1,000-row limit.
- Use version-aware, field-level three-way merging for simultaneous edits; present actual conflicting edits for resolution rather than silently overwriting another device's work.
- Sync on open with bounded, deduplicated requests and visible errors. Existing records will be migrated without destructive resets.
- Keep unverified integrations visibly unavailable rather than making buttons pretend they succeeded. The existing external project's new-function availability must be checked during deployment.

## Checks before completion
- Add and run focused tests for financial rules: Zelle signs, manual-rule protection, transfers/refunds, duplicate imports, 45-day windows, heir shares, debt payoff, linked-debt totals, and reconciliation differences.
- Check account creation/editing, asset moves without transaction loss, bulk review, imports, reconciliation links, amount hiding, and remembered views at desktop and phone sizes.
- Test real signed-in saves and read-back where an authenticated session is available, and explicitly identify any access or service setup that blocks verification.