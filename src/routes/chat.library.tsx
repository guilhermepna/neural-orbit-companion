import { createFileRoute } from "@tanstack/react-router";
import { ChatLibrary } from "@/components/jarvis/ChatCollections";
export const Route = createFileRoute("/chat/library")({
  head: () => ({ meta: [{ title: "JARVIS — Biblioteca" }, { name: "description", content: "Revisite as explicações visuais das suas conversas com JARVIS." }, { property: "og:title", content: "JARVIS — Biblioteca" }, { property: "og:description", content: "Sua coleção de explicações visuais interativas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: ChatLibrary,
});