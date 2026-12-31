# Roadmap

## Custom communities
- [x] Add The Deal Boardroom and move Business Acquisition into it while preserving current member access
- [x] Build classroom sections and desktop/mobile community navigation from community groups
- [x] Support custom community posts, events, members, mentions, notifications, and settings
- [x] Community members screen in Admin Settings; tests and desktop/320px checks pass
- [ ] Owner to approve and run, in order: community-access-precheck.sql, community-access-hardening.sql, heirs-and-shares-community.sql (all in .lovable/reviews), then publish
- [ ] Verify signed-in screens; user-managed authentication prevents a sandbox test session

## Markus Turner AI three-tier offer
- [x] General AI column: checkmark only for answering questions
- [x] Part 2: record Plus or Pro on purchase and lock Pro features for Plus in pages, server and database
- [ ] Part 2: 60 voice minutes per month cap for Pro (needs call-length tracking); Constitution and Handoff Apply link for new plans
- [x] Use only symbols/numbers for General AI and shorten the four Books comparison labels; desktop/phone one-line checks and five offer tests passed
- [x] Expand Books benefits into bookkeeping, reconciliation guidance, financial reporting and tax strategy; desktop/phone checks and five offer tests passed
- [x] Switch the comparison to General AI with fair, concrete differences; questions row includes General AI, desktop/phone checks passed

- [x] Replace vague comparison cells with concrete unnamed software-only tasks; desktop/phone tabs and pricing checks and five offer tests passed
- [x] Update the comparison to Other family office software with cautious wording; desktop/phone tabs and pricing checks and five offer tests passed
- [x] Part 1: Replace sales-page cards, add billing toggle/comparison, and update features/FAQ/checkout presentation
- [x] Rename the application tier to Invite Only, add matching checklist/comparison checkmarks, and send Plus/Pro directly to Stripe; 27 tests and desktop/phone checks pass, one unpaid live session expired
- [x] Part 1: Create four live prices and connect checkout; Stripe verified $297/$2,970 Plus and $497/$4,970 Pro in unpaid sessions, all four expired without payment
- [x] Confirm saved store key works: Stripe prices read successfully and return live-mode records; no test-mode key is configured
- [x] Owner approved creating new live plans without a test-mode run; existing subscriptions and live credentials stay untouched
- [x] Owner confirmed no sales tax, VAT or GST through Stripe Tax; keep existing checkout tax behavior
- [x] Replace rollout pause with strict new-plan validation; deployed checkout rejects legacy plan requests with 400
- [x] Verify all four desktop and phone checkout selections with simulated Stripe handoff; 25 pricing/member/checkout tests pass, preview build OK
- [ ] Verify a completed paid purchase, automatic account activation and actual welcome-email delivery; requires a real purchase, no card was charged in verification
- [ ] Part 2: Await explicit approval before changing app access; first present current access and intended files/tables

## Classroom and expanded tutorials
- [x] Remove SOP Library and the redundant Classroom tab; match Markus and succession New course cards to Trust Creation
- [x] Verify slower Knowledge Base/Banking playback and hide/reopen controls on desktop and phone with sample courses
- [x] Record all twelve Markus narrations at a relaxed pace with pauses
- [x] Prepare shared players on all twelve pages while completed media renders
- [x] Verify all twelve shared dropdowns on desktop/phone with fixture media; 244 regression tests pass
- [x] Approve twelve tutorial topics and connected ElevenLabs account usage
- [x] Record and animate all twelve page tutorials with relaxed Markus narration
- [x] Mount the twelve finished videos on their pages and check playback, captions, Hide/Show, and desktop/phone layout after rendering; 244 app tests pass

## Banking mini tutorial
- [x] Confirm Banking controls and prepare the narrated outline
- [x] Approve the outline before narration and animation
- [x] Finish animation with the generated connected ElevenLabs Markus narration
- [x] Add the Banking player and verify desktop/phone playback and app compilation

