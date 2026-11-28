import { createFileRoute } from "@tanstack/react-router";
import { ChatTools } from "@/components/jarvis/ChatCollections";
export const Route = createFileRoute("/chat/tools")({
  head: () => ({ meta: [{ title: "JARVIS — Ferramentas" }, { name: "description", content: "Ferramentas de pesquisa, programação e demonstrações científicas em 3D." }, { property: "og:title", content: "JARVIS — Ferramentas" }, { property: "og:description", content: "Explore o Sistema Solar e a estrutura atômica com JARVIS." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: ChatTools,
});