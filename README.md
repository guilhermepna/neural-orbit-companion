# Neural Orbit Companion

"IMPLEMENTAÇÃO DA NOVA INTERFACE DE CHAT DO JARVIS + VISUAL EXPLANATIONS ENGINE: transformar o 3D Neural Orb ciano-índigo em um aplicativo web completo com três ambientes integrados (Página Principal com o Orb, Modo de Conversação por Voz, e Chat de Conversação completo com o Orb integrado e Visual Explanations Engine)."

### Locked
- **Origem e Artefato:** Baseado no artefato anexado `file_0q0cm43p5z92pbffvbbzq91w2w` (JARVIS 3D Neural Orb - Nova Paleta Ciano-Índigo). O arquivo anexo é a referência de trabalho para comportamento e shaders Three.js; portar sua lógica para a arquitetura de componentes do app (React / Three.js / React Three Fiber ou Three.js canvas gerenciado).
- **Paleta de Cores e Tokens Visuais:**
  - Núcleo brilhante (Core): `#E6FBFF`
  - Ciano elétrico (Cyan): `#00E6FF`
  - Azul vibrante (Blue): `#1590FF`
  - Índigo / Roxo profundo (Indigo): `#3A32D6`
  - Fundo Deep Navy / Espaço: `#071225` e background `#020612`
  - Halo / Fresnel rim glow: ciano neon translúcido com dispersão esférica
  - Micro-sparkles: cintilações bioluminescentes pontuais calculadas via shader
  - Ambient glow: gradiente ciano para azul e índigo com blur profundo (150px)
- **Tipografia:** Plus Jakarta Sans (400, 500, 600, 700).
- **3D Neural Orb (Componente Reutilizável Central):**
  - Implementado com Three.js, shaders customizados GLSL com deformação por ruído simplex tridimensional, pulso temporal e cálculo analítico de normais para iluminação especular e Fresnel.
  - Modos de exibição do Orb:
    1. *Modo Hero (Página Principal e Boas-Vindas do Chat)*: tamanho amplo, rotação com inércia arrastável pelo usuário, partículas e controles de velocidade/sparkles.
    2. *Modo Voz Imersivo*: orb central pulsante sincronizado com amplitudes de áudio (escutando, processando, falando).
    3. *Modo Compacto (Durante a conversa no Chat)*: orb reduzido no cabeçalho ou flutuante no topo do chat, refletindo dinamicamente os estados do assistente (Idle / Repouso, Thinking / Processando, Speaking / Respondendo).
- **Estrutura das 3 Telas do JARVIS:**
  - **TELA 1 — PÁGINA PRINCIPAL:**
    - 3D Orb no centro com ambient glow cósmico e partículas.
    - Status do núcleo JARVIS ("Online", latência simulada, módulo neural ativo).
    - Botões de acesso direto e transição fluida para o Modo Voz e para o Chat de Conversação.
    - Controles de personalização do Orb (velocidade, sparkles, reset de ângulo).
  - **TELA 2 — MODO DE CONVERSAÇÃO POR VOZ:**
    - Experiência imersiva de áudio com microfone ativo.
    - Orb central que reage à voz (ondas sonoras, pulsação por frequência).
    - Indicador de status claro: "Ouvindo...", "Processando...", "JARVIS falando...".
    - Transcrição em tempo real na tela e botão para pausar/mutar ou migrar a conversa para texto no Chat.
    - Suporte integrado a Web Speech Recognition e síntese de voz (SpeechSynthesis), com arquitetura desacoplada pronta para conexões LiveKit / Fish Audio.
  - **TELA 3 — CHAT DE CONVERSAÇÃO COMPLETO:**
    - *Barra lateral esquerda (Sidebar)*: recolhível e expansível com logo JARVIS, botão "Nova conversa", campo de busca no histórico, atalhos "Explorar Ferramentas", "Biblioteca", "Arquivos", lista de conversas recentes com persistência local e timestamps, e configurações.
    - *Área de boas-vindas*: 3D Orb central superior, saudação dinâmica contextual ("Olá, Antony. Como posso ajudar hoje?"), campo de prompt amplo e futurista com botão de anexo, seletor de ferramentas/modelos, microfone e botão de envio.
    - *Cartões de acesso rápido*: "Pesquisar e analisar", "Desenvolver ideias", "Programar e desenvolver", "Explicar assuntos", "Analisar arquivos", "Criar demonstrações visuais" — cada cartão preenche e inicia a ação correspondente imediatamente.
    - *Interface de mensagens*: balões de chat distintos para usuário e JARVIS, renderização Markdown completa, blocos de código com destaque de sintaxe e botão de cópia com 1 clique, botão de reprodução em áudio (Text-to-Speech) das respostas, indicador de digitação/pensamento ("JARVIS está processando...").
    - *Visual Explanations Engine*: painel visual 3D expansível embutido na própria conversa para perguntas explicativas (ex: "Explique como funciona o sistema solar", "Como funciona a estrutura atômica", etc.). Painel com controles de rotação de câmera, zoom, seleção de elementos da cena, cards informativos e botão para expandir em tela cheia ou recolher sem interromper o chat.