## Knowledge Base mini tutorial
- [x] Generate narration with the connected ElevenLabs Markus voice
- [x] Render the short animated tutorial and add a compact player above Knowledge Base
- [x] Check native controls, written tutorial, load-error retry and phone layout with the real player
- [x] Check finished Knowledge Base video playback above the real form on desktop and phone; app compilation is clean

## Classroom heading and Markus community menu
- [x] Give the Markus AI course heading dark text and a matching section label
- [x] Show Markus AI above Trust Vault for staff and entitled members, preserving member restrictions
- [x] Run six navigation tests and confirm the preview build is clean
- [ ] Verify the signed-in classroom visually; user-managed authentication prevents a preview test session

## Dashboard navigation and Family Office cleanup
- [x] Open private Markus chat and its tools within the dashboard, apart from community feeds
- [x] Reorder sidebar, member community/course category, and Getting Started
- [x] Keep Live/Demo on Estate only; remove repeated titles and fix Banking layout
- [x] Merge Handoff into Governance after Family tree and clarify the handoff form
- [x] Run 46 focused tests and sample desktop/phone navigation checks; preview build OK
- [ ] Verify real signed-in chat and handoff saves; user-managed authentication prevents a test session

## Remove the Markus AI chat page
- [x] Delete the /markus-ai chat page, its route, and its menu items on desktop and phone
- [x] Send former /markus-ai visitors to the dashboard and point skills and voice-call saves at the community chat
- [x] Keep the chat reachable in the community's Markus AI category for Markus-only members
- [ ] Verify with a real Markus-only account; user-managed authentication prevents a signed-in test session

## Email-code sign-in and software entry
- [ ] Replace the hosted Magic Link email with the saved 6-digit-code template; custom Supabase OAuth failed with "Unrecognized client_id", so use a supported management route
- [ ] Fix the failed Supabase account-settings connection or bypass it without changing the app's own Supabase connection
- [ ] Guide the owner through each Supabase personal-access-token form field for the secure connection card
- [x] Replace the main password form with an email and six-digit code sign-in
- [x] Simplify Welcome to one Enter button while preserving setup and access rules
- [x] Show the desktop left navigation with Community above Content and existing categories
- [x] Tell invited members to enter their email and wait for an email code
- [x] Run 41 focused tests and sample desktop email-code, Enter, and community-switching checks with no page errors; preview build OK
- [ ] Verify real email-code delivery and invited-member login with an actual inbox; sample browser auth used mocked responses

## Banking sign-in rejection
- [x] Send an explicit member token for banking calls and refresh/retry once on a rejected token
- [x] Wait for sign-in recovery before requesting private connection status; preserve server authentication
- [x] Verify 29 tests, sample browser 401 recovery/status read-back and revoked-session blocking; desktop/phone Family Office checks pass and preview build OK
- [x] Review all banking entry points: SimpleFIN/Stripe connect, status, mapping, sync, disconnect, PDF/ownership extraction, Teller enrollment, existing Teller/Plaid refresh/update and statement processing; share explicit-token recovery without changing server guards
- [x] Review banking server authentication, Teller webhook signature checks and user-scoped import/delete functions; permissions, settings and stored transactions unchanged
- [ ] Verify the owner's live banking connection; user-managed authentication prevents a signed-in test session

## Unexpected onboarding redirects
- [x] Stop failed profile, owner and completion reads from triggering onboarding or later setup redirects
- [x] Read the latest onboarding response and keep Markus members in their own setup flow
- [x] Verify 24 regression tests and 12 sample browser cases on Welcome/Family Office; failed reads stay put, owners bypass setup, and new members still enter onboarding; preview build OK
- [ ] Verify the owner's live session; user-managed authentication prevents signed-in testing

## Family Estate reference and access connection
- [x] Match the reference summary cards and per-person wealth bars while preserving white sections
- [x] Connect Estate and Access & advisors to one family list and fix direct navigation between them
- [x] Verify desktop/phone layouts, privacy-safe totals, demo isolation, sample settings saves and navigation; 38 tests pass
- [ ] Verify live family changes with a real account; user-managed authentication prevents a signed-in test session
- [ ] Enable cross-member financial sharing and its consent toggle; requires a separate secure server permissions flow, not simulated browser sharing

