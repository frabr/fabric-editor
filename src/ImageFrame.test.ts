/**
 * ImageFrame : l'identité du média voyage avec sa source (imageMeta), et un cadre sans
 * fichier (en attente) survit au tour éditeur.
 */
import { describe, it, expect } from "vitest";
import { FabricImage } from "#fabric";
import { createCanvas } from "canvas";
import { ImageFrame, type ImageFrameData } from "./ImageFrame";

const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

function image(size = 10): FabricImage {
  return new FabricImage(createCanvas(size, size) as unknown as HTMLCanvasElement);
}

function frameData(image: ImageFrameData["image"]): ImageFrameData {
  return {
    type: "ImageFrame", left: 50, top: 50, angle: 0, scaleX: 1, scaleY: 1,
    frameWidth: 120, frameHeight: 80, layerId: "bg", image,
  };
}

describe("imageMeta", () => {
  it("les clés inconnues de image font l'aller-retour, à côté de src", async () => {
    const frame = await ImageFrame.fromObject(frameData({ src: PIXEL, cropX: 0.5, cropY: 0.5, scale: 1, content_medium_id: 42 }));
    expect(frame.imageMeta).toEqual({ content_medium_id: 42 });

    const out = frame.toObject(["layerId"]);
    expect(out.image).toMatchObject({ src: PIXEL, content_medium_id: 42, cropX: 0.5, cropY: 0.5, scale: 1 });
  });

  it("les clés de la lib gagnent sur une collision", () => {
    const frame = new ImageFrame(image(), { frameWidth: 40, frameHeight: 40, imageMeta: { scale: "non", id: 1 } });
    expect(frame.toObject().image.scale).toBe(1);
    expect(frame.toObject().image.id).toBe(1);
  });

  it("une image remplacée prend les clés de la nouvelle source — jamais celles de l'ancienne", () => {
    const frame = new ImageFrame(image(), { frameWidth: 40, frameHeight: 40, imageMeta: { content_medium_id: 1 } });

    frame.replaceImage(image(20), { content_medium_id: 2 });
    expect(frame.toObject().image.content_medium_id).toBe(2);

    frame.replaceImage(image(30));
    expect(frame.toObject().image.content_medium_id).toBeUndefined();
  });
});

describe("ombre portée", () => {
  it("fait l'aller-retour (le panneau Apparence la relit depuis le document)", async () => {
    const shadow = { color: "rgba(0,0,0,0.3)", blur: 24, offsetX: 0, offsetY: 8 };
    const frame = await ImageFrame.fromObject({ ...frameData({ src: PIXEL }), shadow });

    expect(frame.shadow).toMatchObject(shadow);
    expect(frame.toObject().shadow).toMatchObject(shadow);
  });

  it("absente, elle n'est pas écrite", () => {
    const frame = new ImageFrame(image(), { frameWidth: 40, frameHeight: 40 });
    expect(frame.toObject().shadow).toBeUndefined();
  });
});

describe("cadre en attente (sans src)", () => {
  it("se charge en damier aux dimensions du cadre et se sauve sans src, identité comprise", async () => {
    const frame = await ImageFrame.fromObject(frameData({ content_medium_id: 7 }));
    expect(frame.pending).toBe(true);
    expect(frame.frameWidth).toBe(120);
    expect(frame.image.width).toBe(120);
    expect(frame.image.height).toBe(80);

    const out = frame.toObject();
    expect(out.image).toEqual({ content_medium_id: 7, cropX: 0.5, cropY: 0.5, scale: 1 });
    expect("src" in out.image).toBe(false);
  });

  it("une source de session se marque en attente : affichée, pas sauvée — jusqu'à la vraie", () => {
    const frame = new ImageFrame(image(), { frameWidth: 40, frameHeight: 40 });
    frame.markSourcePending();

    expect(frame.pending).toBe(true);
    expect("src" in frame.toObject().image).toBe(false);

    frame.replaceImage(image(), { content_medium_id: 3 });

    expect(frame.pending).toBe(false);
    expect(frame.toObject().image).toMatchObject({ content_medium_id: 3 });
  });

  it("efface son damier quand l'hôte montre l'aperçu lui-même, sans sortir de l'attente", async () => {
    const frame = await ImageFrame.fromObject(frameData({ content_medium_id: 7 }));
    const checker = frame.image.getElement();
    frame.concealPlaceholder();

    expect(frame.pending).toBe(true);
    expect(frame.image.getElement()).not.toBe(checker);
    expect(frame.image.width).toBe(120);
    expect("src" in frame.toObject().image).toBe(false);

    const real = new ImageFrame(image(), { frameWidth: 40, frameHeight: 40 });
    const element = real.image.getElement();
    real.concealPlaceholder();
    expect(real.image.getElement()).toBe(element);
  });

  it("cesse d'être en attente quand une image arrive", async () => {
    const frame = await ImageFrame.fromObject(frameData({ content_medium_id: 7 }));
    frame.replaceImage(image(), { content_medium_id: 7 });
    expect(frame.pending).toBe(false);
    expect(frame.toObject().image.src).toBeTruthy();
  });
});

