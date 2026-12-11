/**
 * Deux doigts sur le canvas. Fabric ne suit qu'un doigt (`mainTouchId`) : les deux se lisent
 * ici, sur les touch events du canvas, après lui. Selon l'endroit où ils se posent :
 *
 * - **sur un objet** (un doigt dessus, le second n'importe où) : il grandit avec l'écart des
 *   doigts et tourne avec eux, autour de son centre (layout/pinch-session.ts). Le glisser que
 *   le premier doigt avait commencé est abandonné. L'angle s'aimante à l'angle de départ et
 *   aux quarts de tour ; les verrous de l'objet valent comme pour ses poignées ; le geste se
 *   termine par le même `object:modified` qu'une poignée. Pas sur une sélection multiple, un
 *   texte en édition, ni quand une poignée est déjà en train d'agir ;
 * - **à vide** (ou sur un objet verrouillé) : ils demandent le zoom de la vue. Le zoom
 *   appartient à l'hôte, qui tient la réglette et ses bornes : le canvas émet `view:pinch`
 *   (`{ zoom }`, le zoom voulu), l'hôte le pose par `setUserZoom`, dans le même tour. Vue
 *   zoomée, le point de la scène pris entre les doigts reste sous eux : elle grossit autour
 *   d'eux et les suit. À l'ajustement ou en deçà, elle reste centrée sur le cadre ;
 * - **en recadrage** : l'image grossit avec leur écart, le point entre eux reste en place
 *   (CropMode#pinch).
 *
 * Tenu par `TouchManager` (touch.ts), qui lui dit ce que fait le premier doigt.
 */
import { ActiveSelection, type FabricObject, type TPointerEvent } from "#fabric";
import type { FabricEditor } from "../FabricEditor";
import { PinchSession } from "../layout/pinch-session";
import type { TouchManager } from "./touch";

/** L'aimant de l'angle (degrés) : l'angle de départ et les quarts de tour. */
export const PINCH_ANGLE_SNAP = 5;
/** En dessous, l'écart des doigts ne se lit pas (px écran) : le rapport s'emballerait. */
export const PINCH_MIN_SPREAD = 24;

/**
 * La rotation à poser pour des doigts qui ont tourné de `delta` degrés, l'objet parti de
 * `start` : aimantée à l'angle de départ (un pincement sans intention de tourner ne tourne
 * pas) et aux quarts de tour.
 */
export function snapPinchTurn(start: number, delta: number): number {
  const angle = start + delta;
  for (const stop of [start, Math.round(angle / 90) * 90]) {
    if (Math.abs(angle - stop) <= PINCH_ANGLE_SNAP) return stop - start;
  }
  return delta;
}

interface FabricCanvasInternals {
  _currentTransform?: { action?: string; actionPerformed?: boolean } | null;
  upperCanvasEl?: HTMLElement;
  fire(name: string, payload: unknown): void;
  getScenePoint(e: TPointerEvent): { x: number; y: number };
}

interface Finger { clientX: number; clientY: number }
interface Touched extends Finger { identifier: number }

/**
 * Ce que deux doigts font : un pas (`k` fois l'écart de départ, `turned` degrés tournés, `focus`
 * le point entre eux, px client), et la fin.
 */
interface PinchAction {
  step(k: number, turned: number, focus: Finger): void;
  end?(e: TouchEvent): void;
}

/** Le geste en cours. */
interface Pinch {
  action: PinchAction;
  ids: [number, number];
  /** L'écart des doigts au départ (px écran). */
  spread: number;
  /** L'angle de la ligne des doigts au pas précédent (degrés), et le total tourné depuis le départ. */
  lastAngle: number;
  turned: number;
}

const TOUCH_EVENTS = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;

const spreadOf = (a: Finger, b: Finger) => Math.max(PINCH_MIN_SPREAD, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY));
const angleOf = (a: Finger, b: Finger) => (Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) * 180) / Math.PI;
const midpoint = (a: Finger, b: Finger): Finger => ({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 });
/** Un écart d'angle ramené dans ]-180, 180] : la ligne des doigts ne saute pas d'un tour. */
const shortestTurn = (delta: number) => ((((delta + 180) % 360) + 360) % 360) - 180;

export class PinchGesture {
  private pinch: Pinch | null = null;
  private readonly surface: HTMLElement | undefined;

  constructor(private readonly editor: FabricEditor, private readonly touch: TouchManager) {
    // Après les écouteurs de Fabric, posés à la création du canvas : au second doigt, il a
    // déjà sélectionné l'objet du premier
    this.surface = this.fabricCanvas.upperCanvasEl;
    for (const name of TOUCH_EVENTS) this.surface?.addEventListener(name, this.onFingers, { passive: false });
  }

  dispose(): void {
    for (const name of TOUCH_EVENTS) this.surface?.removeEventListener(name, this.onFingers);
    this.pinch = null;
  }

  /** Deux doigts sont à l'œuvre. */
  get active(): boolean {
    return this.pinch !== null;
  }

  private get fabricCanvas(): FabricCanvasInternals {
    return this.editor.canvas.originalFabricCanvas as unknown as FabricCanvasInternals;
  }


