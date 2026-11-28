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

- Keep the chat shell in the `/chat` layout with an unconditional Outlet; leaf routes own their screen and metadata so navigation stays consistent.
- Keep conversations and preferences in the shared Zustand browser store, rehydrated after mount; the brief explicitly requires local-only history.
- Use managed Three.js canvases for the supplied GLSL orb and scientific scenes, mounted in effects with complete disposal; preserve the artifact rather than replacing its shaders.
- Keep scene definitions and validated visual commands in pure TypeScript, with the renderer separate from the panel UI; malformed assistant output must never mount unknown scenes.
- Keep browser recognition, microphone metering and synthesis behind voice adapters; one session controller coordinates lifecycle and retains the thread when switching to text.
- Keep AI calls on the server and branch on literal model IDs so the generated model-specific contracts remain enforced.
