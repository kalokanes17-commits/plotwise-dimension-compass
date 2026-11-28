# PlotWise AI roadmap

## Done
- [x] Design system, RU/KZ switcher, home, library, calculator, demo assistant
- [x] Fixed Start Designing navigation, back-to-home, blank-screen preview error

## Upgrade (Kazakhstan focus)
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
- [ ] Successful full chat reply: blocked by Google's HTTP 503 on full requests; minimal and structured probes return 200

- [x] Focused follow-up: key present; minimal and JSON-schema probes return 200 for gemini-3.8-flash; exact Kazakh question tested twice in live preview, both returned Google 503; no automatic retries or paid account changes
