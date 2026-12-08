/**
 * Deux doigts sur un objet : il grandit et tourne autour de son centre — une feuille seule,
 * un groupe ou une pile avec leur contenu. Vrai moteur Fabric (node-canvas), vrai Yoga.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { StaticCanvas, type FabricObject } from "#fabric";
import { CustomTextbox } from "../controls/CustomTextbox";
import { FabRect } from "../shapes/FabRect";
import { initYoga } from "./stack/engine";
import { runLayout } from "./run";
import { PinchSession } from "./pinch-session";
import type { LayoutData } from "./types";
import { scaledSize } from "./geometry";

beforeAll(async () => {
  await initYoga();
});

const BOTH = { scale: true, rotate: true };

function rect(id: string, left: number, top: number, w: number, h: number, layout?: LayoutData): FabRect {
  const r = new FabRect({ left, top, width: w, height: h, originX: "left", originY: "top", strokeWidth: 0 });
  r.set({ layerId: id, layout } as never);
  return r;
}

function canvasWith(...objects: FabricObject[]): StaticCanvas {
  const canvas = new StaticCanvas(undefined, { width: 2000, height: 2000, renderOnAddRemove: false });
  canvas.add(...objects);
  return canvas;
}

/** Centre, taille et angle, arrondis. */
const pose = (obj: FabricObject) => {
  const c = obj.getCenterPoint();
  const { w, h } = scaledSize(obj);
  return { cx: Math.round(c.x), cy: Math.round(c.y), w: Math.round(w), h: Math.round(h), angle: Math.round(obj.angle || 0) };
};

describe("deux doigts sur une feuille", () => {
  it("une forme grandit et tourne autour de son centre, sans scale", () => {
    const shape = rect("a", 100, 100, 200, 100);
    const canvas = canvasWith(shape);

    new PinchSession(shape, canvas.getObjects(), BOTH).step(2, 90);

    expect(pose(shape)).toEqual({ cx: 200, cy: 150, w: 400, h: 200, angle: 90 });
    expect(shape.scaleX).toBe(1);
  });

  it("un texte absorbe le facteur dans sa police", () => {
    const text = new CustomTextbox("Bonjour", { fontSize: 20, fontFamily: "Arial", left: 100, top: 100, originX: "left", originY: "top" });
    text.set({ layerId: "t" } as never);
    const canvas = canvasWith(text);
    const center = text.getCenterPoint();

    new PinchSession(text, canvas.getObjects(), BOTH).step(1.5, 0);

    expect(text.fontSize).toBe(30);
    expect(text.scaleX).toBe(1);
    expect(Math.abs(text.getCenterPoint().x - center.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(text.getCenterPoint().y - center.y)).toBeLessThanOrEqual(1);
  });

  it("chaque pas repart du départ : revenir au facteur 1 et à l'angle 0 rend l'objet", () => {
    const shape = rect("a", 100, 100, 200, 100);
    const canvas = canvasWith(shape);
    const start = pose(shape);
    const session = new PinchSession(shape, canvas.getObjects(), BOTH);

    session.step(3, 140);
    session.step(0.5, -30);
    session.step(1, 0);

    expect(pose(shape)).toEqual(start);
  });

  it("un verrou retire sa part du geste", () => {
    const turned = rect("a", 100, 100, 200, 100);
    new PinchSession(turned, canvasWith(turned).getObjects(), { scale: false, rotate: true }).step(2, 45);
    expect(pose(turned)).toMatchObject({ w: 200, h: 100, angle: 45 });

    const scaled = rect("b", 100, 100, 200, 100);
    new PinchSession(scaled, canvasWith(scaled).getObjects(), { scale: true, rotate: false }).step(2, 45);
    expect(pose(scaled)).toMatchObject({ w: 400, h: 200, angle: 0 });
  });
});

describe("deux doigts sur un container", () => {
  it("un groupe emmène son contenu : à l'échelle et tourné d'un bloc", () => {
    const group = rect("g", 100, 100, 200, 100, { container: { arrangement: "free" } } as LayoutData);
    const a = rect("a", 100, 100, 50, 50, { child: { parentId: "g" } });
    const b = rect("b", 250, 150, 50, 50, { child: { parentId: "g" } });
    const canvas = canvasWith(group, a, b);
    runLayout(canvas.getObjects());
    const start = { g: pose(group), a: pose(a), b: pose(b) };
    expect(start.g).toMatchObject({ cx: 200, cy: 150, w: 200, h: 100 });

    const session = new PinchSession(group, canvas.getObjects(), BOTH);
    session.step(2, 180);

    // Autour du centre du groupe : a (en haut à gauche) passe en bas à droite, deux fois plus loin
    expect(pose(group)).toEqual({ cx: 200, cy: 150, w: 400, h: 200, angle: 180 });
    expect(pose(a)).toEqual({ cx: 350, cy: 200, w: 100, h: 100, angle: 180 });
    expect(pose(b)).toEqual({ cx: 50, cy: 100, w: 100, h: 100, angle: 180 });

    session.step(1, 0);
    expect({ g: pose(group), a: pose(a), b: pose(b) }).toEqual(start);
  });

  it("une pile se range à sa nouvelle échelle, marges et espacement compris", () => {
    const pad = { top: 10, right: 10, bottom: 10, left: 10 };
    const stack = rect("s", 100, 100, 1, 1, { sizing: { x: "hug", y: "hug" }, container: { padding: pad, gap: 6 } });
    const a = rect("a", 0, 0, 50, 30, { child: { parentId: "s", order: 0 } });
    const b = rect("b", 0, 0, 50, 30, { child: { parentId: "s", order: 1 } });
    const canvas = canvasWith(stack, a, b);
    runLayout(canvas.getObjects());
    const start = pose(stack);

    new PinchSession(stack, canvas.getObjects(), BOTH).step(2, 0);

    expect(pose(stack)).toEqual({ ...start, w: start.w * 2, h: start.h * 2 });
    expect(pose(a)).toMatchObject({ w: 100, h: 60 });
    expect(pose(b).cy - pose(a).cy).toBe(72);
  });

  it("un enfant de pile grandit dans sa pile, qui le range", () => {
    const pad = { top: 10, right: 10, bottom: 10, left: 10 };
    const stack = rect("s", 100, 100, 1, 1, { sizing: { x: "hug", y: "hug" }, container: { padding: pad, gap: 6 } });
    const a = rect("a", 0, 0, 50, 30, { child: { parentId: "s", order: 0 } });
    const b = rect("b", 0, 0, 50, 30, { child: { parentId: "s", order: 1 } });
    const canvas = canvasWith(stack, a, b);
    runLayout(canvas.getObjects());

    new PinchSession(a, canvas.getObjects(), BOTH).step(2, 0);

    expect(pose(a)).toMatchObject({ w: 100, h: 60 });
    expect(pose(stack)).toMatchObject({ w: 120, h: 60 + 6 + 30 + 20 });
  });
});
