import { createFileRoute } from "@tanstack/react-router";
import { ChatWorkspace } from "@/components/jarvis/ChatWorkspace";
export const Route = createFileRoute("/chat/")({
  head: () => ({ meta: [{ title: "JARVIS — Nova conversa" }, { name: "description", content: "Converse com JARVIS e explore explicações visuais em 3D." }, { property: "og:title", content: "JARVIS — Nova conversa" }, { property: "og:description", content: "Seu assistente neural para ideias, programação e conhecimento." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <ChatWorkspace />,
});