### Open
- Arquitetura de estado global unificada (Context / Zustand) sincronizando conversas, mensagens e histórico entre as 3 telas.
- Persistência das conversas e histórico no LocalStorage / IndexedDB com suporte a renomear e excluir sessões.
- Engine modular de explicações visuais (`VisualExplanationEngine`, `SceneManager`, `SceneRegistry`) com comandos estruturados em JSON validado para disparar cenas (ex: Sistema Solar interativo com planetas orbitando e dados astrofísicos).
- Simulação de respostas ricas de IA com streaming e suporte a alternar entre modelos e ferramentas.
- Responsividade total para desktop, tablet e dispositivos móveis (sidebar gaveta em telas pequenas, controles touch no Orb).

build a real working app, not a clickable prototype; the screen and kit files show layout, content and look (a wireframe's, structure only) and are never code to copy. The screens are the moments the user designed, not the whole product. Before building, walk through each flow as its user would and design what the pictures leave out, as a product designer would for this product: the steps a flow needs to finish and how the app responds to what the user does, including the moments its users will actually run into, like waiting on something or finding nothing yet. Add nothing a user of this product would never meet, and keep an app the user wants simple, simple. Never leave a step the product's core flows need as "coming soon", unless the brief says the user chose to. Where such a step needs an outside service, build every part up to it and say in your reply what's left to connect. Fill product gaps only, never a look the design set: an added step reuses the UI kit's tokens, chrome and parts and the nearest designed screen's layout, with no new visual direction. Look at every screen's picture before writing code; design.md says which picture or sheet holds each screen. Open the UI kit's shells and parts HTML for the header, tab bar, composer and components, not only its tokens. Use each finished screen's copy exactly as design.md lists it; never invent copy for one. A wireframe under design.md's Wireframes gives structure only: build it in the design's look, as design.md says. The screens' photos are placeholders for the mockups only: replace every photo design.md lists with the user's own upload for it, else as design.md says (a photo without people re-composed with imagegen--edit_image from it as a reference, a photo of people generated from its brief and never from the photo), and ship no set photo or its URL. For a design that came with no design.md, every photo on assets.lovable.dev or images.unsplash.com is a set photo: replace it with the user's own upload for it, else a new image generated for its slot, any person in it one who doesn't exist, never from the photo or a picture showing it. Build and check each screen at the canvas it was drawn at: phone 393×764, tablet landscape 1133×744, tablet portrait 744×1133, desktop 1280×832. After building, screenshot the app at those sizes and states, compare each finished screen with its picture, and fix every visual difference you didn't choose; check a wireframe's screen against its structure, never its grey look. End your reply with "Changed from the mockups": each deliberate change and why, and "Added beyond the mockups": each step, state or interaction you built that no screen shows.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/668a1edf-deab-4af3-acc7-383768dfc44d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
