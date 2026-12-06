# PlotWise AI roadmap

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
