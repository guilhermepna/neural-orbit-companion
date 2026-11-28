import { createFileRoute } from "@tanstack/react-router";
import { ChatFiles } from "@/components/jarvis/ChatCollections";
export const Route = createFileRoute("/chat/files")({
  head: () => ({ meta: [{ title: "JARVIS — Arquivos" }, { name: "description", content: "Encontre as conversas em que você enviou arquivos ao JARVIS." }, { property: "og:title", content: "JARVIS — Arquivos" }, { property: "og:description", content: "Registro dos anexos analisados nas conversas com JARVIS." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: ChatFiles,
});