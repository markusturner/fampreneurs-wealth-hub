# Decide whether TruHeirs needs a Chrome extension

## Goal
Find a useful member need before committing to an extension. Do not create extension code or change the app during this validation step.

## 1. Ask a few members
The owner can send this question to five members:

“When you’re reading something online about your family’s finances or trusts, would you use a button to ask Markus to explain selected text without leaving that website? What’s one example where that would help?”

Do not send messages automatically. Collect concrete examples, not just general interest.

## 2. Choose based on their answers
- If members describe recurring examples, propose a small “Ask Markus” extension.
- If their main need is remembering useful information, consider saving selected text and its source link to the Knowledge Base instead.
- If there is no clear need, defer the extension and keep the focus on TruHeirs.

## 3. Define a first version only if justified
The initial concept would let a member select text, deliberately share it with Markus, and read an explanation. Saving information would be optional and require a separate choice.

Avoid automatically reading browsing history, collecting whole pages, accessing financial accounts, or changing membership access.

## Technical details for a later implementation plan
Before proposing implementation, inspect the existing Markus chat, Knowledge Base, sign-in, and access rules. Confirm how an extension can safely reuse them and which permissions are necessary.

Use Chrome Manifest V3. Public installation would require Chrome Web Store publishing. Define testing, account isolation, permission disclosures, and publishing steps in a separate implementation plan after the owner approves a useful scope.

## Completion
This validation step is complete when the owner has member examples and decides to proceed or defer. No extension development is approved by this plan.
