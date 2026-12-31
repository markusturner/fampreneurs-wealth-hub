## Server caller checks
- Sending/admin edge functions use _shared/caller-auth.ts; DB triggers and cron send a one-time x-job-token from issue_job_token(). Why: the anon key is public and proves nothing.
- Program, billing and access columns on profiles change only via staff or server code (protect_profile_access_fields trigger). Why: members must not self-upgrade.

## Markus plans
- Markus plan limits come from one database function, markus_plan_tier, fed by subscribers.subscription_tier set in stripe-webhook; edge functions call _shared/markus-plan.ts and pages use useMarkusPlan. Why: a purchase must unlock only its own plan, and page checks alone can be bypassed.

## Community access rules
- Community write policies use the can_access_community_* functions, which reuse current_user_community_programs(); child rows check their parent post. Why: writing must never be wider than reading.
- Rule changes are tested on tests/community-access (in-memory Postgres with a snapshot of the live rules); refresh baseline.sql when live rules change. Why: the live database is shared by every draft.

## Boardroom tools
- AI Stock Finder and AI Trade Journal run on their own site with the same accounts and tables; this app keeps only links, redirects and the tool_access switches, and their tables stay. Why: one copy of the tools, and dropping the tables would break the other site.
