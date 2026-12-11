# Banking
- Keep Banking inside the existing Family Office shell and use the shared semantic colors and controls; preserve the established page design.
- Use SimpleFIN for new bank links while retaining existing Teller and Plaid sync paths; existing members must not lose their records during provider changes.
- Store connection credentials only as encrypted server-side dfo_connections rows; return only account projections and connection status to browsers.
- Use existing connected_accounts and transaction tables plus user-scoped dfo_records; optimistic versions protect manual edits from silent cross-device overwrites.
- Serve Banking through ai-chat mode banking with an isolated lazy-loaded server handler; new function URLs on this external project are unreliable.
- BankingTutorial uses CDN media with native click-to-play controls, captions and a transcript; keep it in the Banking view without changing financial operations. Why: education must not alter private records or connections.