## Minimal message headings
- [x] Enforce one heading per message across all categories, including shortcuts/paste, and highlight heading mode in gold
- [x] Fix shared editor clearing after successful posts/replies; sample desktop/phone resets and 10 community tests pass; preview build OK
- [x] Add a compact heading icon to the shared message editor and render headings in posts and replies
- [x] Verify sample desktop/phone heading formatting, saved text round-trip, heading removal, and 9 community tests; preview build OK
- [ ] Verify real-account saving: external unmanaged authentication prevents signed-in checks

## Inline Discord replies
- [x] Display existing and new replies chronologically in the main chat with original-message references
- [x] Use the main composer for replies without opening a thread window
- [x] Verify sample desktop and phone reply presentation and submission; no runtime errors and preview build OK
- [ ] Verify real-account reply saving: external unmanaged authentication prevents signed-in checks

## Discord replies and Recordings layout
- [x] Show original-message connector, avatar, author and excerpt above thread replies while keeping existing comment handling
- [x] Give only the Recordings category a white, left-aligned, bubble-free feed with inline names and times
- [x] Verify sample desktop and phone rendering, clickable original-message references, unchanged other-category bubbles, and 4 passing community tests; preview build OK
- [ ] Verify real-account threads: external unmanaged authentication prevents signed-in checks

## Legal compliance
- [x] Privacy Policy, Terms, Guidelines, Disclaimer, DMCA pages; signup + one-time consent window with 18+ check
- [x] Privacy settings: message switches, data download, account deletion (with admin-completed fallback)
- [x] Report/block in community, admin Compliance tab (reports, DMCA, breach log, deletion requests)
- [x] Education-only notices on trust/wealth/AI screens; removed specific investment picks and return targets
- [x] Push and community emails respect opt-outs; 5 age/consent tests pass
- [ ] Server tool updates (delete-user, send-push-notification, notify-community-post-email) not live: external deploys keep running old code
- [ ] Verify signed-in flows: external unmanaged authentication prevents real-account checks
- [x] Cookie banner (GPC honored), AI chat disclosure, auto-renew terms and direct cancel button
- [ ] Turn on Stripe renewal reminder emails (owner setting in Stripe)
- [ ] Attorney review items listed in /mnt/documents/TruHeirs-Legal-Compliance-Checklist_v2.md

## Duplicate invited client
- [x] Stop cleared Invited User placeholders from appearing in Non-Active; preserve the signed-up account's stage
- [x] Live corrected invite query returns no D'Juan placeholder; all 6 queue tests pass and build OK
- [ ] Verify signed-in queue display: external unmanaged authentication prevents real-account browser checks

## Client Queue stages and page width
- [x] Add Follow-up and Deal Lost to queue columns, status choices and history, preserving manual placements
- [x] Extend the queue across the available page width and give columns more vertical room
- [x] Run 3 passing stage tests and sample browser saves/reloads for both stages; queue fills available width with no page overflow and build OK
- [ ] Verify real-account stage saving: external unmanaged authentication prevents signed-in checks

## Workbook account records
- [x] Show completed Family Protection Workbooks in their own section under Account Record All Forms, including existing submissions, dates, and answers; surface loading errors instead of empty records
- [x] Check D'Juan's live records: no trust submissions exist for his account, so no completed workbook is saved
- [x] Run focused form-record and workbook tests: 12 passed; preview build OK; live data confirms existing completed workbooks are stored in the queried table
- [ ] Verify Account Record through a real signed-in browser: external unmanaged authentication prevents authenticated checks

## Profile security section
- [x] Match the section width to other settings
- [x] Replace simulated phone/app setup in the profile panel with Supabase MFA verification, local QR display, saved factor status, and working skip/back controls
- [x] Run 2 validation tests and sample-service checks for equal widths, method tabs, email send/back, SMS verification and authenticator completion
- [ ] Verify live SMS/email/app setup and hosted MFA availability: external unmanaged authentication prevents real-account checks; email identity verification is not login MFA and login enforcement is unchanged

