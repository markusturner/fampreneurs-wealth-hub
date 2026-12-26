# Compare Markus AI with other family office software

## Scope
Update only the comparison section on `/markusturnerai`. Keep the Chrome extension on hold.

## Comparison wording
- Replace “Generic AI” with “Other family office software”.
- Replace “Why not just use a generic AI?” with “How does Markus AI compare?”
- Replace “Answers general money questions” with “Built-in AI guidance” to make the first row relevant to software rather than general chat.
- Keep the remaining feature rows and the Plus, Pro, and Invite Only values unchanged.
- Use “Varies by provider” in the other-software column rather than carrying over the Generic AI checkmarks, missing-feature marks, or one-person limit.
- Use “Contact provider” for that column’s “How to join” row.
- Add this short note beneath the heading: “Other family office software varies by provider and plan. This is a category comparison, not a review of specific products.”

## Presentation
Keep the existing table style, checkmarks for Markus memberships, Pro highlighting, and phone comparison tabs. Let the longer other-software label wrap cleanly without shrinking the whole table or creating horizontal page scrolling.

## Preserve
Do not change pricing cards, prices, billing choices, Stripe checkout, the application link, membership access, the main headline, video, footer, or disclaimers. Do not add competitor names, competitor prices, or unsupported claims.

## Technical details
The current comparison rows are in `src/lib/markus-offer.ts`. The heading, column names, desktop caption, and phone tabs are in `src/components/markus/MarkusOffer.tsx`.

Update those presentation values only. The current cell renderer supports text, so “Varies by provider” does not need a new data model or service change.

## Checks
- Check desktop and phone views for the new heading, column label, and explanatory note.
- Confirm the old Generic AI wording is gone from this section, including its accessible caption.
- Confirm other-software cells do not imply verified missing features.
- Check all phone comparison tabs and keyboard navigation with the longer label.
- Confirm monthly and annual prices and the existing checkout/application actions remain unchanged.
- Read the build results after implementation and run the existing offer tests.
