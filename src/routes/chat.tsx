import { createFileRoute } from "@tanstack/react-router";
import { ChatShell } from "@/components/jarvis/ChatShell";
export const Route = createFileRoute("/chat")({ component: ChatShell });