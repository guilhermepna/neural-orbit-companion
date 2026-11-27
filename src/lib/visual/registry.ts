// Visual Explanations Engine: scene registry + validated JSON commands.
// Pure TypeScript (no React / three) so it can be unit-tested.

export interface SceneElementInfo {
  id: string;
  name: string;
  summary: string;
  stats: { label: string; value: string }[];
}

export interface SceneDefinition {
  id: string;
  title: string;
  description: string;
  elements: SceneElementInfo[];
}

export interface VisualCommand {
  scene: string;
  focus?: string;
  title?: string;
}

const planet = (
  id: string,
  name: string,
  summary: string,
  diameter: string,
  distance: string,
  year: string,
  moons: string,
): SceneElementInfo => ({
  id,
  name,
  summary,
  stats: [
    { label: "Diâmetro", value: diameter },
    { label: "Distância do Sol", value: distance },
    { label: "Órbita", value: year },
    { label: "Luas", value: moons },
  ],
});

export const SCENE_REGISTRY: Record<string, SceneDefinition> = {
  "solar-system": {
    id: "solar-system",
    title: "Sistema Solar",
    description: "O Sol e os oito planetas orbitando em escala visual simplificada.",
    elements: [
      {
        id: "sun",
        name: "Sol",
        summary: "Estrela anã amarela que concentra 99,86% da massa do sistema e o mantém unido pela gravidade.",
        stats: [
          { label: "Diâmetro", value: "1.392.700 km" },
          { label: "Temperatura (superfície)", value: "≈ 5.500 °C" },
          { label: "Idade", value: "≈ 4,6 bilhões de anos" },
          { label: "Tipo", value: "G2V" },
        ],
      },
      planet("mercury", "Mercúrio", "O menor planeta e o mais próximo do Sol, sem atmosfera significativa.", "4.879 km", "57,9 mi km", "88 dias", "0"),
      planet("venus", "Vênus", "Atmosfera densa de CO₂ cria um efeito estufa extremo: é o planeta mais quente.", "12.104 km", "108,2 mi km", "225 dias", "0"),
      planet("earth", "Terra", "Único planeta conhecido com água líquida na superfície e vida.", "12.742 km", "149,6 mi km", "365,25 dias", "1"),
      planet("mars", "Marte", "O planeta vermelho, com óxido de ferro na superfície e o maior vulcão do sistema.", "6.779 km", "227,9 mi km", "687 dias", "2"),
      planet("jupiter", "Júpiter", "Gigante gasoso com mais que o dobro da massa de todos os outros planetas juntos.", "139.820 km", "778,5 mi km", "11,9 anos", "95"),
      planet("saturn", "Saturno", "Famoso pelos anéis de gelo e rocha; menos denso que a água.", "116.460 km", "1,43 bi km", "29,5 anos", "146"),
      planet("uranus", "Urano", "Gigante de gelo que gira praticamente deitado, com eixo inclinado em 98°.", "50.724 km", "2,87 bi km", "84 anos", "28"),
      planet("neptune", "Netuno", "O planeta mais distante, com os ventos mais rápidos do sistema solar.", "49.244 km", "4,5 bi km", "165 anos", "16"),
    ],
  },
  atom: {
    id: "atom",
    title: "Estrutura Atômica",
    description: "Modelo de Bohr de um átomo de carbono: núcleo com prótons e nêutrons e elétrons em camadas.",
    elements: [
      {
        id: "nucleus",
        name: "Núcleo",
        summary: "Concentra quase toda a massa do átomo em um volume cerca de 100.000 vezes menor que o átomo.",
        stats: [
          { label: "Composição", value: "6 prótons + 6 nêutrons" },
          { label: "Diâmetro", value: "≈ 2,7 × 10⁻¹⁵ m" },
        ],
      },
      {
        id: "proton",
        name: "Próton",
        summary: "Partícula de carga positiva. O número de prótons define o elemento químico.",
        stats: [
          { label: "Carga", value: "+1" },
          { label: "Massa", value: "1,673 × 10⁻²⁷ kg" },
        ],
      },
      {
        id: "neutron",
        name: "Nêutron",
        summary: "Partícula sem carga que estabiliza o núcleo; variações formam isótopos.",
        stats: [
          { label: "Carga", value: "0" },
          { label: "Massa", value: "1,675 × 10⁻²⁷ kg" },
        ],
      },
      {
        id: "electron",
        name: "Elétron",
        summary: "Partícula negativa que ocupa níveis de energia ao redor do núcleo e forma ligações químicas.",
        stats: [
          { label: "Carga", value: "−1" },
          { label: "Massa", value: "9,109 × 10⁻³¹ kg" },
          { label: "Camadas (C)", value: "K: 2 · L: 4" },
        ],
      },
    ],
  },
};

export function getScene(id: string): SceneDefinition | undefined {
  return SCENE_REGISTRY[id];
}

/** Validates an unknown JSON value as a VisualCommand. */
export function validateVisualCommand(value: unknown): VisualCommand | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const sceneId = v["scene"];
  if (typeof sceneId !== "string") return null;
  const scene = getScene(sceneId);
  if (!scene) return null;
  const cmd: VisualCommand = { scene: sceneId };
  const focus = v["focus"];
  if (typeof focus === "string" && scene.elements.some((e) => e.id === focus)) cmd.focus = focus;
  const title = v["title"];
  if (typeof title === "string" && title.trim()) cmd.title = title.trim().slice(0, 80);
  return cmd;
}

const BLOCK = /```jarvis-visual\s*([\s\S]*?)```/;

/**
 * Splits an assistant message into displayable markdown and an optional visual command.
 * A partially streamed block is hidden from the markdown.
 */
export function extractVisualCommand(content: string): { markdown: string; command: VisualCommand | null } {
  const match = BLOCK.exec(content);
  if (match) {
    let command: VisualCommand | null = null;
    try {
      command = validateVisualCommand(JSON.parse(match[1] ?? ""));
    } catch {
      command = null;
    }
    return { markdown: content.replace(BLOCK, "").trim(), command };
  }
  const open = content.indexOf("```jarvis-visual");
  if (open >= 0) return { markdown: content.slice(0, open).trim(), command: null };
  return { markdown: content, command: null };
}

export const VISUAL_PROMPT_SCENES = Object.values(SCENE_REGISTRY)
  .map((s) => `- "${s.id}" (${s.title}); focus opcional: ${s.elements.map((e) => `"${e.id}"`).join(", ")}`)
  .join("\n");