## Software update alerts and member mentions
- [ ] Activate mobile/desktop published-update alerts: receiver and duplicate-safe fan-out are ready, but external endpoint returns 404; Events & Hooks destination and signing secret must be connected once live
- [x] Show community members and everyone when typing @ in messages and replies
- [x] Deliver tagged alerts using community-scoped, server-validated recipients
- [x] Run 8 focused tests, rolled-back database audience/deduplication tests, and sample picker interactions on desktop and phone
- [ ] Verify real-device alert delivery: external unmanaged sign-in prevents authenticated end-to-end checks

## Category posting and everyone mentions
- [x] Make the composer follow the selected category and keep All as the combined feed
- [x] Notify only the current community for @everyone in messages and replies; scope existing post emails to saved-post membership
- [x] Test category routing with 8 passing tests and community-scoped recipients with rolled-back database tests across all four communities and replies
- [ ] Verify real signed-in posting and delivered alerts; external unmanaged authentication prevents this check

## Markus AI readable thoughts
- [x] Separate assistant thoughts and space paragraphs across Welcome, Coach Markus and AI Chat, including saved replies
- [x] Verify formatting with 7 passing tests and sample desktop/phone rendering, including 24px paragraph spacing, without changing saved conversations

## Copied Trust Vault recording controls
- [x] Allow admins and owners to pin and edit copied recordings while protecting source links
- [x] Verify admin/owner pin, unpin and edit, member restrictions, source-link protection and continued mirroring with rolled-back database tests
- [ ] Verify through a real signed-in browser; external unmanaged authentication prevents this check

## Shared community Coach Markus
- [x] Restore blue Coach Markus category and add shared Welcome chats, folders, and new-chat controls
- [x] Verify shared history, follow-up conversation IDs, folders, and new chats using sample services on desktop, tablet, and phone; 3 unit tests pass
- [ ] Verify live AI replies and saving with a real account; external unmanaged authentication prevents signed-in checks

## Persistent login
- [x] Keep login through republish by saving a backup outside web storage; sample check stayed signed in after storage wipe on all sizes
- [x] Remove login-time global sign-outs and prevent redirects while session recovery runs
- [x] Test recovery, reload persistence, and explicit local sign-out: 12 unit tests pass; synthetic browser sessions pass on desktop, phone, and tablet
- [ ] Verify real-device persistence and hosted session limits: external unmanaged authentication prevents real-account testing; hosted session-settings read is unavailable

## Community message redesign
- [x] Instant mobile message loading from last-seen copy, newest 40 first with Show earlier; checked on phone
- [x] Select from the message menu (3 dots or hold), then Select all and multi-select delete; checked on desktop, tablet, and phone
- [x] Replace the plus dialog with compact posting options and move Events/Leaderboard to the right rail; sample posting and layout checks passed on desktop, tablet, and phone
- [x] Add desktop Reply menus and mobile hold-to-open actions with original-message context; checked using sample accounts on desktop, tablet, and phone
- [x] Put newest messages at the bottom with automatic scrolling, separate reply threads, and distinct All/Discussion colors; sample-account checks passed on desktop, tablet, and phone
- [x] Remove events, leaderboard, and recordings from the right sidebar; live database confirms Trust Vault has 29 posts by Markus only, while other authors' posts are in Accelerator and InnerCircle
- [x] Preserve full posting tools, match message and top bar colors, and clean up the right sidebar; checked with sample accounts on desktop, tablet, and phone
- [x] Match desktop and phone community references while preserving post tools and comments
- [x] Skip mobile Welcome and open an eligible community, keeping VIP/software-only restrictions
- [x] Verify entry rules and desktop/tablet/phone layouts with sample accounts
- [ ] Verify posting with a real account; external unmanaged sign-in prevents authenticated checks

## Welcome Markus AI projects and history
- [x] Replace the overlapping history window with a compact inline list; desktop, tablet, and phone checks confirm it never covers the question box
- [x] Add compact projects, saved chats, and back navigation to welcome chat
- [x] Check project creation, saved chat reopening, follow-ups, search, reload, and layout at desktop, tablet, and phone sizes using mocked services
- [ ] Verify real-account chat saving and replies; external unmanaged sign-in prevents authenticated testing