describe("recadrage", () => {
  // Image 100 × 50 dans un cadre 120 × 80 : cover = 1.6 → 160 × 80, 40 px de marge en largeur
  const wide = () => new FabricImage(createCanvas(100, 50) as unknown as HTMLCanvasElement);

  it("centrée en cover par défaut, se décale et se grossit sans jamais découvrir le cadre", () => {
    const frame = new ImageFrame(wide(), { frameWidth: 120, frameHeight: 80 });
    expect(frame.crop).toEqual({ x: 0.5, y: 0.5, scale: 1 });
    expect(frame.photoRect()).toEqual({ x: -20, y: 0, w: 160, h: 80 });
    expect(frame.isCropped).toBe(false);

    frame.panCrop(100, 100);
    expect(frame.photoRect()).toEqual({ x: 0, y: 0, w: 160, h: 80 });
    expect(frame.crop.x).toBe(0);

    frame.zoomCrop(2, 0, 0);
    expect(frame.crop.scale).toBe(2);
    expect(frame.photoRect()).toEqual({ x: 0, y: 0, w: 320, h: 160 });
    expect(frame.image.scaleX).toBe(3.2);
    expect(frame.isCropped).toBe(true);

    frame.resetCrop();
    expect(frame.crop).toEqual({ x: 0.5, y: 0.5, scale: 1 });
  });

  it("l'image dans le groupe suit le recadrage (origine au centre)", () => {
    const frame = new ImageFrame(wide(), { frameWidth: 120, frameHeight: 80, crop: { x: 0, y: 0.5, scale: 1 } });
    // Calée à gauche : le centre de l'image est 20 px à droite du centre du cadre
    expect(frame.image.left).toBe(20);
    expect(frame.image.top).toBe(0);
  });

  it("un cadre qui change de taille garde la même zone", () => {
    const frame = new ImageFrame(wide(), { frameWidth: 120, frameHeight: 80, crop: { x: 0, y: 0.5, scale: 1 } });
    frame.resizeFrame(60, 80);
    expect(frame.crop.x).toBe(0);
    expect(frame.photoRect().x).toBe(0);
  });

  it("une image remplacée repart sans recadrage", () => {
    const frame = new ImageFrame(wide(), { frameWidth: 120, frameHeight: 80, crop: { x: 0, y: 0, scale: 2 } });
    frame.replaceImage(image(30));
    expect(frame.crop).toEqual({ x: 0.5, y: 0.5, scale: 1 });
  });

  it("un document d'avant (décalage en pixels) se convertit à la lecture et se sauve au nouveau format", () => {
    // Décalage +20 px = image calée à gauche (x = 0)
    const frame = new ImageFrame(wide(), { frameWidth: 120, frameHeight: 80, imageOffsetX: 20, imageOffsetY: 0 });
    expect(frame.crop).toEqual({ x: 0, y: 0.5, scale: 1 });
    expect(frame.image.left).toBe(20);

    const out = frame.toObject();
    expect(out.image).toMatchObject({ cropX: 0, cropY: 0.5, scale: 1 });
    expect("offsetX" in out.image).toBe(false);
  });

  it("un cadre en attente ne se recadre pas", async () => {
    const frame = await ImageFrame.fromObject(frameData({ content_medium_id: 7 }));
    expect(frame.croppable).toBe(false);
  });});

