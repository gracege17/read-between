# Read Between

[![Tests](https://github.com/gracege17/read-between/actions/workflows/test.yml/badge.svg)](https://github.com/gracege17/read-between/actions/workflows/test.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**What evidence would change your mind about a news story?** Read Between is a local, open-source reader for English news. Paste a public article URL or search for an event to compare coverage, inspect financial relationships and test assumptions against the available records.

## Run locally

Install [Node.js](https://nodejs.org/) 22 or later, then run

```sh
git clone https://github.com/gracege17/read-between.git
cd read-between
npm start
```

Open the loopback URL printed in the terminal. No package installation or API key is needed for the basic reader. Live articles, searches and public records require internet access. Press Ctrl+C to stop the server.

You can also [download the source ZIP](https://github.com/gracege17/read-between/archive/refs/heads/main.zip), extract it and run `node serve.mjs` from the extracted folder. On macOS, the included `Open Read Between.command` starts the same server.

## Try a story

| Choose on the home page | What to look for |
| --- | --- |
| **Google · Counter-evidence** | Select a question about a donor and a complaint. Compare the date of the fundraiser with earlier privacy complaints. Click each record to see what it supports and what remains unknown. |
| **AP · UnitedHealthcare case** | Follow the wire credit and the executive appointment. These are separate background relationships. Neither establishes a payment to a journalist. |
| **GPT-5 launch** | Switch between three selected reports. Check how the publisher, evidence and framing change. |

On wide screens, select a section on the left, a record in the middle and its source on the right. Narrow screens show evidence inline. **Learn more** shows lookup results and limitations.

## What is automated?

- The reader extracts names, bylines, attributed statements, qualifications and selected passages from accessible text.
- Financial checks compare story subjects with article disclosures, selected public records and US federal awards. Choose a subject and publisher or author to check other indexes.
- **Counter-evidence** flags denials, qualifications and timing problems. The Google example also includes three manually researched questions with primary documents. The app does not autonomously reproduce that external investigation for every URL.
- Related headlines use keyword overlap. Syndicated copies may share the same original reporting.

A name match is a lead. A financial relationship alone cannot establish editorial intent. Paywalls, unsupported domains, missing dates and incomplete registries can limit results. Read the [methodology, data sources and limitations](METHODOLOGY.md).

## Privacy and external services

Run this on your own computer. Use public links only. The app sends requests to publishers, news feeds and public registries. Those services can log requests. The local app keeps no investigation history. The bundled server is intended for loopback use.

Optional server environment variables enable additional lookups.

| Variable | Purpose |
| --- | --- |
| `OPENCORPORATES_TOKEN` | Company registry search |
| `COURTLISTENER_TOKEN` | Court opinion search |
| `FEC_API_KEY` | Your own OpenFEC quota instead of the shared demo key |

Never put credentials in client files or commit them to Git.

## Contribute

Run `npm test` for the offline checks and `npm run build` to bundle the app. [Contributing](CONTRIBUTING.md) explains how to suggest corrections, add a record or test a rule.

## License

Original code is available under the [MIT License](LICENSE). The bundled [compromise](vendor/LICENSE-compromise) library retains its MIT notice. Media ownership data includes [US Media Map](https://github.com/jonasfroeller/us-media-map) material under CC BY 4.0. LittleSis data is subject to CC BY-SA 4.0. The MIT license does not cover third-party articles, feeds or records. Review [source terms and attribution](METHODOLOGY.md#data-notices) before redistribution. Bing News RSS is configured for personal, non-commercial use.
