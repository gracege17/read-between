# Contributing to Read Between

Corrections to evidence are as welcome as code changes. Open an issue with a public source URL, the specific passage or page, and the claim it supports or challenges. Keep personal contact details, private documents, credentials and unverified accusations out of public issues.

## Where to make changes

| Change | Implementation |
| --- | --- |
| Publisher support or article extraction | [worker/news.mjs](worker/news.mjs) |
| Entity recognition or passages | [worker/subjects.mjs](worker/subjects.mjs) |
| Registry adapters and path matching | [worker/records.mjs](worker/records.mjs) |
| Public disclosures and party matching | [client/relations.js](client/relations.js) |
| Evidence cards and alternative explanations | [client/counter.js](client/counter.js) |
| Graph, source details and lookup status | [client/network.js](client/network.js) |

## Before opening a pull request

1. Describe the problem and how someone else can reproduce it. Prefer short synthetic fixtures over copies of published articles.
2. For a new relationship, identify both parties, the date, the source and any missing information. Distinguish a grant from a payment, a complaint from a ruling and a shared name from a verified identity.
3. Include a plausible alternative explanation. Apply the same test to other publishers and to examples where the rule should find no match.
4. Add regression coverage in `scripts/test.mjs` or `client/test.js`. Run `npm test` from the repository root with Node.js 22 or later. Keep tests offline.
5. For interface changes, run `npm start` and check the examples on both wide and narrow screens. Keep generated files in `dist/` out of the commit.
