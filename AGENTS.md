<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All UI text lives in `src/lib/i18n/dictionary.ts` (RU + KZ, same shape); components read it via `useLanguage()` — keeps both languages complete and switchable.
- The assistant backend is chosen in `src/lib/assistant/index.ts` behind the `AssistantProvider` interface returning structured `AssistantReply`; a live model must be a new provider calling a server function, never browser-side keys — UI stays unchanged when AI is connected.
- The demo provider answers only from `src/data/dimensions.ts` and deterministic math and must stay labeled demo — no fabricated AI answers.
- Reference entries carry a `status`; only values confirmed by a document and clause may use `verified` — prevents presenting unverified values as legal requirements.
- Calculator math and input validation live in `src/lib/calc.ts` with tests in `src/lib/calc.test.ts`.
- Own-key Gemini runs through a public, validated server function with server-selected library context and streamed Google output consumed into the existing reply contract; this keeps secrets and reference authority off the browser.
- The chat shows no connection banner or model badge; the server logs requested and answering model ids, and a reply carries a model label only when the stream reports that model — connection diagnostics stay out of the UI and labels stay truthful.

- Verified textual reference entries use `unit: text`, empty measurement value and `norm` metadata; selection prioritizes exact clauses and citations come only from selected source entries, so AI cannot invent or upgrade reference cards.
- Claude uses the gateway Messages surface with native citations and no strict JSON output; the server adapts completed text blocks to the existing reply contract so historical chats stay compatible.
- The full regulatory PDF is extracted once into immutable CDN page shards and a lexical RU/KZ index; server retrieval reads ranked pages, neighbours and scope before every Claude request, avoiding per-request PDF parsing and client-side corpus downloads.
- Imported source text has extracted status, never verified legal status; native quote offsets must match selected pages and source links use original physical PDF pages, so import cannot upgrade authority or invent citations.
- Layout sketches: the model only submits a specification through the `draw_floor_plan` tool; `src/lib/plan/` owns furniture sizes (catalog), placement, room growth and the bounds, overlap, door-swing and access checks, and builds one SVG string for chat, zoom and download — geometry stays deterministic and the model cannot shrink furniture or enlarge a fixed room.
- A sketch is stored whole inside its `AssistantReply` (`plan`) and replayed to the model as the specification only; every new version is a new reply — saved chats render old versions without recomputation.
- Official PDFs live in `src/data/official-sources.ts` with the collection ranges whose page text was compared with them; `officialLink` converts a collection page to the official file's own page, and a document absent there gets no official button — catalogue links never stand in for a cited document.
- Reply evidence is rendered grouped by document and clause (`src/lib/assistant/evidence.ts`): compact row with a short quote and links, full quotes collapsed; general caveats are not attached to replies or cards, and library cards appear only when the reply names their value.
- Chat request failures are classified in `src/lib/assistant/errors.ts` (offline, network, timeout, HTTP, format, provider text) and stored on the error message with its kind; a request is made once and repeated only by the user's retry button on the last error — raw transport text never reaches the chat and no canned reply replaces the model.
