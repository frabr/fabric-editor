/**
 * Deux doigts sur un objet : il grandit et tourne en même temps, autour de son centre — une
 * forme, un texte, une image, un groupe ou une pile avec tout son contenu.
 *
 * Les deux règles sont celles des poignées, composées : la taille par `ScaleSession` (le
 * coin : jamais de `scale` posé, chaque chose absorbe le facteur, les ancêtres suivent),
 * l'angle par `rotateAbout` (la rotation rigide du sous-arbre). Chaque pas repart du début
 * du geste : le sous-arbre revient à son angle de départ, se met à l'échelle depuis son état
 * de départ, puis tourne d'un bloc — rien ne s'accumule.
 *
 * Le pivot est le centre de l'objet tel qu'il est à chaque pas : celui d'un objet libre ne
 * bouge pas, celui d'un enfant de pile est là où la pile vient de le ranger.
 */
import type { FabricObject } from "#fabric";
import { subtreeOf } from "./hierarchy";
import { rotateAbout } from "./rotation";
import { ScaleSession } from "./scale-session";

/** Ce que l'objet accepte du geste (ses verrous). */
export interface PinchAbilities {
  scale: boolean;
  rotate: boolean;
}

export class PinchSession {
  /** L'angle de l'objet au début du geste (degrés). */
  readonly startAngle: number;

  private readonly subtree: FabricObject[];
  private readonly scaling: ScaleSession | null;
  /** La rotation posée au dernier pas (degrés). */
  private turned = 0;

  constructor(readonly target: FabricObject, objects: FabricObject[], private readonly can: PinchAbilities) {
    this.startAngle = target.angle || 0;
    this.subtree = subtreeOf(objects, [target]);
    this.scaling = can.scale ? ScaleSession.begin(target, objects) : null;
  }

  /** Un pas du geste : `k` fois la taille de départ, `delta` degrés de plus que l'angle de départ. */
  step(k: number, delta: number): void {
    this.turn(-this.turned);
    this.scaling?.apply(k, this.target.getCenterPoint());
    this.turned = this.can.rotate ? delta : 0;
    this.turn(this.turned);
  }

  private turn(delta: number): void {
    if (!delta) return;
    const pivot = this.target.getCenterPoint();
    for (const obj of this.subtree) rotateAbout(obj, pivot, delta);
  }
}