## VIP Weekend Mastermind navigation
- [x] Move workbook entry into Community choices for admins and owners, and show only Mastermind and DFO for VIP clients
- [x] Check navigation rules and page compilation; mocked-account navigation passes, real signed-in checks unavailable on external backend

## Markus AI daily knowledge updates
- [x] Add source storage, bounded importer, admin knowledge tab, and chat retrieval while preserving existing AI knowledge
- [x] Connect Apify and Inngest, save owner social profiles, and configure safe Fathom title matching
- [ ] Activate new update functions and scheduler: deployed source is uploaded but new function URLs return 404; external deployment availability blocks live verification
- [ ] Verify real imports and signed-in chat retrieval after function availability is restored; signed-in testing is unavailable for this external backend
- [ ] Complete Instagram/TikTok spoken-video transcription after validating importer output and actual runs; current adapters import captions only
- [x] Explain and collect the teaching-call names and Fathom recorder email
- [x] Apply exact teaching-title allowlist for the owner Fathom account
- [ ] Get one teaching recording link if Fathom uses client-name prefixes; initial recent page contains no exact teaching-title matches

## Teller bank connections (in progress)
- [x] Research Teller API details
- [x] Request TELLER_CERTIFICATE + TELLER_PRIVATE_KEY via add_secret; set TELLER_ENV=development
- [x] Edge functions: teller-connect-token, teller-enroll, teller-sync, teller-webhook
- [x] Frontend: Teller Connect button replaces Plaid in account-integration.tsx
- [x] Frontend: Sync/Refresh flows include Teller accounts (account-integration.tsx, transaction-monitoring.tsx)
- [x] Verify build clean and functions deployed

## Open items (blocked / awaiting user)
- Stripe webhook confirmation for TruHeirs subscription payments (user to run a small test payment)
- Resend sending domain verification (Yahoo may block client emails)

## Oct 22 batch
- [x] Set and test Trust Vault Q&A-only selection; remove 58 wrongly imported Accelerator recordings
- [x] Copy 17 existing PEA community recording posts into Trust Vault with original dates and add immediate future-post mirroring
- [x] Rename programs (Legacy InnerCircle, Trust Vault merge, FBU removed), Markus AI support wording, VIP clients out of PEA lists, Wins show full, post viewers, All chats compacts welcome
- [x] Disable direct Trust Vault Fathom polling in favor of community-post mirroring

## Markus AI skills, memories, courses and getting started
- [x] Trust answers offer only The Private Estate Accelerator ($12,000) and The VIP Weekend Mastermind ($45,000); deployed
- [x] Inherited plus member-created skills, ChatGPT-style memories, owner course editing
- [x] Getting Started checklist pinned to the bottom of the Markus menu; 42 Markus tests pass, build OK
- [ ] Verify signed-in member view: external unmanaged authentication prevents real-account checks

## Family Office banking prompt
- [x] Add Banking with Accounts, Transactions and Reconciliation while preserving the existing Family Office design and records
- [x] Add books, six asset sections, owner choices, value updates/history, property/heirs, insurance and debt tracking
- [x] Add transaction review, person-specific Zelle rules, file-import review, bulk actions and monthly balance checks
- [x] Add encrypted SimpleFIN and restricted Stripe connection flows, preserve existing Teller links; deployed ai-chat rejects invalid sessions with 401
- [x] Update dashboard totals and version-aware saves; 15 financial tests and 4 server tests pass; sample desktop/phone account saves, search, reconciliation links, and no-overflow checks pass
- [ ] Verify live SimpleFIN/Stripe imports, PDF AI extraction, ownership proposals and real-account saving: external unmanaged authentication prevents signed-in testing; each member must connect their own service in Banking
- [ ] Finish combined-account reconciliation and detailed holding positions: group labels and aggregate values exist, but combined monthly calculations and individual positions are not yet implemented
- [ ] Verify existing investment-portfolio links against new holdings totals: no real-account access to establish linked versus separate portfolio records