describe("contain : le cadre prend la forme de son image", () => {
  const sized = (w: number, h: number) => new FabricImage(createCanvas(w, h) as unknown as HTMLCanvasElement);
  // La boîte d'un logo : 260 × 92
  const logo = (img: FabricImage) => new ImageFrame(img, { frameWidth: 260, frameHeight: 92, fit: "contain" });

  it("le côté le plus long se cale sur la boîte, l'autre suit le ratio", () => {
    const square = logo(sized(50, 50));
    expect([square.frameWidth, square.frameHeight]).toEqual([92, 92]);
    expect([square.width, square.height]).toEqual([92, 92]);
    const wide = logo(sized(400, 100));
    expect([wide.frameWidth, wide.frameHeight]).toEqual([260, 65]);
    // L'image remplit le cadre, sans recadrage
    expect(wide.photoRect()).toEqual({ x: 0, y: 0, w: 260, h: 65 });
  });

  it("une autre image (remplacée, ou la valeur d'une source liée) redonne sa forme au cadre", () => {
    const frame = logo(sized(50, 50));
    frame.replaceImage(sized(300, 100));
    expect([frame.frameWidth, frame.frameHeight]).toEqual([260, 260 / 3]);
    frame.showValue(sized(100, 200));
    expect([frame.frameWidth, frame.frameHeight]).toEqual([46, 92]);
  });

  it("sans image, il occupe la boîte", async () => {
    const frame = await ImageFrame.fromObject({ ...frameData({ content_medium_id: 7 }), frameWidth: 260, frameHeight: 92, fit: "contain" });
    expect([frame.frameWidth, frame.frameHeight]).toEqual([260, 92]);
    frame.showValue(sized(50, 50));
    frame.clearSource();
    expect([frame.frameWidth, frame.frameHeight]).toEqual([260, 92]);
  });

  it("se sauve avec sa boîte, pas la taille du moment ; redimensionné, c'est la boîte qui change", async () => {
    const frame = logo(sized(50, 50));
    expect(frame.toObject()).toMatchObject({ fit: "contain", frameWidth: 260, frameHeight: 92 });
    frame.resizeFrame(130, 46);
    expect([frame.frameWidth, frame.frameHeight]).toEqual([46, 46]);
    expect(frame.toObject()).toMatchObject({ frameWidth: 130, frameHeight: 46 });

    const back = await ImageFrame.fromObject({ ...frameData({ src: PIXEL }), frameWidth: 260, frameHeight: 92, fit: "contain" });
    expect([back.frameWidth, back.frameHeight]).toEqual([92, 92]);
  });

  it("setFit : le cadre du moment devient la boîte, l'image s'y montre entière", () => {
    const frame = new ImageFrame(sized(400, 100), { frameWidth: 260, frameHeight: 92, crop: { x: 0.2, y: 0.5, scale: 2 } });
    frame.setFit("contain");
    expect([frame.frameWidth, frame.frameHeight]).toEqual([260, 65]);
    expect(frame.photoRect()).toEqual({ x: 0, y: 0, w: 260, h: 65 });
    expect(frame.toObject()).toMatchObject({ fit: "contain", frameWidth: 260, frameHeight: 92 });

    // Un autre logo se cale dans la même boîte
    frame.showValue(sized(50, 50));
    expect([frame.frameWidth, frame.frameHeight]).toEqual([92, 92]);

    // Revenu en cover, il garde la taille qu'il a
    frame.setFit("cover");
    expect(frame.toObject()).toMatchObject({ frameWidth: 92, frameHeight: 92 });
    expect(frame.toObject().fit).toBeUndefined();
  });

  it("en cover, rien ne change et le mode n'est pas écrit", () => {
    const frame = new ImageFrame(sized(50, 50), { frameWidth: 260, frameHeight: 92 });
    expect([frame.frameWidth, frame.frameHeight]).toEqual([260, 92]);
    expect(frame.toObject().fit).toBeUndefined();
  });
});
