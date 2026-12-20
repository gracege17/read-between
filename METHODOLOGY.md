# How Read Between checks a story

## Coverage

The worker reads public metadata and up to 2.2 MB from the explicit host list in worker/news.mjs. It does not use cookies or bypass access controls. Restricted, unknown and script-rendered sources may yield only a headline from a feed, or a domain with a keyword search. Review original pages for context. Related coverage uses keyword overlap, not event identity.

## Live investigation

The local Node server accepts a single public article URL. In addition to the basic reader, it can request an unlisted publisher over HTTPS and extract the same metadata and passages. On a failed read it sends only the URL and asks the model to establish the exact article identity. A search may fail or identify the wrong report. Check the original before relying on a result.

The prompts and output schema are in [server/research.mjs](server/research.mjs). The same instructions apply to all outlets. The first pass looks for primary records, new actors, financial disclosures and the gap between a headline and the record. The second receives the checked findings and open questions, then looks for evidence against a consequential inference. This is a second search with the same model provider. It can inherit the first pass’s mistakes. An additional URL may repeat the same reporting. No findings are accepted for a pass with no reported web activity.

The [source checker](server/evidence.mjs) requests public HTTPS pages with a size cap, checks each redirect and pins connections to public IPv4 addresses. It normalizes case, punctuation and spacing to compare short excerpts with accessible HTML text. Only matched passages are shown. For PDFs the checker only detects a PDF header. Pages that fail to load or have no matching text are marked separately. Citation links, dates, claims, relationship diagrams and interpretations come from the model and can be wrong even when some words match. Inspect the original record. The reader does not independently verify a payment or decide intent.

The [local endpoint](server/investigate.mjs) streams progress and results. It limits a run to six minutes and each pass to 32 completed web actions. It starts ephemeral [Codex sessions](https://developers.openai.com/codex/noninteractive/) in temporary directories with read-only sandboxing, user configuration ignored, and shell commands, apps, plugins and multi-agent features disabled. These options reduce exposure to instructions embedded in articles. They do not guarantee prompt injection resistance. The local app removes the temporary session files on normal completion. The CLI and remote providers may maintain their own caches or logs. Keep the service on loopback.

For offline tests run `npm test`. For a live check, investigate two unrelated links. Expand research activity, compare the two rounds, inspect the source labels and try stopping a run. Live results and search terms vary.

## How the relationship view works

Desktop layout uses navigation, relationship map and evidence columns. Select a relationship to see its source. On small screens the columns stack. Background diagrams separate the byline and story subjects when no tie is established. The company appointment in the AP example comes from a manually indexed 2021 announcement. Open /#ap-test to run this case. When AP refuses access, the server tries an indexed OPB copy or OPB news search and requires matching AP wire metadata before extracting the OPB paragraphs. Other AP articles may remain unavailable. Other publisher funding stays below, including later records and deals with parties that were not identified in the story.

The server uses English entity recognition (vendored compromise 14.21.0, MIT, see vendor/LICENSE-compromise), structured metadata and name rules. It scans the headline, summary and up to 160 accessible text entries, passing at most 12,500 characters to the language library. It looks for names outside financial disclosures to avoid counting a sponsor mentioned only in a footer. Article statements must name the subject and either the publisher or an individual byline in a supported financial construction. Negation and speculative phrasing are filtered heuristically. A quote is evidence of what the article says, not independent confirmation.

The browser matches names and explicit aliases against seven curated records in client/relations.js. It labels indirect project or group links separately. Automatic publisher checks also compare up to 12 recent US contracts and 12 grants with agency names in the article. Amounts are awards or commitments, not proof of disbursement. Federal records are not assigned to individual authors. The app cannot verify identity from a name alone. Unknown dates and aliases, syndicated stories, boilerplate, and missing public data can cause false positives or negatives. The absence of a match is not proof of independence. Do not infer motive from a financial tie.

## Database coverage

The default pair is a story organization (or first subject) and publisher. Change either name below the diagram to check a different pair, including bylined authors. The initial story-wide match uses curated disclosures, statements and USAspending. Learn more lists SEC EDGAR document co-mentions, ProPublica nonprofit candidates and tax returns, FEC Schedule A name matches for the current cycle, and LittleSis first-page connections. LittleSis links are labeled unverified and may involve a shared third party. Article dates can be republication dates and missing record dates are possible. Search misses, failed requests and credentials-required searches are separate states.

Set OPENCORPORATES_TOKEN and COURTLISTENER_TOKEN in the server environment to enable those APIs. Without them the reader provides manual searches. FEC_API_KEY is optional and defaults to the shared DEMO_KEY with limited availability. The optional browser scan downloads ICIJ's public bulk ZIP on demand, matches normalized names of four node types and returns up to 15 links. It does not resolve identity, examine addresses or infer wrongdoing. See https://offshoreleaks.icij.org/pages/database for attribution and terms. LittleSis data and adapted leads remain under CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ . Linked material remains subject to the respective source licenses.

## Privacy and reuse

Selected public names are sent to the above enabled indexes. URLs are sent to this server. Public article requests go to supported hosts. Headline terms or event keywords go to Bing News RSS. Organization or submitted recipient names go to USAspending. No credentials or private URLs should be submitted. The service stores no event history. External providers may log queries. The local reader uses Bing News RSS for personal, non-commercial display only. Feed results and linked content are not licensed under this project's MIT license. Replace or license the feeds before public or commercial distribution.

## Data notices

Code MIT. The control leads in ownership.js are adapted from jonasfroeller, US Media Map, https://github.com/jonasfroeller/us-media-map/tree/e4086b95f52648d9873d22a50cb9aa05db9b425e/data (outlets, ownership_edges, entities and sources). Selected 11 brands, joined identifiers, added domain mappings. Project-authored data elements under CC BY 4.0 where applicable https://creativecommons.org/licenses/by/4.0/ . See https://github.com/jonasfroeller/us-media-map/blob/main/DATA_LICENSE.md . Underlying Wikidata facts (CC0) were accessed by that project on 2026-04-24. Snapshot leads may differ from current or direct legal ownership. Other linked materials remain subject to their original terms.

## Article checks and reviewed counter-evidence

**How we investigated** follows the selected question. It explains why the sources matter, what challenges the inference and what evidence is missing. Only the sources used for that question appear in the list. Separate page references in the same document are preserved. The live investigation shows the search activity for its own run. Financial disclosures alone cannot establish motive.

The /#google-test and /#ap-test shortcuts leave live AI off to avoid automatic account usage. Open /#google-test to check the Yahoo Finance distribution of the Reuters Google settlement article. The app tries the live page first. If the exact indexed Yahoo article cannot be read, a labeled local summary is used. The first three questions in this case are editorial research, not findings produced by a live registry search. client/counter.js contains the checks, primary links, limitations and topic matcher. The complaints and funding questions concern a coalition in the wider event. The Financial ties tab separately checks the reporting organization and authors.

For other stories, worker/subjects.mjs collects up to four short passages matching English denial or qualification phrases. client/counter.js also inspects named parties and dates of indexed disclosures. These rules cannot determine whether a denial is true, verify intent, or discover arbitrary new external evidence. Empty results indicate insufficient material. Tests run with node scripts/test.mjs and node client/test.js.
