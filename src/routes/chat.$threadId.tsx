import { createFileRoute } from "@tanstack/react-router";
import { ChatWorkspace } from "@/components/jarvis/ChatWorkspace";
export const Route = createFileRoute("/chat/$threadId")({
  head: () => ({ meta: [{ title: "JARVIS — Conversa" }, { name: "description", content: "Sua conversa com JARVIS: respostas, voz e explicações interativas." }, { property: "og:title", content: "JARVIS — Conversa" }, { property: "og:description", content: "Continue sua conversa com o assistente neural JARVIS." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ThreadPage,
});
function ThreadPage() { const { threadId } = Route.useParams(); return <ChatWorkspace threadId={threadId} />; }