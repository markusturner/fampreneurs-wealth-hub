## Server caller checks
- Sending/admin edge functions use _shared/caller-auth.ts; DB triggers and cron send a one-time x-job-token from issue_job_token(). Why: the anon key is public and proves nothing.
- Program, billing and access columns on profiles change only via staff or server code (protect_profile_access_fields trigger). Why: members must not self-upgrade.

## Markus plans
- Markus plan limits come from one database function, markus_plan_tier, fed by subscribers.subscription_tier set in stripe-webhook; edge functions call _shared/markus-plan.ts and pages use useMarkusPlan. Why: a purchase must unlock only its own plan, and page checks alone can be bypassed.
