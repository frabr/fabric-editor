import { describe, expect, it, vi } from "vitest";
import { FabRect } from "../shapes/FabRect";
import { snapPinchTurn } from "./pinch";
import { TouchManager } from "./touch";

describe("snapPinchTurn", () => {
  it("a pinch that barely turns keeps the starting angle", () => {
    expect(snapPinchTurn(30, 4)).toBe(0);
    expect(snapPinchTurn(30, -5)).toBe(0);
  });

  it("holds on quarter turns", () => {
    expect(snapPinchTurn(30, 57)).toBe(60);
    expect(snapPinchTurn(0, -93)).toBe(-90);
    expect(snapPinchTurn(0, 178)).toBe(180);
  });

  it("turns freely elsewhere", () => {
    expect(snapPinchTurn(0, 37)).toBe(37);
    expect(snapPinchTurn(30, -12)).toBe(-12);
  });
});

function pinchSetup({ cropping = false, selected = true, userZoom = 1 } = {}) {
  const surface = new EventTarget();
  const target = new FabRect({ left: 100, top: 100, width: 200, height: 100, originX: "left", originY: "top", strokeWidth: 0 });
  const fabricCanvas = {
    selection: true, _currentTransform: null as unknown, upperCanvasEl: surface, fire: vi.fn(),
    getScenePoint: ({ clientX, clientY }: { clientX: number; clientY: number }) => ({ x: clientX, y: clientY }),
  };
  const cropZoom = vi.fn();
  const handlers = new Map<string, (e: unknown) => void>();
  const editor = {
    canvas: {
      on: (name: string, fn: (e: unknown) => void) => handlers.set(name, fn), off: vi.fn(),
      originalFabricCanvas: fabricCanvas, requestRenderAll: vi.fn(), isWorkspace: true, scale: 1,
      getActiveObject: () => (selected ? target : null) as unknown, getObjects: () => [target],
    },
    crop: { active: cropping, pinch: vi.fn(() => cropZoom) }, userZoom, panView: vi.fn(),
    gestures: { cancel: vi.fn(() => true) }, layout: { abandonGesture: vi.fn() },
    selection: { notifyTransformStart: vi.fn() },
  };
  const touch = new TouchManager(editor as never);
  /** Les doigts posés sur le canvas, chacun `[x, y]` ; leur rang est leur identifiant. */
  const fingers = (type: string, ...points: Array<[number, number] | null>) => {
    const targetTouches = points.flatMap((point, identifier) => (point ? [{ identifier, clientX: point[0], clientY: point[1] }] : []));
    const event = Object.assign(new Event(type, { cancelable: true }), { targetTouches });
    surface.dispatchEvent(event);
    return event;
  };
  const size = () => ({ w: Math.round(target.width), h: Math.round(target.height), angle: Math.round(target.angle) });
  const down = () => handlers.get("mouse:down:before")!({ e: { type: "touchstart" } });
  return { touch, editor, fabricCanvas, target, fingers, size, cropZoom, down };
}

describe("TouchManager — two fingers on an object", () => {
  it("spreading the fingers scales it about its center, and the gesture ends like a handle", () => {
    const { touch, editor, fabricCanvas, target, fingers, size } = pinchSetup();
    const center = target.getCenterPoint();

    fingers("touchstart", [150, 150]);
    expect(touch.pinch.active).toBe(false);
    const second = fingers("touchstart", [150, 150], [250, 150]);
    expect(touch.pinch.active).toBe(true);
    expect(second.defaultPrevented).toBe(true);
    expect(editor.gestures.cancel).toHaveBeenCalled();

    fingers("touchmove", [100, 150], [300, 150]);
    expect(size()).toEqual({ w: 400, h: 200, angle: 0 });
    expect(target.getCenterPoint()).toEqual(center);
    expect(target.isMoving).toBe(true);
    expect(editor.selection.notifyTransformStart).toHaveBeenCalledTimes(1);
    expect(fabricCanvas.fire).not.toHaveBeenCalled();

    const lift = fingers("touchend", [100, 150], null);
    expect(touch.pinch.active).toBe(false);
    expect(target.isMoving).toBe(false);
    expect(fabricCanvas.fire).toHaveBeenCalledWith("object:modified", expect.objectContaining({ target, e: lift }));

    // Le doigt qui reste ne reprend pas l'objet
    fingers("touchmove", [0, 0], null);
    expect(size()).toEqual({ w: 400, h: 200, angle: 0 });
  });

  it("turning the fingers turns it, past the starting angle's magnet", () => {
    const { target, fingers, size } = pinchSetup();
    fingers("touchstart", [100, 150], [300, 150]);

    fingers("touchmove", [100, 146], [300, 154]);
    expect(size().angle).toBe(0);

    // La ligne des doigts à 45°, même écart
    const reach = 100 * Math.SQRT1_2;
    fingers("touchmove", [200 - reach, 150 - reach], [200 + reach, 150 + reach]);
    expect(size()).toEqual({ w: 200, h: 100, angle: 45 });
    expect(Math.round(target.getCenterPoint().x)).toBe(200);
  });

  it("the object's locks hold, as for its handles", () => {
    const { target, fingers, size } = pinchSetup();
    target.set({ lockScalingX: true, lockScalingY: true });

    fingers("touchstart", [100, 150], [300, 150]);
    fingers("touchmove", [200, 0], [200, 400]);
    expect(size()).toEqual({ w: 200, h: 100, angle: 90 });
  });

  it("not while editing a text, or when a handle is already acting", () => {
    const editing = pinchSetup();
    (editing.target as { isEditing?: boolean }).isEditing = true;
    editing.fingers("touchstart", [150, 150], [250, 150]);
    expect(editing.touch.pinch.active).toBe(false);

    const handle = pinchSetup();
    handle.fabricCanvas._currentTransform = { action: "resizing", actionPerformed: true };
    handle.fingers("touchstart", [150, 150], [250, 150]);
    expect(handle.touch.pinch.active).toBe(false);
    expect(handle.editor.gestures.cancel).not.toHaveBeenCalled();
  });

  it("two fingers that do not move change nothing", () => {
    const { fabricCanvas, editor, fingers } = pinchSetup();
    fingers("touchstart", [150, 150], [250, 150]);
    fingers("touchend", [150, 150], null);

    expect(fabricCanvas.fire).not.toHaveBeenCalled();
    expect(editor.selection.notifyTransformStart).not.toHaveBeenCalled();
  });
});

