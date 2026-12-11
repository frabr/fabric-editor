/**
 * Le canvas au doigt. Fabric traite déjà un toucher comme un clic ; ce module tient ce qui doit
 * changer quand le pointeur est un doigt :
 *
 * - **les zones de prise des poignées** sont plus grandes que la poignée dessinée
 *   (`touchHandleSize`, `touchEdgeDepth`, branchées dans ui/controls.ts), mais bornées par la
 *   taille de l'objet à l'écran : sur un petit objet, des zones pleines ne laisseraient plus de
 *   corps à saisir pour le déplacer ;
 * - **pas de lasso** : au doigt, un glisser à vide ne trace pas de sélection (un toucher à vide
 *   désélectionne toujours). Vue zoomée, ce glisser déplace la vue — l'équivalent de la molette ;
 * - **deux doigts** agrandissent et tournent un objet, zooment la vue ou l'image en recadrage :
 *   pinch.ts.
 *
 * À la souris, rien ne change.
 */
import type { TPointerEvent } from "#fabric";
import type { FabricEditor } from "../FabricEditor";
import { PinchGesture } from "./pinch";

/** La zone de prise d'un coin ou de la rotation, au doigt (px écran). */
export const TOUCH_HANDLE = 40;
export const TOUCH_HANDLE_MIN = 24;
/** La profondeur de la zone de prise d'un côté, au doigt (px écran). */
export const TOUCH_EDGE = 28;
export const TOUCH_EDGE_MIN = 14;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * La zone de prise d'un coin pour un objet dont le plus petit côté fait `minSide` px à l'écran :
 * deux coins opposés en couvrent chacun la moitié vers l'intérieur — au plus la moitié du côté,
 * pour qu'il reste autant de corps à saisir.
 */
export function touchHandleSize(minSide: number): number {
  return clamp(minSide / 2, TOUCH_HANDLE_MIN, TOUCH_HANDLE);
}

/** La profondeur de prise d'un côté : au plus le tiers du plus petit côté. */
export function touchEdgeDepth(minSide: number): number {
  return clamp(minSide / 3, TOUCH_EDGE_MIN, TOUCH_EDGE);
}

/** Un évènement venu d'un doigt (touch events, ou pointer events de type `touch`). */
export function isTouch(e: TPointerEvent | undefined): boolean {
  if (!e) return false;
  return e.type.startsWith("touch") || (e as PointerEvent).pointerType === "touch";
}

/** L'appareil pointe grossièrement (écran tactile sans souris) : les poignées se dessinent plus grandes. */
export function coarsePointer(): boolean {
  return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
}

interface PointerInfo { e: TPointerEvent; target?: unknown; viewportPoint?: { x: number; y: number } }

export class TouchManager {
  /** Les deux doigts (pinch.ts). */
  readonly pinch: PinchGesture;
  /** L'état du lasso avant le toucher en cours (le recadrage le coupe aussi, de son côté). */
  private lasso: boolean | null = null;
  private panFrom: { x: number; y: number } | null = null;
  private _croppingAtDown = false;

  constructor(private editor: FabricEditor) {
    const canvas = editor.canvas;
    canvas.on("mouse:down:before", this.onDownBefore);
    canvas.on("mouse:down", this.onDown);
    canvas.on("mouse:move", this.onMove);
    canvas.on("mouse:up", this.onUp);
    this.pinch = new PinchGesture(editor, this);
  }

  dispose(): void {
    const canvas = this.editor.canvas;
    canvas.off("mouse:down:before", this.onDownBefore);
    canvas.off("mouse:down", this.onDown);
    canvas.off("mouse:move", this.onMove);
    canvas.off("mouse:up", this.onUp);
    this.pinch.dispose();
  }

  /** Le premier doigt s'est posé pendant un recadrage (qu'il a pu valider en touchant à côté). */
  get croppingAtDown(): boolean {
    return this._croppingAtDown;
  }

  /** Le doigt posé ne déplacera plus la vue (deux doigts prennent la main). */
  stopPan(): void {
    this.panFrom = null;
  }

  private get fabricCanvas(): { selection: boolean; _currentTransform?: unknown } {
    return this.editor.canvas.originalFabricCanvas as unknown as { selection: boolean; _currentTransform?: unknown };
  }

  // Avant que Fabric ne décide d'ouvrir un lasso
  private readonly onDownBefore = ({ e }: PointerInfo) => {
    if (!isTouch(e) || this.lasso !== null) return;
    this._croppingAtDown = this.editor.crop.active;
    this.lasso = this.fabricCanvas.selection;
    this.fabricCanvas.selection = false;
  };

  private readonly onDown = ({ e, target, viewportPoint }: PointerInfo) => {
    if (!isTouch(e) || target || !viewportPoint) return;
    if (this.fabricCanvas._currentTransform || this.editor.crop.active || this.editor.userZoom <= 1) return;
    this.panFrom = { x: viewportPoint.x, y: viewportPoint.y };
  };

  private readonly onMove = ({ viewportPoint }: PointerInfo) => {
    if (!this.panFrom || !viewportPoint || this.pinch.active) return;
    this.editor.panView(viewportPoint.x - this.panFrom.x, viewportPoint.y - this.panFrom.y);
    this.panFrom = { x: viewportPoint.x, y: viewportPoint.y };
  };

  private readonly onUp = () => {
    this.panFrom = null;
    if (this.lasso === null) return;
    this.fabricCanvas.selection = this.lasso;
    this.lasso = null;
  };
}
