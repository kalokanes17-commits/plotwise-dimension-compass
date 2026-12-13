# PlotWise AI roadmap

## Current task: full uploaded regulatory collection

- [ ] Extract all 6374 PDF pages, OCR low-text pages and record unresolved pages
- [ ] Persist page text, document boundaries and a ranked RU/KZ search index
- [ ] Connect retrieval to every Claude message and preserve source page links
- [ ] Verify real RU/KZ practical questions, follow-up, other documents and reload

## Current task: scale calculator

- [x] Add four programmatic scale modes with mm/cm/m, presets and custom denominators
- [x] Preserve area/volume calculator and add complete RU/KZ scale interface, copy and reset
- [x] Test required conversions, validation, desktop/mobile UI and both languages

Verification: 70 tests pass; required scale examples, existing room calculation, custom denominator, decimal comma, validation, copy/reset and RU desktop/KZ mobile checked in Preview without runtime errors or horizontal overflow.

## Current task: evidence-grounded Claude assistant

- [x] Verify workspace Claude Opus 5.5 and native citation support
- [x] Build checked PDF fragment corpus and scope-aware retrieval
- [x] Adapt server replies and existing cards without changing saved chats
- [x] Test known clause, missing source, clarification, obsolete edition, citation integrity and RU/KZ
- [x] Verify real Preview reply and report remaining limitations

Verification: 62 tests pass; real Claude Preview replies in RU (6.2.7: no fixed area) and KZ (6.2.11: window faces street/courtyard), exact native quotes, reload persistence and mobile overflow checked. Missing source, obsolete edition and RU/KZ clarification exercised in the UI without model inference. Corpus covers six checked fragments only; full-document ingestion and online edition validity are not claimed. Built-in provider: Anthropic via Lovable AI, model `anthropic/claude-opus-5-5`; no separate Anthropic key needed.

## Done

- [x] Design system, RU/KZ switcher, home, library, calculator, demo assistant
- [x] Fixed Start Designing navigation, back-to-home, blank-screen preview error

## Deferred upgrade (outside the current limited request)

- [ ] Lovable Cloud: regulatory documents + clauses tables, admin roles, document storage
- [ ] Research official KZ sources (adilet.zan.kz, egfntd.kz, gov.kz) for seed clauses
- [ ] AI Architect: real AI with calculation tools, regulation search, library search, structured answers, sources, safety notes
- [ ] Kazakhstan Standards page (6 categories, full record fields, statuses)
- [ ] Smart calculator: area, volume, perimeter, unit conversion m/cm/mm with steps
- [ ] Dimensions library: 10 categories, A/B/C grouping
- [ ] Sign-in + admin page to add/update documents and clauses, upload files, set status, verification date
- [ ] Navigation + RU/KZ on all new pages; test desktop + mobile
- [ ] Report: AI status, model id, system prompt, library usage, feature status (RU)

## Current stage: Gemini chat

- [x] Server-side Gemini connection using GEMINI_API_KEY
- [x] Conversation history, library context, RU/KZ and safe source statuses
- [x] Full server scenario passed on gemini-3.5-flash-lite; real Kazakh reply rendered in Preview

## Current limited task: verified clauses and live labels

- [x] Remove stale demo labels from live chat, retain honest error/provider states
- [x] Verify and add exactly clauses 6.2.4, 6.2.7, 6.2.11 with scope, edition and PDF reference
- [x] RU/KZ library search, status filter, trusted Gemini citations
- [x] At most two real chat requests (RU/KZ), tests and calculator 8 × 5 × 3.5

- [x] Focused follow-up: key present; minimal and JSON-schema probes return 200 for gemini-3.8-flash; exact Kazakh question tested twice in live preview, both returned Google 503; no automatic retries or paid account changes

## Current task: local chat history

- [x] Add versioned browser-only storage for separate chats and full structured messages
- [x] Add dedicated chat URLs, desktop/mobile history, search, continuation and confirmed deletion
- [x] Verify two-chat persistence, reload restoration, selected-thread continuation and deletion with mocked/test data

## Current task: full regulatory collection in chat

- [x] Extract all 6374 PDF pages (6312 with text layer, 8 via OCR, 54 blank or image-only) from a structure-repaired copy
- [x] Build document map (65 automatically bounded parts, 37 document codes), RU/KZ lexical index with clause numbers, 64 CDN page shards
- [x] Server retrieval before every Claude request; citations resolved to original PDF pages with status `extracted`
- [x] Live preview checks: RU ramp question, RU clause 6.2.7 question, KZ question
- [ ] Not done: 42 pages hold only drawings/scans without readable text; document editions are read from title pages, not checked against the official register

## Current task: 2D layout sketch in chat

- [x] Deterministic layout engine with catalog sizes, room growth, fixed user sizes and programmatic checks
- [x] Claude submits a specification through a tool; sketch, inputs and regulatory grounds shown under the reply
- [x] Zoom dialog, SVG download, sketches saved in chat history, follow-up changes as new versions
- [x] Live checks: RU bedroom request, follow-up change, reload, phone view

## Current task: official sources and reply layout

- [x] "Official sources" block on the library page and in the footer (RU/KZ)
- [x] Solution first, compact regulatory basis, full quotes collapsed; repeated caveats, duplicate sources, empty clause labels and unused library cards removed
- [x] "Open official source" button for СН РК 3.02-01-2023 and СП РК 3.02-102-2014 with converted page numbers; uploaded copy linked separately
- [x] Live RU and KZ checks in Preview, links and buttons verified
