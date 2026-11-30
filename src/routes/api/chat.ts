import { createFileRoute } from "@tanstack/react-router";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { VISUAL_PROMPT_SCENES } from "@/lib/visual/registry";
import { DEFAULT_MODEL, isJarvisModel } from "@/lib/jarvis-models";

const bodySchema = z.object({
  model: z.string().optional(),
  mode: z.enum(["chat", "voice"]).default("chat"),
  preferVisual: z.boolean().default(false),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(60000),
        images: z.array(z.string().max(8_000_000)).max(4).optional(),
      }),
    )
    .min(1)
    .max(60),
});

function instructions(mode: "chat" | "voice", preferVisual: boolean) {
  const base = `Você é JARVIS, um assistente de IA sofisticado, preciso e cordial. O usuário se chama Antony. Responda no idioma do usuário (padrão: português do Brasil).`;
  if (mode === "voice") {
    return `${base} Esta é uma conversa por voz: responda em 1 a 4 frases curtas, naturais para serem faladas, sem Markdown, listas, emojis ou blocos de código.`;
  }
  return `${base}
Nunca use emojis. Use Markdown rico (títulos curtos, listas, tabelas, **negrito**) e blocos de código com a linguagem indicada quando houver código.

VISUAL EXPLANATIONS ENGINE: quando a pergunta for explicativa e um destes temas se aplicar, adicione AO FINAL da resposta exatamente um bloco:
\`\`\`jarvis-visual
{"scene":"<id>","focus":"<id opcional>","title":"<título curto>"}
\`\`\`
Cenas disponíveis:
${VISUAL_PROMPT_SCENES}
Nunca invente cenas fora desta lista.

DEMONSTRAÇÃO COM MÍDIA: para pessoas, famosos, empresas, lugares, eventos, obras, animais, tecnologias ou qualquer tema real que não tenha cena 3D, adicione AO FINAL um bloco (o app busca imagens e vídeos do Wikimedia Commons, fatos do Wikidata, resumo da Wikipédia, vídeos do YouTube e notícias recentes):
\`\`\`jarvis-media
{"topic":"<nome canônico do tema, ex.: Elon Musk>"}
\`\`\`
Use no máximo um bloco jarvis-visual e um jarvis-media. Não use emojis; organize com títulos e listas. Se nada se aplicar, não inclua blocos.${
    preferVisual
      ? " O usuário ativou a ferramenta de explicação visual: sempre inclua uma demonstração: a cena 3D se houver relação, e o bloco jarvis-media para o tema."
      : ""
  }`;
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: z.infer<typeof bodySchema>;
        try {
          body = bodySchema.parse(await request.json());
        } catch {
          return Response.json({ error: "Requisição inválida." }, { status: 400 });
        }
        const model = isJarvisModel(body.model) ? body.model : DEFAULT_MODEL;
        const input = body.messages.map((m) =>
          m.role === "user"
            ? {
                role: "user" as const,
                content: [
                  { type: "input_text" as const, text: m.content || "(anexo)" },
                  ...(m.images ?? []).map((url) => ({ type: "input_image" as const, image_url: url, detail: "auto" as const })),
                ],
              }
            : { role: "assistant" as const, content: m.content },
        );

        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              const payload = { instructions: instructions(body.mode, body.preferVisual), input };
              const options = { signal: request.signal };
              const events = model === "openai/gpt-6-sol"
                ? await streamResponse({ ...payload, model: "openai/gpt-6-sol" }, options)
                : model === "openai/gpt-6-luna"
                  ? await streamResponse({ ...payload, model: "openai/gpt-6-luna" }, options)
                  : await streamResponse({ ...payload, model: "openai/gpt-6-astra" }, options);
              for await (const ev of events) {
                if (ev.type === "response.output_text.delta") controller.enqueue(encoder.encode(ev.delta));
              }
            } catch (err) {
              let msg = "Não consegui gerar a resposta agora. Tente novamente.";
              if (err instanceof GatewayError) {
                console.error("gateway error", err.code, err.httpStatus, err.ids);
                if (err.httpStatus === 402) msg = "Os créditos de IA do workspace acabaram. Adicione créditos para continuar.";
                else if (err.httpStatus === 429) msg = "Muitas solicitações em sequência. Aguarde alguns segundos e tente de novo.";
              } else {
                console.error(err);
              }
              controller.enqueue(encoder.encode(`\u0000ERROR:${msg}`));
            } finally {
              controller.close();
            }
          },
        });
        return new Response(stream, {
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
        });
      },
    },
  },
});
