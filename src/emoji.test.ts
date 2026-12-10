/**
 * La police d'emojis : déclarée par l'hôte, chargée au premier emoji, vérifiée, puis en repli
 * de tout texte. Le navigateur est simulé (FontFace, document) ; les textes sont de vrais
 * objets Fabric.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { cache } from "#fabric";
import { CustomTextbox } from "./controls/CustomTextbox";
import { createNodeEditor } from "./node";
import { awaitsEmojiFont, declareEmojiFont, emojiFallback, emojiFontFor, ensureEmojiFont, hasEmoji } from "./emoji";

const NOTO = { family: "Noto Color Emoji", url: "url(https://fonts.example/noto-color-emoji.woff2)" };

/** Un navigateur de poche : `pixel` est ce que la police dessine pour un emoji (RGBA). */
function browser({ pixel = [250, 200, 40, 255], loads = true }: { pixel?: number[]; loads?: boolean } = {}) {
  const faces = new Set<object>();
  const created: object[] = [];
  class FakeFontFace {
    constructor(public family: string, public source: string) {
      created.push(this);
    }
    load() {
      return loads ? Promise.resolve(this) : Promise.reject(new Error("fichier illisible"));
    }
  }
  const context = {
    fillText: vi.fn(),
    getImageData: () => ({ data: Uint8ClampedArray.from([0, 0, 0, 0, ...pixel]) }),
  };
  vi.stubGlobal("FontFace", FakeFontFace);
  vi.stubGlobal("document", {
    fonts: { add: (face: object) => faces.add(face), delete: (face: object) => faces.delete(face) },
    createElement: () => ({ getContext: () => context }),
  });
  return { faces, created };
}

function declaration(text: string): string {
  return new CustomTextbox(text, { fontFamily: "Inter", fontSize: 20 })._getFontDeclaration();
}

describe("hasEmoji", () => {
  it("reconnaît un pictogramme, un drapeau, une touche, un emoji composé", () => {
    for (const text of ["Avis 🤩", "⭐⭐⭐", "🇫🇷", "#️⃣", "👍🏽", "👨‍👩‍👧", "merci ❤️"]) {
      expect(hasEmoji(text), text).toBe(true);
    }
  });

  it("laisse le texte ordinaire, accents et chiffres compris", () => {
    for (const text of ["Bonjour", "06 10 98 78 63", "Été à Sète : 120 m², 3 pièces !", "", null, 42]) {
      expect(hasEmoji(text), String(text)).toBe(false);
    }
  });
});

describe("la police d'emojis de l'hôte", () => {
  beforeEach(() => declareEmojiFont(null));
  afterEach(() => {
    declareEmojiFont(null);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sans police déclarée, la déclaration de Fabric est inchangée", async () => {
    browser();

    expect(await ensureEmojiFont()).toBe(false);
    expect(emojiFallback()).toBeNull();
    expect(declaration("Avis 🤩")).toBe('normal normal 20px "Inter"');
  });

  it("ne se charge pas tant qu'aucun texte ne porte d'emoji", async () => {
    const { created } = browser();
    declareEmojiFont(NOTO);

    await emojiFontFor([{ type: "Textbox", text: "Bonjour" }, { type: "Rect" }]);

    expect(created).toHaveLength(0);
    expect(emojiFallback()).toBeNull();
  });

  it("se charge une fois au premier emoji, puis vient en repli de chaque texte", async () => {
    const { created, faces } = browser();
    declareEmojiFont(NOTO);
    new CustomTextbox("mesuré avant", { fontFamily: "Inter", fontSize: 20 });

    // Un emoji dans un groupe compte aussi ; deux surfaces qui le demandent ne chargent qu'une fois.
    await Promise.all([
      emojiFontFor([{ type: "Group", objects: [{ type: "Textbox", text: "Vendu 🏡" }] }]),
      ensureEmojiFont(),
    ]);

    expect(created).toHaveLength(1);
    expect(faces.size).toBe(1);
    expect(emojiFallback()).toBe("Noto Color Emoji");
    // Les mesures prises avec l'emoji du système sont oubliées, pour toutes les familles.
    expect(cache.charWidthsCache.size).toBe(0);
    expect(declaration("Vendu 🏡")).toBe('normal normal 20px "Inter", "Noto Color Emoji"');
  });

  it("un moteur qui ne la dessine pas en couleur la laisse de côté : emojis du système", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { faces } = browser({ pixel: [0, 0, 0, 255] });
    declareEmojiFont(NOTO);

    expect(await ensureEmojiFont()).toBe(false);

    expect(faces.size).toBe(0);
    expect(emojiFallback()).toBeNull();
    expect(declaration("Avis 🤩")).toBe('normal normal 20px "Inter"');
    // Écartée pour de bon : une frappe ne la redemande pas.
    expect(awaitsEmojiFont("Avis 🤩")).toBe(false);
  });

  it("un fichier qui ne se charge pas ne bloque rien", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    browser({ loads: false });
    declareEmojiFont(NOTO);

    expect(await ensureEmojiFont()).toBe(false);
    expect(emojiFallback()).toBeNull();
  });

  it("une frappe l'attend seulement si elle apporte un emoji", () => {
    browser();
    declareEmojiFont(NOTO);

    expect(awaitsEmojiFont("Bonjour")).toBe(false);
    expect(awaitsEmojiFont("Bonjour 👋")).toBe(true);
  });

  it("sous Node (pas de document), rien ne se charge : la police est celle du système", async () => {
    declareEmojiFont(NOTO);

    expect(await ensureEmojiFont()).toBe(false);
    expect(emojiFallback()).toBeNull();
  });
});

describe("sous Node, les emojis en couleur", () => {
  it("le remplissage d'un texte passe en mode « glyph », son contour reste en mode « path »", () => {
    const editor = createNodeEditor({ width: 40, height: 40 });
    const context = editor.canvas.getContext() as unknown as {
      textDrawingMode: string; fillText(...a: unknown[]): void; strokeText(...a: unknown[]): void;
    };
    const proto = Object.getPrototypeOf(context);
    const modes: string[] = [];
    const setter = vi.spyOn(proto, "textDrawingMode", "set").mockImplementation(function (this: unknown, mode: unknown) {
      modes.push(String(mode));
    });

    context.fillText("🤩", 0, 20);
    expect(modes).toEqual(["glyph", "path"]);

    modes.length = 0;
    context.strokeText("contour", 0, 20);
    expect(modes).toEqual([]);

    setter.mockRestore();
    editor.dispose();
  });
});
