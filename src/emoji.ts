/**
 * Les emojis d'un texte : une police couleur, la même dans l'éditeur et au rendu.
 *
 * Un emoji est un caractère comme un autre, c'est une police qui le dessine. Laissé à lui-même,
 * chaque moteur prend la sienne : celle du système dans un navigateur (Apple, Windows…), Noto
 * Color Emoji dans les conteneurs de rendu. Le visuel rendu ne ressemble alors pas à celui que
 * l'éditeur montrait, et ses lignes ne se coupent pas au même endroit (les chasses diffèrent).
 *
 * L'hôte donne donc UNE police d'emojis parmi ses polices (`FontConfig.emoji`, la même version
 * que celle des rendus), et tout texte la déclare en repli de la sienne (CustomTextbox) :
 * - elle se charge À LA DEMANDE, au premier texte qui porte un emoji (un document chargé, une
 *   frappe) — c'est un gros fichier, la plupart des documents n'en ont pas besoin ;
 * - elle se VÉRIFIE : un moteur qui ne sait pas la dessiner en couleur (format non pris en
 *   charge) rendrait un emoji vide ou noir. Elle est alors écartée et l'emoji du système reste,
 *   comme avant elle ;
 * - une fois prête, Fabric oublie ses mesures : celles prises avec l'emoji du système sont fausses.
 *
 * Sous Node il n'y a rien à charger : la police est celle du système (fontconfig la trouve seule),
 * et node-canvas la dessine en couleur en mode « glyph » (node.ts).
 */
import { cache } from "#fabric";

export interface EmojiFont {
  family: string;
  /** La source CSS de la face, comme pour toute police : `url(https://…)`. */
  url: string;
}

type State = "idle" | "loading" | "ready" | "unusable";

let declared: EmojiFont | null = null;
let state: State = "idle";
let loading: Promise<boolean> | null = null;

// Un pictogramme, un drapeau (deux indicateurs régionaux) ou une touche (« #️⃣ »).
const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}⃣]/u;

/** Ce texte porte-t-il un emoji ? */
export function hasEmoji(text: unknown): boolean {
  return typeof text === "string" && EMOJI.test(text);
}

/** L'hôte déclare sa police d'emojis (ou la retire). La même déclarée deux fois ne recharge rien. */
export function declareEmojiFont(font: EmojiFont | null): void {
  if (font?.family === declared?.family && font?.url === declared?.url) return;
  declared = font;
  state = "idle";
  loading = null;
}

/** La famille à déclarer en repli d'un texte : la police d'emojis, une fois chargée et vérifiée. */
export function emojiFallback(): string | null {
  return state === "ready" && declared ? declared.family : null;
}

/** Un emoji vient-il d'apparaître sans que sa police soit là ? (Elle peut encore arriver.) */
export function awaitsEmojiFont(text: unknown): boolean {
  return !!declared && (state === "idle" || state === "loading") && hasEmoji(text);
}

/**
 * Charge la police d'emojis si l'hôte en a déclaré une. Rend `true` quand elle est prête : les
 * textes déjà mesurés sont alors à remesurer. Un seul chargement par page, quel que soit le
 * nombre d'appelants.
 */
export function ensureEmojiFont(): Promise<boolean> {
  if (!declared || typeof document === "undefined" || typeof FontFace === "undefined") {
    return Promise.resolve(false);
  }
  if (state === "ready" || state === "unusable") return Promise.resolve(state === "ready");
  loading ??= load(declared);
  return loading;
}

/** Avant de construire ces calques : la police d'emojis, si l'un de leurs textes en porte. */
export async function emojiFontFor(layers: unknown[]): Promise<void> {
  if (declared && state !== "ready" && state !== "unusable" && layers.some(layerHasEmoji)) {
    await ensureEmojiFont();
  }
}

function layerHasEmoji(layer: unknown): boolean {
  if (!layer || typeof layer !== "object") return false;
  const { text, objects } = layer as { text?: unknown; objects?: unknown };
  return hasEmoji(text) || (Array.isArray(objects) && objects.some(layerHasEmoji));
}

async function load(font: EmojiFont): Promise<boolean> {
  state = "loading";
  let face: FontFace | null = null;
  // `add` et `delete` manquent aux types de FontFaceSet de cette cible TypeScript.
  const fonts = document.fonts as unknown as { add(face: FontFace): void; delete(face: FontFace): boolean };
  try {
    face = await new FontFace(font.family, font.url).load();
    fonts.add(face);
    if (!drawsInColor(font.family)) throw new Error("le moteur ne la dessine pas en couleur");
  } catch (error) {
    if (face) fonts.delete(face);
    console.warn(`[fabric-editor] Police d'emojis "${font.family}" écartée, emojis du système :`, error);
    return settle(font, "unusable");
  }
  // Toutes les familles : un emoji mesuré jusqu'ici l'a été avec la police du système.
  if (declared === font) cache.clearFontCache();
  return settle(font, "ready");
}

// La police a pu changer pendant le chargement : seul le résultat de la déclaration en cours compte.
function settle(font: EmojiFont, result: "ready" | "unusable"): boolean {
  if (declared !== font) return false;
  state = result;
  return result === "ready";
}

/**
 * La police dessine-t-elle un emoji EN COULEUR dans ce navigateur ? Un format couleur que le
 * moteur ne connaît pas se charge sans erreur, mais sort vide ou d'une seule teinte : on
 * dessine un emoji et on cherche un pixel coloré.
 */
function drawsInColor(family: string): boolean {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;

  ctx.textBaseline = "top";
  ctx.font = `${size * 0.6}px "${family}"`;
  ctx.fillStyle = "#000";
  ctx.fillText("😀", 2, 2);
  const { data } = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0 && (data[i] !== data[i + 1] || data[i + 1] !== data[i + 2])) return true;
  }
  return false;
}