## Family Office decision-page prompts
- [x] Add current-balance Dashboard, Reports, tax education/checklists, Actions, private Family estate and document/access sections inside the current design
- [x] Add shared book filters, hidden amounts, saved views and exact report drill-down totals
- [x] Expand company/legal document slots, typed EINs and parent/holding settings while preserving existing local uploads
- [x] Verify 26 financial-rule tests and sample desktop/phone dashboard, report drill-down, hidden amounts, checklist saves and Carter demo; no page overflow or runtime errors
- [ ] Secure family totals sharing, page grants, advisor delivery/access logs and PDF cross-page autofill require a separate authenticated server flow; do not simulate permissions or delivery
- [ ] Verify real-account saving: external unmanaged authentication prevents signed-in checks

- [ ] Historical dashboard/Balance Sheet charts, dated comparisons and investment YTD chips need dated account/portfolio snapshots; current balances are not reconstructed from transactions.
- [ ] Profit-level tax ladder and trust retained-versus-distributed tax estimates need tax eligibility inputs and validated tax assumptions; no savings or eligibility are fabricated.
- [ ] Calendar filings/policy-renewal actions, detailed monthly reconciliation counts and shared family widget customization remain incomplete pending source-data integration.
- [ ] PDF cross-page autofill, online document storage/search, advisor invites/status/access logs and family totals sharing remain incomplete pending authenticated server implementation.

## Family Office white sections and tab order
- [x] Add white sections to Reports, Taxes, Family estate and Access & advisors; keep existing document panels
- [x] Move Family estate before Dashboard in the main tabs and Actions before Banking inside Family Office
- [x] Verify sample desktop/phone white sections, Family estate before Dashboard, Actions before Banking, and no overflow/runtime errors; 26 financial tests pass

## Family Office top spacing and controls
- [x] Move Books and Live/Demo into a spaced, wrapping row below navigation instead of overlapping at the top
- [x] Reduce top spacing and move the educational disclaimer to the bottom, preserving white sections
- [x] Verify sample desktop and phone layouts, book filtering, hidden amounts and no runtime errors; 26 financial tests pass. Real-account checks unavailable on external authentication.

## Family Office charts, shared demo and next prompts
- [x] Match smooth cash-flow lines, net-worth area chart and connected family structure to the photos, retaining white sections; Live history stays empty without dated snapshots
- [x] Share one isolated demo dataset across Dashboard, estate, every Banking section, Reports, Taxes, Actions, Giving, Rules, documents, advisors, constitution, calendar, tree and handoffs; demo writes are blocked
- [x] Add Giving & budget, gifts/receipt attachments, six-month cash forecast and Rules & activity using the existing private record store
- [x] Reuse existing constitution editing, add private family calendar with repeating filings/exports and document-based suggestions, GEDCOM family tree, handoff editing/checklists and company steps; retain succession access restrictions
- [x] Add crest/manual generator links with fixed prompts; reference manual supplies structure, not its family facts, secrets or trademarks
- [x] Rename Pour Over Will and add Healthcare Directive and Healthcare Directive HIPAA Release upload slots; retain existing local Will files
- [x] Confirm uploads currently stay on the device and do not fill the constitution; explain this in chat and on the document page
- [x] Verify 34 financial/planning/tree tests; desktop/phone demo checks cover every section with no overflow or runtime errors; preview build OK
- [ ] Verify live saves, receipt upload, generator replies and handoff editing with a real account: user-managed authentication prevents signed-in testing
- [ ] Secure document extraction into blank constitution/beneficiary fields, advisor permissions and complete server activity events remain unfinished; current uploads lack a server document pipeline and shared-family permission flow

## Shared Markus AI experience
- [x] Use the higher-program Coach Markus chat, saved history and projects for Markus-only members
- [x] Keep Voice Call, Knowledge Base, Memories, Skills, Getting Started and the Markus-only Family Office navigation
- [x] Confirm Markus-only accounts cannot open TTV, PEA, VIP or other higher-program areas
- [ ] Verify the merged chat and purchase access with real member accounts; user-managed authentication prevents signed-in testing

