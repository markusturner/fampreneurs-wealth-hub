# Email-code entry and unified app navigation

## Sign in
- Replace the main sign-in password field with a two-step email code flow.
- Send a one-time code only for an existing account, then verify the six-digit code.
- Keep existing sessions, onboarding checks, invitations, paid activation, and access restrictions unchanged.

## Welcome
- Keep the current logo, ambient background, welcome message, program badge, and account utilities.
- Remove Community, Content, Digital Family Office, Markus AI chat, checklist, and last-used choices.
- Show one minimal Enter button that opens the main software at `/dashboard`; existing guards still send restricted members to their allowed areas.
- Preserve the existing phone entry behavior and Markus-only member routing.

## Main layout
- Render the existing left sidebar on desktop for non-Markus app pages.
- Keep the current categories and add the working Community picker above Content.
- Rename Classroom to Content and point it to the original `/classroom` page.
- Keep the Markus-specific sidebar and mobile bottom navigation intact.

## Checks
- Add focused tests for email-code state and community destination rules.
- Check desktop and phone rendering, Enter navigation, community switching, and build logs.
- Real email delivery and signed-in account access will be identified separately if sandbox sign-in is unavailable.