describe("TouchManager — two fingers elsewhere", () => {
  it("on nothing, they ask the host for the view zoom, from the one they found", () => {
    const { fabricCanvas, editor, fingers } = pinchSetup({ selected: false, userZoom: 1.5 });

    fingers("touchstart", [150, 150], [250, 150]);
    fingers("touchmove", [100, 150], [300, 150]);
    fingers("touchmove", [175, 150], [225, 150]);
    fingers("touchend", [175, 150], null);

    expect(fabricCanvas.fire.mock.calls).toEqual([["view:pinch", { zoom: 3 }], ["view:pinch", { zoom: 0.75 }]]);
    expect(editor.gestures.cancel).not.toHaveBeenCalled();
  });

  it("zoomed, the view keeps the point taken between the fingers under them", () => {
    const { fabricCanvas, editor, fingers } = pinchSetup({ selected: false, userZoom: 2 });
    // Un hôte qui pose le zoom demandé, sur une vue à l'échelle de ce zoom
    const view = { x: 0, y: 0 };
    editor.canvas.scale = 2;
    fabricCanvas.getScenePoint = ({ clientX, clientY }) => ({ x: (clientX - view.x) / editor.canvas.scale, y: (clientY - view.y) / editor.canvas.scale });
    fabricCanvas.fire.mockImplementation((_name: string, { zoom }: { zoom: number }) => {
      editor.userZoom = zoom;
      editor.canvas.scale = zoom;
    });
    editor.panView.mockImplementation((dx: number, dy: number) => {
      view.x += dx;
      view.y += dy;
    });

    // Entre les doigts : (200, 150) à l'écran, (100, 75) dans la scène
    fingers("touchstart", [150, 150], [250, 150]);
    // Écartés du double et glissés : ce point de la scène est sous leur milieu, (220, 170)
    fingers("touchmove", [120, 170], [320, 170]);

    expect(editor.userZoom).toBe(4);
    expect(view).toEqual({ x: 220 - 100 * 4, y: 170 - 75 * 4 });
  });

  it("at the fit or below, the view stays centred on the frame", () => {
    const { fabricCanvas, editor, fingers } = pinchSetup({ selected: false, userZoom: 1.5 });
    fabricCanvas.fire.mockImplementation((_name: string, { zoom }: { zoom: number }) => {
      editor.userZoom = zoom;
    });

    fingers("touchstart", [150, 150], [250, 150]);
    fingers("touchmove", [175, 170], [225, 170]);

    expect(editor.userZoom).toBe(0.75);
    expect(editor.panView).not.toHaveBeenCalled();
  });

  it("on a locked object too: it cannot take them", () => {
    const { fabricCanvas, target, fingers, size } = pinchSetup();
    target.set({ lockScalingX: true, lockScalingY: true, lockRotation: true });

    fingers("touchstart", [150, 150], [250, 150]);
    fingers("touchmove", [100, 150], [300, 150]);

    expect(fabricCanvas.fire).toHaveBeenCalledWith("view:pinch", { zoom: 2 });
    expect(size()).toEqual({ w: 200, h: 100, angle: 0 });
  });

  it("while cropping, they zoom the photo about the point between them", () => {
    const { editor, cropZoom, fabricCanvas, fingers, size } = pinchSetup({ cropping: true });

    fingers("touchstart", [150, 100], [250, 200]);
    expect(editor.crop.pinch).toHaveBeenCalledWith({ x: 200, y: 150 });

    fingers("touchmove", [100, 50], [300, 250]);
    expect(cropZoom).toHaveBeenCalledWith(2);
    expect(fabricCanvas.fire).not.toHaveBeenCalled();
    expect(size()).toEqual({ w: 200, h: 100, angle: 0 });
  });

  it("a first finger that just closed the crop leaves nothing to the second", () => {
    const ctx = pinchSetup({ cropping: true });
    ctx.down();
    ctx.editor.crop.active = false;

    ctx.fingers("touchstart", [150, 150], [250, 150]);
    expect(ctx.touch.pinch.active).toBe(false);
  });
});
