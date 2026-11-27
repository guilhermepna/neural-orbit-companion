import { describe, expect, it } from "vitest";
import { extractVisualCommand, validateVisualCommand } from "@/lib/visual/registry";

describe("visual command validation", () => {
  it("accepts a known scene with a valid focus", () => {
    expect(validateVisualCommand({ scene: "solar-system", focus: "earth" })).toEqual({ scene: "solar-system", focus: "earth" });
  });
  it("rejects unknown scenes", () => {
    expect(validateVisualCommand({ scene: "black-hole" })).toBeNull();
  });
  it("drops an unknown focus but keeps the scene", () => {
    expect(validateVisualCommand({ scene: "atom", focus: "quark" })).toEqual({ scene: "atom" });
  });
  it("extracts the block and removes it from the markdown", () => {
    const r = extractVisualCommand('Texto\n```jarvis-visual\n{"scene":"atom"}\n```');
    expect(r.markdown).toBe("Texto");
    expect(r.command).toEqual({ scene: "atom" });
  });
  it("hides a partially streamed block", () => {
    const r = extractVisualCommand('Texto\n```jarvis-visual\n{"sce');
    expect(r.markdown).toBe("Texto");
    expect(r.command).toBeNull();
  });
});