## Focused sidebar and page cleanup
- [x] Keep Markus tools on one chat toolbar and make All chats an inline left panel
- [x] Separate Actions from Banking and embed Getting Started in Actions
- [x] Show Markus courses inside Classroom and eligible community above Trust Vault
- [x] Verify desktop and phone interactions and save changes

## Books navigation and software glass refresh
- [x] Rename Banking to Books with nested banking, reports, taxes and rules navigation
- [x] Move Trust administration below Dashboard and Giving & budget below Governance
- [x] Make Constitution easier to scan and seven dashboard metrics balanced within two desktop rows
- [x] Apply subtle glass styling throughout signed-in software and verify navigation and layouts

- Real-account screen checks unavailable because this project uses user-managed sign-in; sample desktop and phone navigation checks passed with no overflow or runtime errors.

## Finish update alerts, Welcome entry and Actions
- [x] Put Getting Started first in Actions and use the same checklist design for all actions
- [x] Welcome shows Enter first, then slides to email-code sign-in and opens the dashboard
- [x] Add published-update banners, member email summaries and staff-only update exclusions
- [x] Fix Family Office saves for every current record type
- [x] Test 34 focused rules and sample Welcome-to-dashboard, Actions and update-banner flows on desktop and phone; no page errors or overflow
- [ ] Connect Events & Hooks and its signing secret: workspace plan must be Business or Enterprise, and the deployed receiver URL currently returns 404
- [ ] Verify real email-code delivery and published-update emails; no live event destination is available on the current plan

## Course consistency, glass refresh and full walkthrough
- [x] Match TruHeirs course cards and staff controls to the other Classroom courses
- [x] Strengthen shared signed-in glass styling, retaining white financial sections and flat community messages
- [x] Check desktop/phone shared course cards and glass surfaces with sample data; 244 tests pass and build OK. Real signed-in checks unavailable on user-managed authentication.
- [x] Approve the full software walkthrough outline and connected ElevenLabs usage
- [x] Approve the generated 38-second expressive Markus narration sample before rendering
- [x] Record the full 8 minute 53 second narration in the approved expressive Markus voice
- [x] Finish the 8:53 walkthrough animation and attach it to the existing TruHeirs Breakdown lesson; real CDN playback, 116 captions, seeking and desktop/phone layout pass, with 244 app tests passing
- [x] Replace stalled walkthrough transcription with its completed timed captions; live transcript response is 200 and desktop/phone player checks make no transcription calls
- [ ] Verify the full lesson inside a real signed-in course session; user-managed authentication prevents a sandbox test session

## Fresh member sign-in code rejection
- [x] Check Lamartine's account status and recent member verification logs
- [x] Allow members to enter an already received code without requesting a replacement
- [x] Check expired/invalid-code recovery on desktop and phone for both sign-in screens; five sign-in tests pass
- [ ] Confirm Lamartine can sign in with a fresh code; needs member retry and live email/auth settings inspection unavailable here


## AI Stock Finder and AI Trade Journal
- [x] Port reference engines, starting universe and unit tests without changing math
- [x] Add account-saved tool screens, key management, plain-text AI and protected navigation
- [x] Add Boardroom tools access switches in Admin Settings
- [x] Prepare additive-only SQL and check permissions and transactional restore on a throwaway local database
- [x] Finish desktop/390px interaction checks, including imports, downloads, failed-save recovery, read-only access and 2300 events
- [x] Finish final typecheck and production build; 297 app tests and two simulated server-function suites pass
- [ ] Apply prepared SQL from the main project, not this draft
- [ ] Deploy only the two new edge functions after approval from the main project and verify real services

## Heirs & Shares Boardroom community
- [x] Place it directly before The Legacy InnerCircle in navigation, Classroom and course pickers
- [ ] Create the community from `.lovable/reviews/heirs-and-shares-community.sql`; waits on owner approval in the main project
