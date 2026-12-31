# Boardroom tools
- Keep the reference engines independent of React, storage, access and providers. Why: the investing math must remain identical to the tested extension.
- Boardroom data is account-scoped; the Finnhub key is server-only and provider errors remain distinct from sign-in errors. Why: private keys and trades must not leak or cause accidental sign-outs.
- Journal restore uses one invoker RPC and never deletes first from the browser. Why: any failure must keep the existing journal intact.
