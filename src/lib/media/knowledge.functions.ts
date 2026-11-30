import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { loadKnowledge } from "./knowledge.server";

export const getKnowledge = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ topic: z.string().trim().min(2).max(100) }).parse(d))
  .handler(async ({ data }) => loadKnowledge(data.topic));