  private readonly onFingers = (e: TouchEvent) => {
    const fingers = Array.from(e.targetTouches) as Touched[];
    if (!this.pinch) {
      if (e.type === "touchstart" && fingers.length === 2) this.beginPinch(e, fingers);
      return;
    }

    const [a, b] = this.pinch.ids.map((id) => fingers.find((finger) => finger.identifier === id));
    if (!a || !b) this.endPinch(e);
    else if (e.type === "touchmove") this.stepPinch(e, a, b);
  };

  private beginPinch(e: TouchEvent, [a, b]: Touched[]): void {
    const action = this.pinchAction(a, b);
    if (!action) return;

    e.preventDefault();
    this.touch.stopPan();
    this.pinch = { action, ids: [a.identifier, b.identifier], spread: spreadOf(a, b), lastAngle: angleOf(a, b), turned: 0 };
  }

  /** Ce que ces deux doigts vont faire, là où ils se posent — rien, s'ils n'ont pas la main. */
  private pinchAction(a: Finger, b: Finger): PinchAction | null {
    const { crop, canvas } = this.editor;
    const focus = this.scenePoint(midpoint(a, b));
    if (crop.active) {
      const zoom = crop.pinch(focus);
      return zoom && { step: (k) => zoom(k) };
    }
    // Le premier doigt vient de valider le recadrage en touchant à côté : le second ne prend rien
    if (this.touch.croppingAtDown) return null;

    const target = canvas.getActiveObject() as (FabricObject & { isEditing?: boolean }) | null;
    if (!target) return this.pinchView(focus);
    if (target instanceof ActiveSelection || target.isEditing) return null;
    // Une poignée qui agit déjà garde la main ; un glisser, ou un toucher qui n'a encore rien fait, la cède
    const transform = this.fabricCanvas._currentTransform;
    if (transform && transform.action !== "drag" && transform.actionPerformed) return null;

    const can = { scale: !target.lockScalingX && !target.lockScalingY, rotate: !target.lockRotation };
    return can.scale || can.rotate ? this.pinchObject(target, can) : this.pinchView(focus);
  }

  /**
   * Deux doigts à vide : le zoom de la vue, demandé à l'hôte depuis celui du départ. Vue zoomée,
   * `anchor` — le point de la scène pris entre les doigts — est ramené sous eux à chaque pas.
   */
  private pinchView(anchor: { x: number; y: number }): PinchAction | null {
    const { canvas } = this.editor;
    if (!canvas.isWorkspace) return null;
    const from = this.editor.userZoom;
    return {
      step: (k, _turned, focus) => {
        this.fabricCanvas.fire("view:pinch", { zoom: from * k });
        // L'hôte a posé son zoom, borné : à l'ajustement, la vue reste centrée sur le cadre
        if (this.editor.userZoom <= 1) return;
        const under = this.scenePoint(focus);
        this.editor.panView((under.x - anchor.x) * canvas.scale, (under.y - anchor.y) * canvas.scale);
      },
    };
  }

  /** Deux doigts sur un objet : il grandit et tourne (PinchSession), puis s'annonce modifié. */
  private pinchObject(target: FabricObject, can: { scale: boolean; rotate: boolean }): PinchAction {
    // Le glisser du premier doigt n'aura pas lieu : l'objet revient d'où il partait
    if (!this.editor.gestures.cancel()) this.editor.layout.abandonGesture(target);
    this.fabricCanvas._currentTransform = null;

    const session = new PinchSession(target, this.editor.canvas.getObjects(), can);
    let changed = false;
    return {
      step: (k, turned) => {
        if (!changed) {
          changed = true;
          (target as { isMoving?: boolean }).isMoving = true;
          this.editor.selection.notifyTransformStart();
        }
        session.step(k, snapPinchTurn(session.startAngle, turned));
      },
      end: (e) => {
        if (!changed) return;
        (target as { isMoving?: boolean }).isMoving = false;
        target.setCoords();
        // La même annonce qu'une poignée de coin relâchée : le layout se range, l'hôte enregistre
        this.fabricCanvas.fire("object:modified", { target, e, action: "resizing", transform: { target, action: "resizing", corner: "" } });
      },
    };
  }

  /** Un point de l'écran (px client) dans la scène. */
  private scenePoint({ clientX, clientY }: Finger): { x: number; y: number } {
    return this.fabricCanvas.getScenePoint({ clientX, clientY, target: this.surface } as unknown as TPointerEvent);
  }

  private stepPinch(e: TouchEvent, a: Finger, b: Finger): void {
    const pinch = this.pinch!;
    e.preventDefault();

    const angle = angleOf(a, b);
    pinch.turned += shortestTurn(angle - pinch.lastAngle);
    pinch.lastAngle = angle;

    pinch.action.step(spreadOf(a, b) / pinch.spread, pinch.turned, midpoint(a, b));
    this.editor.canvas.requestRenderAll();
  }

  /** Un doigt se lève : le geste est fini — le doigt qui reste ne reprend rien. */
  private endPinch(e: TouchEvent): void {
    const { action } = this.pinch!;
    this.pinch = null;
    action.end?.(e);
    this.editor.canvas.requestRenderAll();
  }
}
