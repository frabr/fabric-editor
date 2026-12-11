import { describe, expect, it, vi } from "vitest";
import { TouchManager, isTouch, touchEdgeDepth, touchHandleSize, TOUCH_EDGE, TOUCH_EDGE_MIN, TOUCH_HANDLE, TOUCH_HANDLE_MIN } from "./touch";

describe("touch hit areas", () => {
  it("a handle is as large as a finger on a large object", () => {
    expect(touchHandleSize(300)).toBe(TOUCH_HANDLE);
    expect(touchEdgeDepth(300)).toBe(TOUCH_EDGE);
  });

  it("on a small object, handles leave a body to grab", () => {
    expect(touchHandleSize(60)).toBe(30);
    expect(touchEdgeDepth(60)).toBe(20);
  });

  it("never below what a finger can hit", () => {
    expect(touchHandleSize(10)).toBe(TOUCH_HANDLE_MIN);
    expect(touchEdgeDepth(10)).toBe(TOUCH_EDGE_MIN);
  });
});

describe("isTouch", () => {
  it("reads touch events and touch pointer events, not the mouse", () => {
    expect(isTouch({ type: "touchstart" } as never)).toBe(true);
    expect(isTouch({ type: "pointerdown", pointerType: "touch" } as never)).toBe(true);
    expect(isTouch({ type: "mousedown" } as never)).toBe(false);
    expect(isTouch({ type: "pointerdown", pointerType: "mouse" } as never)).toBe(false);
  });
});

function setup({ userZoom = 1, cropping = false } = {}) {
  const handlers = new Map<string, (e: unknown) => void>();
  const fabricCanvas = { selection: true, _currentTransform: undefined as unknown };
  const editor = {
    canvas: { on: (name: string, fn: (e: unknown) => void) => handlers.set(name, fn), off: vi.fn(), originalFabricCanvas: fabricCanvas },
    crop: { active: cropping }, userZoom, panView: vi.fn(),
  };
  const touch = new TouchManager(editor as never);
  const fire = (name: string, type: string, extra: object = {}) => handlers.get(name)!({ e: { type }, ...extra });
  return { touch, editor, fabricCanvas, fire };
}

describe("TouchManager — no lasso under a finger", () => {
  it("a touch turns the lasso off for its gesture, then gives it back", () => {
    const { fabricCanvas, fire } = setup();

    fire("mouse:down:before", "touchstart");
    expect(fabricCanvas.selection).toBe(false);

    fire("mouse:up", "touchend");
    expect(fabricCanvas.selection).toBe(true);
  });

  it("the mouse keeps its lasso", () => {
    const { fabricCanvas, fire } = setup();

    fire("mouse:down:before", "mousedown");
    expect(fabricCanvas.selection).toBe(true);
  });

  it("gives back the state it found: a lasso already off (cropping) stays off", () => {
    const { fabricCanvas, fire } = setup();
    fabricCanvas.selection = false;

    fire("mouse:down:before", "touchstart");
    fire("mouse:up", "touchend");
    expect(fabricCanvas.selection).toBe(false);
  });
});

describe("TouchManager — panning the zoomed view", () => {
  const drag = (ctx: ReturnType<typeof setup>, target?: object) => {
    ctx.fire("mouse:down:before", "touchstart");
    ctx.fire("mouse:down", "touchstart", { target, viewportPoint: { x: 100, y: 100 } });
    ctx.fire("mouse:move", "touchmove", { viewportPoint: { x: 130, y: 90 } });
    ctx.fire("mouse:move", "touchmove", { viewportPoint: { x: 140, y: 90 } });
    ctx.fire("mouse:up", "touchend");
  };

  it("an empty drag moves the view when zoomed in", () => {
    const ctx = setup({ userZoom: 2 });
    drag(ctx);
    expect(ctx.editor.panView.mock.calls).toEqual([[30, -10], [10, 0]]);
  });

  it("not at fit zoom, not on an object, not while cropping", () => {
    for (const ctx of [setup({ userZoom: 1 }), setup({ userZoom: 2, cropping: true })]) {
      drag(ctx);
      expect(ctx.editor.panView).not.toHaveBeenCalled();
    }
    const onObject = setup({ userZoom: 2 });
    drag(onObject, {});
    expect(onObject.editor.panView).not.toHaveBeenCalled();
  });

  it("the mouse does not pan by dragging", () => {
    const ctx = setup({ userZoom: 2 });
    ctx.fire("mouse:down", "mousedown", { viewportPoint: { x: 100, y: 100 } });
    ctx.fire("mouse:move", "mousemove", { viewportPoint: { x: 130, y: 90 } });
    expect(ctx.editor.panView).not.toHaveBeenCalled();
  });
});
