import * as _fabric from '#fabric';
import { Canvas, FabricObject, TPointerEvent, Textbox, Group, FabricImage, StaticCanvas, Pattern, Rect as Rect$1, TOptions, RectProps, Circle, CircleProps, Path, PathProps, TFiller, TMat2D } from '#fabric';
import * as fabric from 'fabric';

/**
 * DesignCanvas — wraps a Fabric Canvas to separate design size from display size.
 *
 * `width` and `height` always return the logical design dimensions.
 * The underlying Fabric Canvas buffer may be a different size (after fitToSize).
 *
 * Access the raw Fabric Canvas via `originalFabricCanvas` — the verbose name
 * is intentional: prefer using delegation methods when possible.
 */

/**
 * Plan de travail : le canvas remplit son panneau, le cadre du document — (0,0)–(w,h)
 * en coordonnées du document — y est centré par la vue. Hors cadre, les objets restent
 * visibles et manipulables sous un voile ; le cadre se lit par un liseré.
 *
 * Le repère ne change pas (origine = coin haut-gauche du cadre) : seule la vue change,
 * rien n'est sauvegardé. Plan : apibots docs/plans/workspace-viewport.md.
 */
interface WorkspaceOptions {
    /** Espace minimal entre le cadre et le bord du panneau, à zoom 1 (px écran). */
    margin?: number;
    /** Fond du plan de travail, hors cadre (le fond du damier). */
    color?: string;
    /** Opacité du voile sur ce qui dépasse du cadre (1 : le hors-cadre est masqué). */
    veilOpacity?: number;
    /**
     * Plan de travail en damier (défaut) ou uni (`color`). Le damier est celui du cadre
     * transparent côté hôte : à la même taille et aux mêmes couleurs, une zone vide hors
     * cadre ne se distingue pas de l'intérieur — seuls les objets qui débordent sont voilés.
     */
    veil?: "checker" | "solid";
    /** Cases foncées du damier, posées sur `color` (une sur deux : haut-droite, bas-gauche). */
    checkerColor?: string;
    /** Côté d'une case du damier (px écran). */
    checkerSize?: number;
    /** Couleur du liseré du cadre (celle des guides de l'éditeur). */
    frameColor?: string;
}
/** Le cadre du document à l'écran, en px CSS relatifs à l'élément canvas. */
interface FrameRect {
    left: number;
    top: number;
    width: number;
    height: number;
}
declare class DesignCanvas {
    readonly originalFabricCanvas: Canvas;
    private _width;
    private _height;
    private _scale;
    private _frame;
    private _workspace;
    private _pan;
    private _lastFit;
    /** Dimensions logiques de l'espace design (mutables : le format se décide, cf. resizeDesign). */
    get width(): number;
    get height(): number;
    /**
     * Redimensionne l'espace design : le contenu reste en place, seul le cadre change —
     * l'appelant refait un fitToSize pour recalculer l'affichage.
     */
    resizeDesign(width: number, height: number): void;
    constructor(canvasElement: HTMLCanvasElement, opts: {
        width: number;
        height: number;
    } & Record<string, any>);
    /** Current viewport scale factor (set by fitToSize). */
    get scale(): number;
    /** Le cadre du document à l'écran (px CSS, relatifs à l'élément canvas). */
    get frameRect(): FrameRect;
    /** Le fond du plan de travail (sa couleur unie), ou null hors plan de travail. */
    get workspaceColor(): string | null;
    get isWorkspace(): boolean;
    /**
     * Passe en plan de travail : le rendu peint le fond du plan de travail sous les objets,
     * puis le voile et le liseré par-dessus. L'intérieur du cadre reste transparent (sauf
     * couleur de fond du document) : ce qui est posé SOUS le canvas (iframe vidéo, fonds
     * HTML, damier) s'y voit. Les exports (autre contexte de dessin) n'ont ni fond de plan
     * de travail ni voile.
     */
    enableWorkspace(options?: WorkspaceOptions): void;
    /**
     * Plan de travail : le canvas prend toute la taille du panneau, le cadre y est centré
     * (marge à zoom 1), décalé du déplacement en cours. Returns the computed scale.
     */
    fitWorkspace(containerW: number, containerH: number, userZoom?: number): number;
    /** Déplace la vue (px écran). */
    panBy(dx: number, dy: number): void;
    resetPan(): void;
    /**
     * Le cadre seul, à la résolution du document (multiplier 1 = taille du document),
     * quelle que soit la vue — sans plan de travail ni voile.
     */
    toFrameDataURL(opts?: {
        format?: "png" | "jpeg";
        quality?: number;
        multiplier?: number;
    }): string;
    /** Centre un objet dans le cadre du document (pas dans le canvas). */
    centerObject(obj: FabricObject): void;
    /** Fond du plan de travail hors cadre ; couleur de fond du document dans le cadre. */
    private _paintWorkspace;
    private _checker;
    /** Le damier du voile, en px écran (indépendant du zoom) — construit une fois par couleurs. */
    private _checkerPattern;
    /**
     * Peint tout le canvas sauf le cadre — en damier calé sur le coin du cadre (le
     * quadrillage continue celui du cadre de part et d'autre du liseré), ou uni.
     */
    private _fillOutsideFrame;
    /** Voile sur ce qui dépasse du cadre, puis le liseré (1px écran, quel que soit le zoom). */
    private _paintVeil;
    /**
     * Resize the canvas buffer to fit a container and scale content
     * via Fabric's viewportTransform. Returns the computed scale.
     */
    fitToSize(containerW: number, containerH: number, userZoom?: number): number;
    /**
     * Shift the active drag's grab offset by (dx, dy).
     *
     * During a drag, Fabric places the object at `cursor + offset`.
     * Adjusting the offset "teleports" the object without breaking
     * the drag delta calculation.
     */
    adjustGrabOffset(dx: number, dy: number): void;
    getObjects(): FabricObject[];
    add(...objects: FabricObject[]): void;
    insertAt(index: number, ...objects: FabricObject[]): void;
    remove(...objects: FabricObject[]): void;
    renderAll(): void;
    requestRenderAll(): void;
    on(eventName: string, handler: (...args: any[]) => void): void;
    off(eventName: string, handler?: (...args: any[]) => void): void;
    getActiveObject(): FabricObject | null;
    setActiveObject(obj: FabricObject): void;
    discardActiveObject(): void;
    getScenePoint(e: TPointerEvent): {
        x: number;
        y: number;
    };
    setDimensions(dims: {
        width: number;
        height: number;
    }): void;
    bringObjectForward(obj: FabricObject, intersecting?: boolean): void;
    sendObjectBackwards(obj: FabricObject): void;
    moveObjectTo(obj: FabricObject, index: number): void;
    getZoom(): number;
    setZoom(zoom: number): void;
    toDataURL(opts?: any): string;
    clear(): void;
    dispose(): void;
    set backgroundColor(color: string);
    get backgroundColor(): string;
    set renderOnAddRemove(value: boolean);
    get renderOnAddRemove(): boolean;
}

/**
 * Layout system types — Flexbox model backed by Yoga.
 *
 * Every participating Fabric object carries a single `layout: LayoutData`
 * property with independent, optional blocks:
 *
 * - `sizing`: how the object sizes itself, per axis — shared by containers
 *   and texts (a text's "content" is its text, a container's is its children)
 * - `container`: present when the object has children (is a parent)
 * - `child`: present when the object is inside another container
 * - `overflow`: what a text does when its box is smaller than its content
 *
 * Container and child can coexist — a nested container is both.
 *
 * Outside a container, objects are positioned absolutely by Fabric.
 * Inside a container, objects follow Flexbox rules (Yoga engine).
 */
/**
 * Size mode per axis:
 * - "hug": the object adapts to its content (text, or children)
 * - "fixed": the object keeps its size, content must adapt (wrap/shrink/clip)
 */
type SizeMode = "hug" | "fixed";
/** "How I size myself" — on containers and texts. */
interface SizingData {
    x: SizeMode;
    y: SizeMode;
    /**
     * Floor set by the resize handles on a "hug" axis: the object is
     * `max(content, minSize)`. Ignored on a "fixed" axis.
     */
    minSize?: {
        w: number;
        h: number;
    };
}
/**
 * What a text does when its box is smaller than its content (fixed height,
 * or a height constrained by its container):
 * - "shrink": font size goes down (to MIN_FONT_SIZE) until it fits
 * - "clip": the text is cut at the box edge
 * - "visible": the text overflows the box
 */
type TextOverflow = "shrink" | "clip" | "visible";
/** Cross-axis alignment for a single child (maps to Yoga alignSelf). */
type AlignSelf = "auto" | "stretch" | "flex-start" | "flex-end" | "center";
/** Main-axis distribution (maps to Yoga justifyContent). */
type JustifyContent = "flex-start" | "flex-end" | "center" | "space-between" | "space-around";
/** Cross-axis alignment for all children (maps to Yoga alignItems). */
type AlignItems = "stretch" | "flex-start" | "flex-end" | "center";
/** Flex direction (maps to Yoga flexDirection). */
type FlexDirection = "column" | "row";
/**
 * How a container places its children:
 * - "stack": Flexbox (Yoga) — direction, gap, alignment (default)
 * - "free": children keep the place they were put at; the container's box
 *   follows them (their union, plus the padding) — a group
 */
type Arrangement = "stack" | "free";
/** "I am a parent" — present when the object has children. */
interface ContainerData {
    /** How the children are placed (default: "stack"). */
    arrangement?: Arrangement;
    /**
     * "group": the container was created by grouping (⌘G) — a carrier with nothing of
     * its own, removed when its children are ungrouped.
     */
    origin?: "group";
    /** Flex direction: column (vertical, default) or row (horizontal). */
    flexDirection?: FlexDirection;
    /** Gap between children in the main axis direction (pixels). */
    gap?: number;
    /** Padding between container edges and children. */
    padding?: {
        top: number;
        right: number;
        bottom: number;
        left: number;
    };
    /** Cross-axis alignment for children (default: "flex-start"). */
    alignItems?: AlignItems;
    /** Main-axis distribution (default: "flex-start"). */
    justifyContent?: JustifyContent;
}
/** "I am a child" — present when the object is inside a container. */
interface ChildData {
    parentId: string;
    /** Override the container's alignItems for this child. */
    alignSelf?: AlignSelf;
    /** How much this child grows to fill remaining space (default: 0). */
    flexGrow?: number;
    /** Position in the flex flow (lower = earlier). Children without order go by insertion order. */
    order?: number;
}
/** The `layout` property on any participating Fabric object. */
interface LayoutData {
    sizing?: SizingData;
    container?: ContainerData;
    child?: ChildData;
    /** Texts only (default "shrink"). */
    overflow?: TextOverflow;
}
/** Resolved child: a Fabric object paired with its ChildData. */
interface ResolvedChild {
    obj: _fabric.FabricObject;
    cl: ChildData;
}
/** Minimum padding between a child and its container edges. */
declare const MIN_PAD = 8;

/**
 * Boîte d'un texte : fonction pure de son mode de taille, de la contrainte que lui
 * donne son container (le temps d'une passe), de son overflow et d'une mesure.
 *
 * Aucun état : CustomTextbox fournit la mesure (Fabric) et applique le résultat.
 */

/**
 * Ce que le container donne au texte pour une passe de layout — jamais conservé.
 * - `maxW` : largeur disponible, que le texte ne dépasse pas (il wrappe)
 * - `w` / `h` : taille exacte calculée par Yoga (stretch, flexGrow, flexShrink)
 */
interface TextConstraint {
    maxW?: number;
    w?: number;
    h?: number;
}

/**
 * Textbox de l'éditeur : un objet de layout comme les autres.
 *
 * Il porte les mêmes modes de taille que les containers (`layout.sizing`), son
 * « contenu » étant son texte :
 * - largeur `hug` : une ligne, la boîte suit le texte ; `fixed` : wrap à la largeur ;
 *   dans les deux cas, jamais plus large que la place que donne le container (le
 *   container pousse la largeur fixe, qui reste acquise) ;
 * - hauteur `hug` : la boîte suit le texte, avec un plancher `minSize.h` posé par les
 *   poignées ; `fixed` : la boîte garde sa hauteur et `layout.overflow` décide
 *   (réduire la police, couper, déborder).
 *
 * La boîte est calculée par `resolveTextBox` (layout/text-box.ts) ; le texte ne fait
 * que fournir la mesure et appliquer le résultat.
 *
 * Contrainte du container : un seul écrivain, le moteur de layout (`layoutWith`, à
 * chaque passe). Fabric recalcule aussi le texte de lui-même, hors de toute passe et
 * sans événement pour relancer le layout (sortie d'édition, rendu après un changement
 * de styles) : ce recalcul reprend la dernière contrainte reçue. Un enfant jamais mis
 * en page (document tout juste chargé) s'affiche tel que sauvegardé ; un texte hors
 * container ignore toute contrainte.
 *
 * Les poignées ne déforment jamais (jamais de scale) : un bord change la boîte, un coin
 * agrandit le texte avec elle, proportions gardées — la police absorbe le facteur
 * (`scaleText`, layout/text.ts), comme pour tout agrandissement proportionnel d'un texte.
 *
 * `fontSize` est la taille effective (celle qui est rendue et sauvegardée, pour qu'un
 * document s'affiche juste sans relayout) ; `fontSizeIntent` est la taille voulue par
 * l'utilisateur, d'où repart l'autofit à chaque calcul.
 *
 * Un texte à personnaliser (binding `text` de scope `user`, cf. userTexts) se dessine avec son
 * liseré tant qu'il est en attente, et se règle à la première frappe de l'utilisateur final.
 *
 * Hérite de Textbox (et non IText) pour le line-wrapping natif. Place aussi le textarea
 * caché dans le container du canvas, pour le focus dans les modales (`showModal()`
 * piège le focus hors du dialog).
 */
type WordEntry = {
    word: string[];
    width: number;
    _isChunk?: boolean;
};
type GraphemeData = {
    largestWordWidth: number;
    wordsData: WordEntry[][];
};
declare class CustomTextbox extends Textbox {
    static customProperties: string[];
    /** Taille de police voulue — l'effective (`fontSize`) peut être réduite par l'autofit. */
    fontSizeIntent: number;
    /**
     * Le texte est encore l'exemple posé à sa création (« Tapez votre texte ici ») : personne
     * n'a tapé dedans. L'hôte s'en sert pour qu'une variable insérée REMPLACE l'exemple au
     * lieu de s'y ajouter. Levé à la première frappe qui change le texte, ou par
     * `setTextContent` — jamais au simple focus. Sérialisé avec le calque.
     */
    placeholder?: boolean;
    /** Le contenu dépasse la boîte (overflow clip / visible). */
    _overflowing?: boolean;
    /** Dernière contrainte reçue du container (absente : jamais mis en page). */
    _constraint?: TextConstraint;
    constructor(text: string, options?: Record<string, unknown>);
    /**
     * La police d'emojis en repli de celle du texte (emoji.ts) : un emoji se mesure et se dessine
     * avec la même police dans l'éditeur et au rendu. Sans police déclarée par l'hôte, ou tant
     * qu'elle n'est pas chargée, la déclaration de Fabric est inchangée.
     */
    _getFontDeclaration(...args: Parameters<Textbox["_getFontDeclaration"]>): string;
    /**
     * Sans bloc `sizing` (le temps de la construction, avant _ensureSizing), la boîte
     * stockée fait foi : largeur fixe.
     */
    get sizing(): SizingData;
    get textOverflow(): TextOverflow;
    /** Remplace le bloc `sizing` (nouvel objet `layout`, jamais muté en place). */
    setSizing(sizing: SizingData): void;
    setTextOverflow(overflow: TextOverflow): void;
    /**
     * Largeur naturelle à la police courante : la plus longue ligne, sans wrap. Mesurée d'un
     * bloc, une ligne peut être un peu plus étroite que la somme de ses mots, que mesure le
     * retour à la ligne (crénage d'une police comme Garet) : wrappé à cette largeur exacte, le
     * texte se couperait. On élargit donc jusqu'à ce qu'il tienne sur ses lignes dures.
     */
    naturalWidth(): number;
    /**
     * Largeur minimale du texte : son graphème le plus large. Un mot trop long se découpe
     * (break-word, `getGraphemeDataForRender`), donc rien n'arrête une poignée avant la
     * lettre — le même plancher que Fabric impose de lui-même (`dynamicMinWidth`) une fois
     * le texte wrappé à cette largeur. Mesuré en wrappant à 1 px, puis la boîte est remise
     * telle quelle.
     */
    minContentWidth(): number;
    /**
     * Les plages atomiques du texte (les variables d'un texte lié, posées par l'hôte), en
     * index plats de graphèmes sans les retours à la ligne — la convention des styles
     * sérialisés. Non sérialisé : l'hôte les recalcule à l'affichage et pendant l'édition.
     * Le curseur les saute, une suppression les emporte entières, une plage s'étend à leurs
     * bornes ; une pastille les montre (`drawTokenPills`).
     */
    tokenSpans?: [number, number][];
    /** La sélection d'avant le dernier mouvement : dit dans quel sens on traverse un token. */
    private _lastSelection;
    /** Les plages atomiques en index de `_text` (graphèmes, retours à la ligne compris). */
    atomicSpans(): [number, number][];
    /** Toute sélection passe ici avant d'être annoncée : elle se cale sur les tokens. */
    _fireSelectionChanged(): void;
    /**
     * Un curseur dans un token en sort : d'un pas (flèche), de l'autre côté ; sinon (clic) à
     * la borne la plus proche. Une plage s'étend aux bornes des tokens qu'elle coupe.
     */
    private _snapSelectionToTokens;
    /**
     * Retour arrière juste après un token, ou Suppr juste avant : le token est d'abord
     * sélectionné (textarea compris), puis la suppression native l'emporte entier — on ne
     * touche jamais au flux de saisie de Fabric.
     */
    onKeyDown(e: KeyboardEvent): void;
    /**
     * Une frappe (ou un collage) qui change le texte : ce n'est plus l'exemple — et un texte à
     * personnaliser l'est, sauf sous la main de son auteur, qui en écrit l'exemple.
     */
    onInput(e: Event): void;
    /** Fabric efface la zone du texte sur le calque du dessus à chaque clignotement du
     *  curseur : les pastilles du texte en édition sont repeintes avec lui. */
    renderCursorOrSelection(): void;
    /**
     * Une pastille derrière chaque token (couleur d'édition de l'hôte), sur le calque du
     * dessus : un repère d'édition, jamais exporté. `ctx` est en coordonnées écran.
     */
    drawTokenPills(ctx: CanvasRenderingContext2D): void;
    /**
     * Les rectangles d'un token, un par ligne affichée (un token peut wrapper) : la boîte des
     * glyphes, celle du fond de texte natif de Fabric — depuis le haut de la ligne, sur la
     * hauteur de police (`getHeightOfLine / lineHeight`) ; l'interligne, en dessous, reste hors
     * de la pastille.
     */
    private _tokenBoxes;
    /**
     * Pas de glisser-déposer du texte sélectionné (Fabric) : presser sur une plage sélectionnée
     * et tirer re-sélectionne, comme dans un champ de texte — le glisser-déposer emportait le
     * texte quand on voulait étendre la sélection.
     */
    initBehavior(): void;
    /**
     * Une passe de layout : calcule la boîte sous la contrainte du container et la
     * retient. `null` : le texte a quitté son container.
     */
    layoutWith(constraint: TextConstraint | null): void;
    /** Recalcul (Fabric, ou layoutWith) sous la contrainte courante. */
    initDimensions(): void;
    private _applyBox;
    /**
     * Mesure via Fabric (mute l'objet ; _applyBox pose l'état final ensuite). Méthode et
     * non champ : Fabric mesure déjà pendant le super() du constructeur.
     */
    private _measure;
    /** Wrap à `width` puis mesure (la largeur peut grandir au mot le plus long). */
    private _wrapAt;
    /** Toute nouvelle `fontSize` posée via set() est une intention de l'utilisateur. */
    _set(key: string, value: any): this;
    /** Le texte, puis le liseré d'un texte à personnaliser encore en attente. */
    _render(ctx: CanvasRenderingContext2D): void;
    /** overflow "clip" : le texte est coupé au bord de sa boîte. */
    private _renderClipped;
    /** Le liseré suit l'état : poser ou régler le binding ne salit pas le cache aux yeux de
     *  Fabric, c'est le passage en attente (ou sa fin) qui le fait. */
    isCacheDirty(skipCanvas?: boolean): boolean;
    private _wasUserText?;
    /**
     * Bord gauche/droit : la largeur passe en fixe et prend la valeur tirée.
     * Bord haut/bas : en hauteur contenu, pose le plancher `minSize.h` ; en hauteur fixe,
     * change la hauteur.
     */
    handleEdgeResize(transform: any, x: number, y: number): boolean;
    /**
     * Coin : le texte et sa boîte grandissent ensemble, proportions gardées, le coin opposé
     * immobile. Le facteur est celui de toute poignée de coin (cornerScaleFactor), appliqué
     * depuis l'état du début du geste : les modes de taille ne changent pas, la police
     * absorbe tout.
     */
    handleCornerResize(transform: any, x: number, y: number): boolean;
    /** Le geste de coin en cours (un par objet `transform` de Fabric). */
    private _cornerStart?;
    /**
     * Taille programmatique (`setShapeSize`, comme une forme) : le facteur uniforme — la
     * moyenne des deux axes — passe dans la police, jamais dans un scale.
     */
    setSize(w: number, h: number): void;
    /** Placé par une pile — un groupe (container libre) laisse ses enfants à leur propre taille. */
    private _isChild;
    private _withAnchor;
    private _resizeWidth;
    private _resizeHeight;
    /**
     * Un texte étiré (scaleX/scaleY) est ramené à scale 1 : le scale passe dans la
     * largeur et la police (`scaleText`). Exact pour un scale uniforme ; un étirement non
     * uniforme est perdu (les glyphes reprennent leurs proportions, la largeur garde son
     * propre facteur).
     */
    private _bakeLegacyScale;
    /**
     * Un texte sans `layout.sizing` (nouveau, ou document d'avant les modes de taille)
     * reçoit un mode explicite :
     * - nouveau texte, ou enfant de container (sa largeur était dictée par le container) :
     *   largeur contenu ;
     * - sinon : largeur contenu si la boîte épouse le texte sur une ligne, fixe sinon
     *   (texte qui wrappe, ou boîte élargie pour un alignement).
     */
    private _ensureSizing;
    /**
     * overflow-wrap: break-word — pré-découpe les mots trop longs
     * en chunks et les marque pour que _wrapLine ne mette pas
     * d'espace entre eux.
     */
    getGraphemeDataForRender(lines: string[]): GraphemeData;
    /**
     * Copie fidèle de Textbox._wrapLine, sauf :
     * - pas d'espace (infix) entre les chunks d'un même mot (_isChunk)
     * - pas d'incrément d'offset pour l'espace entre chunks
     */
    _wrapLine(lineIndex: number, desiredWidth: number, { largestWordWidth, wordsData }: GraphemeData, reservedSpace?: number): string[][];
    /**
     * Fix curseur : missingNewlineOffset retourne toujours 1 en mode
     * non-splitByGrapheme car Fabric suppose que chaque wrap mange un
     * espace. Pour les coupures mid-word, il n'y a pas d'espace → 0.
     */
    missingNewlineOffset(lineIndex: number, skipWrapping?: boolean): 0 | 1;
    /**
     * Override pour ajouter le textarea au canvas container
     * au lieu du body (comportement par défaut de Fabric.js).
     */
    initHiddenTextarea(): void;
    /**
     * Override de la méthode de positionnement du textarea caché.
     * On force la position à (0, 0) pour éviter les problèmes de layout
     * quand le textarea est dans le canvas container.
     */
    _calcTextareaPosition(): {
        left: string;
        top: string;
        fontSize: string;
        charHeight: number;
    };
}

/**
 * Modes de verrouillage pour les calques
 * - free: libre (défaut) - peut bouger et changer le contenu
 * - position: position verrouillée, contenu modifiable
 * - full: position ET contenu verrouillés
 */
type LockMode$1 = "free" | "position" | "full";
/**
 * Récupère le mode de verrouillage d'un objet
 */
declare function getLockMode(obj: FabricObject): LockMode$1;
/**
 * Retourne le prochain mode dans le cycle free -> position -> full -> free
 */
declare function getNextLockMode(currentMode: LockMode$1): LockMode$1;
/**
 * Applique un mode de verrouillage à un objet Fabric
 *
 * - free: contrôles actifs, peut bouger et changer le contenu/style
 * - position: pas de contrôles, ne peut pas bouger, mais peut changer le contenu (texte éditable, pas le style)
 * - full: pas de contrôles, ne peut ni bouger ni changer le contenu
 *
 * Un texte à personnaliser (userTexts) reste éditable quel que soit son verrou : l'auteur l'a
 * confié à l'utilisateur final, le verrou garde sa place et son style.
 */
declare function applyLockMode(obj: FabricObject, mode: LockMode$1): void;
/**
 * Vérifie si le style (police, couleur) d'un objet est verrouillé
 * Le style n'est modifiable qu'en mode free
 */
declare function isStyleLocked(obj: FabricObject): boolean;
/**
 * Vérifie si le contenu d'un objet est verrouillé (mode full)
 */
declare function isContentLocked(obj: FabricObject): boolean;
/**
 * Vérifie si la position d'un objet est verrouillée (mode position ou full)
 */
declare function isPositionLocked(obj: FabricObject): boolean;

/**
 * Les bindings du dialecte template (apibots, plan media-template-generators §4) : un calque
 * peut porter `bindings` — { champ: { expr, scope, resolved } } — et le champ stocké reste
 * une valeur plate (le sample), donc le canvas rend le calque tel quel. L'éditeur, lui, doit
 * SAVOIR qu'un champ est lié :
 *
 * - la donnée voyage avec le calque (sérialisation/désérialisation, comme layerId) ;
 * - un texte lié s'édite dans sa textbox, valeurs affichées : l'hôte reporte les frappes dans
 *   l'expression et pose ses variables comme plages atomiques (`tokenSpans`, CustomTextbox) ;
 * - le lien se voit : un badge au coin du cadre (survol, sélection), dans la couleur d'édition
 *   (guideColor), et un liseré permanent sur les médias dynamiques.
 */
/** `media` : ce qu'une image liée désigne — le rang d'une photo du sujet, `"each"`, le nom
 *  d'une image du lecteur (cf. imageSlots), ou `"draw"` : une image que l'hôte tire, parmi
 *  `candidates` (ses nœuds de média, opaques ici) quand le binding en porte, parmi les images
 *  du sujet sinon. `key` : la liste d'images du sujet que la référence lit, quand il en a
 *  plusieurs (absente : sa liste par défaut). `hint` : la consigne d'une image à fournir
 *  (scope `user`, cf. userSlots). Un `text` de scope `user` est un texte à personnaliser
 *  (userTexts). */
type BindingSpec = {
    expr?: string;
    scope?: string;
    resolved?: boolean;
    hint?: string;
    media?: number | string;
    key?: string;
    candidates?: unknown[];
};
/** `media` d'une image tirée, parmi les candidates du binding ou parmi les images du sujet. */
declare const DRAW_MEDIA = "draw";
type Bindings = Record<string, BindingSpec>;
declare function pendingBindings(obj: FabricObject): Bindings;
declare function hasPendingBindings(obj: FabricObject): boolean;
/**
 * Pose un texte par programme et REMET LA MISE EN PAGE À JOUR : un `set("text", …)` nu ne
 * remesure pas l'objet et n'émet pas l'événement `changed` que les sessions de layout
 * écoutent — le conteneur (hug) garderait son ancienne taille alors que le texte a grandi.
 * C'est le verbe qu'utilise l'aperçu live d'une expression liée (apibots, §9).
 */
declare function setTextContent(obj: FabricObject, text: string): void;
/**
 * Le badge de liaison (cf. ui/badges : sous les poignées, avec le cadre) : il nomme les
 * tokens liés ($NOM), les images liées (`media 3`, `avatar`), les images à fournir et les
 * textes à personnaliser du calque.
 */
declare function bindingBadgeLabel(obj: FabricObject, labels?: BindingLabels): string | null;
/** Peint le badge de liaison d'un calque (la couche des badges le fait pour l'éditeur). */
declare function drawBindingBadge(ctx: CanvasRenderingContext2D, obj: FabricObject, color: string, labels?: BindingLabels): void;
/** Les mots des badges d'un calque lié — l'hôte passe ses traductions
 *  (`EditorConfig.userSlotLabel`, `userTextLabel`, `mediaLabels`). */
interface BindingLabels {
    userSlot?: string;
    userText?: string;
    media?: MediaLabels;
}
/** Les mots d'une image tirée, à traduire par l'hôte : `draw` pour un tirage parmi les images
 *  du sujet (`%{list}` : la liste lue), `drawAmong` pour un tirage parmi les candidates du
 *  binding (`%{count}` : leur nombre). */
interface MediaLabels {
    draw?: string;
    drawAmong?: string;
}
/** Le nom d'une image liée : `media 3`, `media i` (l'itération), `media au hasard` (une image
 *  tirée parmi celles du sujet), `1 parmi 7` (tirée parmi les candidates du binding), ou le
 *  nom de l'image du lecteur (`avatar`). Une référence qui dit sa liste (`key`) la nomme à la
 *  place de `media` : `galerie 3`. C'est ce que le badge et la timeline de l'hôte affichent ;
 *  les mots d'un tirage sont ceux de l'hôte (`labels`), le français à défaut. */
declare function mediaLabel(spec: BindingSpec, labels?: MediaLabels): string;

/**
 * La pile qui place `obj`, s'il est dans une pile (pas dans un groupe) : sa place est
 * celle que la pile lui donne — il ne se déplace, ne s'aligne ni ne change de plan seul.
 */
declare function stackParentOf(obj: FabricObject, objects?: FabricObject<Partial<fabric.FabricObjectProps>, fabric.SerializedObjectProps, fabric.ObjectEvents>[]): FabricObject | undefined;

/**
 * Layout reconciliation — Flexbox model backed by Yoga.
 *
 * Takes the declared layout state (container/child relationships, size modes,
 * margins, flex props) and resolves concrete positions and dimensions.
 * Idempotent: running it twice on the same state produces the same result.
 *
 * Supports two size modes per axis (`layout.sizing`):
 * - "hug": container adapts to content (bottom-up), floored by `minSize`
 * - "fixed": container keeps its size, content adapts
 *
 * The container only gives room: a text child receives the box Yoga computed
 * and decides itself what to do with it (wrap, autofit, clip — see
 * CustomTextbox). The container never touches a text's font size.
 *
 * One pass per root container: its whole subtree is one Yoga tree (see
 * yoga-engine), so a nested container's hug axis is fit-content — constrained
 * by the room above it, sized by the content below it — in the same pass.
 * Single pass, deterministic, no solver.
 *
 * A free container (a group, `arrangement: "free"`) has no Yoga pass: its children
 * keep their place and its box follows them (see free.ts). Its child containers are
 * laid out as roots; inside a stack, a group is a rigid block (see yoga-engine).
 *
 * Note: user-initiated resize is handled by StackResizeSession / ScaleSession, not here.
 * This module only handles programmatic relayout (content changes, mode
 * changes, move, etc.).
 */

/**
 * Run the layout pass on the given set of objects.
 * Objects are mutated in-place. This is for programmatic relayout only
 * (content changes, mode/margin/anchor changes, move).
 */
declare function runLayout(objects: FabricObject[]): void;

/**
 * StackResizeSession — one user-initiated resize of a stack container by an edge handle
 * (a corner scales the whole thing instead: see scale-session).
 *
 * Created by the LayoutManager on the first `object:resizing` event,
 * fed with each subsequent frame, and dropped on `object:modified`.
 *
 * Separates the user's resize intent (which axis, what size) from
 * the programmatic layout reconciliation that runs on every frame.
 */

/**
 * Handle rules (same as texts, see CustomTextbox):
 * - dragging a left/right edge fixes the width (hug → fixed);
 * - dragging a top/bottom edge on a hug height sets the floor `minSize.h`
 *   (the mode doesn't change); on a fixed height, sets the height;
 * - a corner never comes here (ScaleSession) — the axes still cover both for a
 *   programmatic caller without a corner;
 * - the content stops the handle on the way in, the parent's room on the way
 *   out (see room.ts): a child never grows out of its container, and its
 *   ancestors follow on every frame (it stays in its flex slot, siblings move).
 */
declare class StackResizeSession {
    private container;
    private containerData;
    private sizing;
    private axes;
    private corner?;
    /** User-intended size — only updated on axes the user controls. */
    private userW;
    private userH;
    /**
     * Fixed widths of the text children at grab time: the container pushes them
     * when it gets narrower, and they grow back if the user widens it again
     * within the same drag. What remains at release is kept.
     */
    private textWidths;
    /** Smallest box the content fits in (computed at grab): the handles stop there. */
    private minContent;
    /** Largest box the ancestors allow (computed at grab): the handles stop there too. */
    private room;
    constructor(container: FabricObject, corner?: string);
    /**
     * Resize keeping the edge opposite to the dragged handle in place — when the
     * content stops the handle, the grabbed edge stops, not the other one.
     */
    private setSizeKeepingAnchor;
    private restoreTextWidths;
    /**
     * Called on each `object:resizing` frame.
     * Controls already set width/height directly (no scale involved).
     * A rotated container (or one inside a rotated ancestor) is handled straight, in its
     * root's frame — the room, the anchors and the Yoga pass all read axis-aligned boxes.
     */
    handleResizing(objects: FabricObject[]): void;
    private handleResizingLocal;
    /**
     * On a hug axis the user drags, what they drag is the floor — under the content
     * it's harmless (the box is max(content, floor)). Written on every frame, so the
     * ancestors' pass sees the same box as this one.
     */
    private persistFloor;
    /** A child container: its ancestors take its new size in, and it sits in its slot. */
    private settle;
}
/** @deprecated Use `StackResizeSession`. */
declare const ResizeSession: typeof StackResizeSession;

/**
 * Le layout d'UN objet : lire ses blocs (`container`, `child`, `sizing`), savoir ce qu'il
 * est (une pile, un groupe), et le mettre à jour sans muter ce qu'il portait — un objet
 * reçoit toujours un `layout` neuf, jamais une modification en place.
 *
 * Les relations entre objets (parent, enfants, descendance) sont dans hierarchy.ts ; sur
 * des calques sérialisés, dans tree.ts.
 */

/** Ce qu'il faut d'un objet pour lire son layout (un objet Fabric, ou un calque réduit). */
type Readable = {
    get?(key: string): unknown;
} | null | undefined;
/** Un groupe : ses enfants restent où on les a posés, sa boîte les suit. */
declare function isFreeContainer(obj: Readable): boolean;

/**
 * Le container libre (un groupe) : ses enfants restent où on les a posés, sa boîte les
 * suit — leur union, plus la marge (`padding`). Rien n'est calculé par Yoga dedans ; dans
 * une pile, un groupe est un bloc rigide (cf. yoga-engine), que ses enfants suivent quand
 * la pile le déplace.
 *
 * Le redimensionner : scale-session.ts.
 */

/**
 * La boîte d'un groupe se recale sur ses enfants : leur union, plus la marge. Sans
 * enfant, rien ne bouge. Les groupes imbriqués d'abord (leur boîte compte dans la sienne).
 */
declare function fitFreeContainer(container: FabricObject, objects: FabricObject[]): void;

/**
 * Shared geometry helpers for layout computations.
 *
 * Used by both the layout engine (steady-state relayout) and the
 * LayoutManager (drag-to-layout interactions).
 */

/** Scaled dimensions (width × scaleX, height × scaleY). */
declare function scaledSize(obj: FabricObject): {
    w: number;
    h: number;
};
/** Top-left corner in canvas coordinates, regardless of originX/Y. */
declare function topLeft(obj: FabricObject): {
    x: number;
    y: number;
};
/** Une boîte alignée sur les axes, en coordonnées scène. */
interface Box {
    left: number;
    top: number;
    width: number;
    height: number;
}
/** La boîte qui englobe toutes les autres. */
declare function unionBox(boxes: Box[]): Box;
/** Hit-test: is a point inside an object's bounding box (with optional margin)? */
declare function pointInObject(point: {
    x: number;
    y: number;
}, obj: FabricObject, margin?: number): boolean;
/**
 * Clamp the top-left of `obj` so it doesn't go above/left of
 * `reference`'s top-left + padding. Returns the clamped position.
 */
declare function clampTopLeft(obj: FabricObject, reference: FabricObject, padding: number): {
    x: number;
    y: number;
};
/**
 * Has a point moved back past a threshold distance from an origin,
 * on the axis/direction where an initial offset was applied?
 *
 * Used to detect when a user "undoes" a clamp by dragging away.
 */
declare function hasExceededOffset(current: {
    x: number;
    y: number;
}, origin: {
    x: number;
    y: number;
}, offsetX: number, offsetY: number, margin: number): boolean;

/**
 * Mettre un container à l'échelle, à la poignée de coin — un groupe (container libre),
 * une pile, un bloc vide : la même règle que le texte, le coin agrandit la chose entière,
 * proportions gardées, les modes de taille inchangés. Deux doigts font de même pour toute
 * chose, feuille comprise (pinch-session.ts) : une forme, un texte, une image se mettent à
 * l'échelle seuls, leur container les accueille.
 *
 * Jamais de `scale` posé : chaque descendant absorbe le facteur dans ses propres
 * dimensions (une forme sa taille, un texte sa largeur et sa police, un container sa
 * boîte, ses marges, son espacement et son plancher), au prorata, autour du coin qui ne
 * bouge pas. Une homothétie de tout le sous-arbre est un point fixe du layout : toutes
 * les entrées de Yoga sont en pixels, la passe qui suit ne déplace rien — elle absorbe
 * les arrondis (mesure du texte, planchers).
 */

/**
 * Une mise à l'échelle, du premier au dernier instant du geste : chaque étape repart de
 * l'état de départ (pas d'erreur qui s'accumule), au facteur `k` — uniforme, un texte ne
 * se déforme pas.
 */
declare class ScaleSession {
    readonly container: FabricObject;
    private readonly objects;
    readonly start: Box;
    private readonly states;
    /** L'angle du container : ses coins tournent avec lui, l'ancre aussi. */
    private readonly angle;
    /** Un groupe suit ses enfants ; une pile (ou un bloc vide) est elle-même mise à l'échelle. */
    private readonly free;
    /** Le plus grand facteur que la place laissée par les ancêtres (une pile) permet. */
    private readonly maxK;
    constructor(container: FabricObject, objects: FabricObject[], start: Box);
    /** Au début du geste : le container tel qu'il est. */
    static begin(container: FabricObject, objects: FabricObject[]): ScaleSession;
    /**
     * Un pas du geste : la poignée a posé la boîte du porteur ; le facteur est la moyenne des
     * deux axes (uniforme — une poignée de coin l'est déjà), borné par la place laissée par
     * les ancêtres ; le coin opposé à la poignée (l'origine du transform) reste en place.
     */
    step(transform: {
        originX?: string;
        originY?: string;
    }): void;
    /**
     * Le container à l'échelle `k` de son état de départ, `anchor` (scène) immobile — puis
     * tout se range : les piles dedans dans leurs nouvelles dimensions (une homothétie les
     * laisse où elles sont, à l'arrondi près), un groupe sur ses enfants, et les ancêtres
     * prennent la nouvelle taille en compte (le container reste dans son emplacement).
     */
    apply(factor: number, anchor: {
        x: number;
        y: number;
    }): void;
    /** Le facteur permis : ni retournement ni disparition, ni plus que la place des ancêtres. */
    private bound;
    private snapshot;
    private scale;
}
/** @deprecated Use `ScaleSession` (a corner scales any container, not only a group). */
declare const FreeResizeSession: typeof ScaleSession;

/**
 * Ce que les sessions de dépôt dans une pile partagent : leur contrat, la marge de sortie,
 * l'instantané qui permet de tout remettre en place si le geste est annulé, et les ordres
 * stables des enfants.
 *
 * Une session vit le temps d'un geste : un objet entre dans une pile (son premier enfant,
 * ContainerizeSession ; le suivant, InsertChildSession), ou un enfant déjà dedans y est
 * déplacé (`reattach`). Le choix est fait par createDropSession (drop.ts).
 */

/** Une session de dépôt, du premier pas du geste au commit ou à l'annulation. */
interface LayoutSession {
    /** Un pas du geste. "exited" : le pointeur est sorti, la session s'est annulée. */
    handleMoving(cursor: {
        x: number;
        y: number;
    }): "anchored" | "exited";
    commit(): void;
    rollback(): void;
    readonly container: FabricObject;
    readonly child: FabricObject;
}

/**
 * ContainerizeSession — the first child of a stack.
 *
 * An object (text, shape, or another container) dragged into an empty stack — a
 * block made with makeContainer, or a container that lost its children — becomes
 * its first child: the padding comes from where it is dropped, a hug axis wraps
 * around it, a fixed axis keeps its size. Created by createDropSession, destroyed
 * after commit or rollback.
 */

declare class ContainerizeSession implements LayoutSession {
    private readonly canvas;
    readonly container: FabricObject;
    readonly child: FabricObject;
    private readonly anchorCursor;
    private readonly isReattach;
    private readonly before;
    /** Le décalage imposé à l'enfant pour qu'il entre dans les marges (pas de reattach). */
    private clampDx;
    private clampDy;
    /**
     * `reattach` : l'enfant est déjà dedans et on l'y déplace — rien à créer ; l'annulation
     * le sort du container au lieu de tout remettre comme avant.
     */
    constructor(canvas: DesignCanvas, container: FabricObject, child: FabricObject, anchorCursor: {
        x: number;
        y: number;
    }, isReattach?: boolean);
    /** @deprecated Use `new ContainerizeSession(…, true)` or createDropSession. */
    static reattach(canvas: DesignCanvas, container: FabricObject, child: FabricObject, cursor: {
        x: number;
        y: number;
    }): ContainerizeSession;
    /** During drag: keep the child in the margins, fit the container, check for exit. */
    handleMoving(cursor: {
        x: number;
        y: number;
    }): "anchored" | "exited";
    /**
     * Finalize the attach. Text edits relayout through the LayoutManager's
     * canvas-wide `text:changed` listener — nothing to clean up here.
     */
    commit(): void;
    /** Undo: a reattached child leaves; a new one goes back where it was, so does the container. */
    rollback(): void;
    private shouldExit;
}
/** Resize container to wrap around its child, updating padding from current position. */
declare function wrapContainerAroundChild(child: FabricObject, container: FabricObject): void;

/**
 * InsertChildSession — encapsulates adding a child to an existing container.
 *
 * Unlike ContainerizeSession (which transforms a shape into a container),
 * this session adds an additional child into a container that already has
 * children.
 *
 * Design principle: the SESSION controls all decisions (direction, order,
 * margins). Yoga is used only as a "calculator" — we ask it to preview
 * where children would go given the current parameters, and we apply
 * the result only to the OTHER children (not the one being dragged).
 * The dragged child stays under the cursor. No feedback loops.
 *
 * Key behavior when inserting the **second** child:
 * - The container's flexDirection is undecided at this point.
 * - Cursor position relative to the existing child determines direction:
 *   above/below → column, left/right → row.
 * - This is re-evaluated on every drag frame.
 *
 * For containers that already have a direction (3rd child+), the cursor
 * determines insertion order (before/after existing children).
 */

declare class InsertChildSession implements LayoutSession {
    private readonly canvas;
    readonly container: FabricObject;
    readonly child: FabricObject;
    private readonly isReattach;
    private readonly before;
    /** Whether this insertion is deciding the container's flex direction (2nd child). */
    private _decidingDirection;
    /** Current decided direction — cached for hysteresis. null = not yet decided. */
    private _currentDirection;
    /** Animator for smooth sibling/child transitions. */
    private _animator;
    /** Sibling positions at anchor time — stable reference for gap calculation. */
    private _siblingAnchors;
    /** Size of the dragged child when grabbed — Yoga may squeeze it in later frames. */
    private _newChildAnchorSize;
    /** Last Yoga-computed position of the dragged child (not the cursor position). */
    private _lastDraggedYogaPos;
    /**
     * `reattach`: the child is already in the container and is moved inside it — on
     * rollback (dragged out) it leaves the container instead of going back.
     */
    constructor(canvas: DesignCanvas, container: FabricObject, child: FabricObject, cursor: {
        x: number;
        y: number;
    }, isReattach?: boolean);
    /** @deprecated Use `new InsertChildSession(…, true)` or createDropSession. */
    static reattach(canvas: DesignCanvas, container: FabricObject, child: FabricObject, cursor: {
        x: number;
        y: number;
    }): InsertChildSession;
    handleMoving(cursor: {
        x: number;
        y: number;
    }): "anchored" | "exited";
    commit(): void;
    rollback(): void;
    private shouldExit;
    /**
     * Session decides direction + order from cursor, then asks yoga
     * to preview positions. Only OTHER children are repositioned;
     * the dragged child stays under the cursor.
     */
    private updateFromCursor;
    /**
     * Detect flex direction from cursor position relative to the existing child.
     * The key insight: we measure where the cursor is relative to the child's
     * bounding box edges, not its center. This way "bottom-right of child"
     * correctly detects that dy > dx when the cursor is clearly below.
     *
     * Hysteresis: once a direction is chosen, require a clear margin to switch.
     */
    private detectDirection;
    /** Last computed order — for hysteresis. */
    /**
     * Compute the insertion order based on cursor position in the main axis.
     * The swap threshold is the **far edge** of each sibling — the dragged
     * child swaps once it fully passes the sibling.
     *
     * Uses anchored sibling positions to avoid feedback loops with Yoga.
     */
    private computeInsertOrder;
    /**
     * Room the gap may take on the main axis: unlimited when the container hugs
     * it (it grows), else the inner size minus the children's sizes when grabbed
     * — the gap stops when they reach the edge instead of squeezing them.
     */
    private freeMainSpace;
    /**
     * Compute the gap between children from the cursor's distance to the
     * nearest neighbor in the main axis. The gap is the space between the
     * cursor and the nearest edge of an existing child, minus the new child's
     * half-size (since the cursor is roughly at the child's center).
     */
    private computeGap;
    /**
     * Ask yoga to compute positions for ALL children including the dragged one.
     * Yoga positions everyone into their flex slots — the dragged child snaps
     * to its computed position. The session controls direction + order, yoga
     * just calculates where things go.
     *
     * Container grows if needed (never shrinks during session).
     */
    private previewLayout;
    /** Snapshot all children positions using animator targets when available. */
    private captureChildPositions;
}

/**
 * Quelle session pour un dépôt dans une pile : son premier enfant (ContainerizeSession) ou
 * le suivant (InsertChildSession) ; `reattach` pour un enfant déjà dedans qu'on y déplace.
 */

declare function createDropSession(canvas: DesignCanvas, container: FabricObject, child: FabricObject, cursor: {
    x: number;
    y: number;
}, { reattach }?: {
    reattach?: boolean;
}): LayoutSession;

/**
 * Yoga layout engine — Flexbox computation for containers.
 *
 * Builds a temporary Yoga node tree from the declared layout state,
 * runs calculateLayout(), reads back computed positions, and frees
 * the tree. Stateless: no persistent Yoga nodes are kept.
 *
 * Key behaviors:
 * - flexDirection: Column or Row (from ContainerData)
 * - alignItems: from ContainerData (default FlexStart)
 * - justifyContent: from ContainerData (default FlexStart)
 * - gap: from ContainerData (uniform spacing between children)
 * - Per-child alignSelf, flexGrow, flexShrink
 * - Text nodes use setMeasureFunc() for intrinsic sizing: the text measures
 *   itself under the width Yoga offers, then receives the box Yoga computed
 *   (see CustomTextbox.layoutWith) — its own sizing and overflow do the rest
 * - A nested container is a node of its own, with its children under it
 *   (when the caller hands over the canvas objects to find them): the whole
 *   subtree is one Yoga tree, so a hug axis means "fit-content" — as wide as
 *   its content, never wider than the room its parent gives (a text three
 *   levels down wraps at the top container's width), and heights flow up
 *   in the same pass. Without the objects, a nested container is a rigid box.
 * - A group (free container) is always a rigid box — its size is its content's, fitted
 *   before the pass (see reconcile) — and its descendants follow when Yoga moves it.
 */

declare function initYoga(): Promise<void>;
/**
 * Compute layout positions for children within a container using Yoga.
 *
 * Children must be sorted by `order` (lower first, then insertion order).
 * Each child is positioned and its Fabric object is updated in-place.
 * With `allObjects`, children that are containers are laid out too, as
 * subtrees of this one (see the module doc).
 *
 * Returns the required container size (for hug mode).
 */
declare function yogaLayout(children: ResolvedChild[], containerLeft: number, containerTop: number, containerW: number, containerH: number, cd: ContainerData, sizing: SizingData, allObjects?: FabricObject[]): {
    w: number;
    h: number;
};

/**
 * L'arbre de layout, lu sur des calques SÉRIALISÉS : qui est l'enfant de qui, la racine
 * d'un objet, la descendance d'un ensemble. Fonctions pures sur `{ layerId, layout }` —
 * un calque exporté (`toObject`), ou un objet vivant réduit à ces deux champs.
 *
 * Le rattachement est porté par l'enfant (`layout.child.parentId`). Un parent absent de
 * la liste ou un calque qui se désigne lui-même ne font pas de lien : l'objet est traité
 * comme une racine. Les parcours se protègent des cycles.
 *
 * Les consommateurs : l'éditeur vidéo d'apibots (barres imbriquées, suppression d'un
 * conteneur avec sa descendance) et le rendu de creatorstudio (reconstruction de l'arbre
 * pour `runLayout`), qui lisaient chacun l'arbre à leur façon.
 */
/** Le strict nécessaire d'un calque pour lire l'arbre — un `LayoutData` complet convient. */
interface TreeLayer {
    layerId?: string | null;
    layout?: {
        child?: {
            parentId?: string | null;
        } | null;
    } | null;
}
/** enfant → parent direct. */
type LayoutParents = Map<string, string>;
/** Les liens de parenté d'un ensemble de calques, limités aux parents présents dedans. */
declare function layoutParents(layers: Iterable<TreeLayer>): LayoutParents;
/** La racine d'un objet — lui-même s'il est libre, ou si le lien boucle. */
declare function layoutRoot(parents: LayoutParents, id: string): string;
/** Les enfants directs d'un objet, dans l'ordre des calques. */
declare function layoutChildren(parents: LayoutParents, id: string): string[];
/** Toute la descendance d'un ensemble d'objets (eux exclus), à n'importe quelle profondeur. */
declare function layoutDescendants(parents: LayoutParents, ids: Iterable<string>): Set<string>;

/**
 * Ordre de la pile (z-order) en blocs : un container et tous ses descendants
 * forment un bloc qui se déplace d'un seul tenant, ses enfants toujours au-dessus
 * de lui. Un enfant ne se déplace que parmi les enfants de son container.
 *
 * Fonctions pures sur la liste ordonnée des objets (du fond vers le dessus).
 */

/** `root` et ses descendants, dans l'ordre de la pile. */
declare function stackBlock(objects: FabricObject[], root: FabricObject): FabricObject[];

/**
 * Les combinaisons de touches : leur écriture déclarative (`mod+shift+z`, `Delete`,
 * `shift+ArrowUp`, `Space`), leur reconnaissance sur un KeyboardEvent, et leur affichage
 * selon la plateforme (`⌘⇧Z` sur Mac, `Ctrl+Shift+Z` ailleurs).
 *
 * `mod` est la touche de commande de la plateforme : ⌘ sur Mac, Ctrl ailleurs. Les
 * modificateurs doivent correspondre EXACTEMENT : `mod+z` ne reconnaît pas ⌘⇧Z.
 */
type Platform = "mac" | "other";
type Modifier = "mod" | "shift" | "alt";
interface KeyCombo {
    key: string;
    mod: boolean;
    shift: boolean;
    alt: boolean;
}
declare function parseCombo(combo: string): KeyCombo;
interface KeyLike {
    key: string;
    metaKey: boolean;
    ctrlKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
}
declare function detectPlatform(nav?: {
    platform?: string;
    userAgent?: string;
} | undefined): Platform;
/** Une combinaison telle qu'on l'écrit pour l'utilisateur : `⌘⇧Z`, `Ctrl+Shift+Z`, `⇧↑`. */
declare function formatCombo(combo: KeyCombo, platform: Platform): string;
declare function formatModifier(modifier: Modifier, platform: Platform): string;

/**
 * Les outils d'une sélection : lesquels, dans quel ordre. La barre d'actions des éditeurs
 * ne décide rien : elle montre ce que rend `toolsFor`, dans cet ordre.
 *
 * Deux questions, deux sources :
 * - ce que la sélection permet — le règlement (`rulesOf`), verrous compris, et sa place
 *   dans l'arbre (container, groupe, enfant) ;
 * - ce que l'éditeur propose — `offered` : un outil que l'éditeur n'a pas (les animations
 *   hors vidéo, le verrou hors création…) n'apparaît jamais.
 *
 * L'ordre suit la fréquence d'usage, par sorte de sélection (barre d'actions du round 2) :
 * la couleur et le contenu d'abord, puis l'animation, les réglages fins, l'ordre des plans ;
 * Supprimer toujours en dernier. En multi-sélection, Grouper d'abord.
 */

type ToolId = "group" | "align" | "distribute" | "arrangement" | "ungroup" | "appearance" | "fill" | "font" | "variables" | "crop" | "image" | "promoteBackground" | "clip" | "outline" | "effects" | "layout" | "containerize" | "animations" | "condition" | "userText" | "saveAsSticker" | "lock" | "forward" | "backward" | "delete";
/**
 * - `text`, `shape`, `image` : un objet seul, d'après sa sorte ;
 * - `block` : une forme qui porte des éléments ;
 * - `group` : un groupe (⌘G), libre ou rangé ;
 * - `many` : plusieurs objets.
 */
type SelectionKind = "text" | "shape" | "image" | "block" | "group" | "many";
/** La sorte d'une sélection, ou null si elle est vide. */
declare function selectionKindOf(selected: FabricObject[]): SelectionKind | null;
/**
 * Les outils de la sélection que l'éditeur propose, dans l'ordre de la barre. Un texte en
 * édition ne montre que ce qui se règle sur une plage (couleur, police) : la barre reste
 * sous le texte pendant qu'on y sélectionne des mots.
 */
declare function toolsFor(selected: FabricObject[], offered: Iterable<ToolId>): ToolId[];

/**
 * La table des raccourcis : chaque entrée est une DONNÉE — consultable (une page d'aide,
 * l'infobulle d'un outil : `tool`), reliée à un outil de la barre, et pilotée par
 * ShortcutManager. Deux sortes d'entrées :
 * - une touche (`keys`), qui exécute `run` ;
 * - un geste de souris (`gesture` + `modifiers`), que le code des gestes interroge
 *   (`shortcuts.gesture("duplicate-on-drag", e)`) — la table pilote, elle ne décrit pas.
 *
 * La portée (`when`) : `canvas` (défaut) ne tire ni dans un champ ni pendant la saisie
 * d'un texte ; `editing` tire aussi pendant la saisie d'un texte du canvas (⌘Z en sort et
 * annule) ; `always` partout.
 *
 * Les entrées de la lib (CANVAS_SHORTCUTS) : ce que tout éditeur fabric sait faire. L'hôte
 * y ajoute les siennes (annuler, lecture, timeline…) par `register`.
 */

type ShortcutGroup = "select" | "edit" | "move" | "text" | "image" | "view" | "timeline";
type ShortcutScope = "canvas" | "editing" | "always";
type Gesture = "drag" | "resize" | "rotate" | "wheel" | "dblclick";
interface ShortcutContext {
    editor: FabricEditor;
    event: KeyboardEvent;
    mod: boolean;
    shift: boolean;
    alt: boolean;
}
interface KeyShortcut {
    id: string;
    keys: string[];
    group: ShortcutGroup;
    /** L'outil de la barre qu'il double : son infobulle montre la touche. */
    tool?: ToolId | string;
    when?: ShortcutScope;
    /** false : « pas pour moi » — l'événement n'est pas consommé par cette entrée. */
    run: (ctx: ShortcutContext) => void | boolean | Promise<void | boolean>;
}
interface GestureShortcut {
    id: string;
    gesture: Gesture;
    modifiers: Modifier[];
    group: ShortcutGroup;
}
type ShortcutEntry = KeyShortcut | GestureShortcut;
declare const isKeyShortcut: (entry: ShortcutEntry) => entry is KeyShortcut;
/** Ce que tout canvas fabric sait faire au clavier. */
declare const CANVAS_SHORTCUTS: ShortcutEntry[];

/**
 * Le gestionnaire des raccourcis d'un éditeur : une table déclarative (ShortcutEntry) qu'il
 * fait vivre — les touches sur `keydown`, les gestes de souris à la demande du code des
 * gestes — et qu'il rend consultable (étiquettes selon la plateforme, raccourci d'un outil).
 *
 * Plusieurs entrées peuvent répondre à la même touche (Échap : fermer un menu, puis
 * désélectionner) : toutes celles dont la portée convient s'exécutent, dans l'ordre
 * d'enregistrement ; l'événement est consommé dès qu'une l'a prise (`run` ≠ false).
 *
 * Ce qui compte comme « en saisie » : un champ de formulaire, un élément éditable, et le
 * textarea caché de fabric (la saisie d'un texte du canvas) — là, seules les entrées
 * `editing` et `always` tirent ; dans un champ ordinaire, `always` seulement.
 */

interface ShortcutManagerOptions {
    /** Les entrées de départ (défaut : CANVAS_SHORTCUTS). */
    entries?: ShortcutEntry[];
    /** Où écouter les touches — injectable pour les tests. */
    doc?: Pick<Document, "addEventListener" | "removeEventListener">;
    platform?: Platform;
}
declare class ShortcutManager {
    private readonly editor;
    readonly platform: Platform;
    private readonly doc;
    private list;
    private bound;
    private readonly onKeyDown;
    constructor(editor: FabricEditor, options?: ShortcutManagerOptions);
    /** Ajoute des entrées (celles de l'hôte) ; rend de quoi les retirer. */
    register(entries: ShortcutEntry[]): () => void;
    /** La table, consultable. */
    entries(): readonly ShortcutEntry[];
    keyEntries(): KeyShortcut[];
    gestures(): GestureShortcut[];
    /** L'étiquette d'un raccourci (« ⌘D », « ⌫ ou Suppr »), null s'il n'existe pas. */
    labelFor(id: string): string | null;
    /** L'étiquette du raccourci qui double un outil de la barre. */
    labelForTool(tool: string): string | null;
    /** Un geste déclaré est-il demandé par les touches tenues pendant l'événement ? */
    gesture(id: string, e: Pick<KeyLike, "metaKey" | "ctrlKey" | "shiftKey" | "altKey">): boolean;
    /** Traite une touche ; vrai si une entrée l'a prise (l'événement est alors consommé). */
    handle(e: KeyboardEvent): Promise<boolean>;
    dispose(): void;
    private rebind;
}

/**
 * Un path du catalogue : géométrie normalisée 100x100, apparence d'auteur optionnelle.
 * Sans fill ni stroke = géométrie recolorable (le défaut de l'appelant s'applique) ;
 * stroke sans fill = forme en contour (fill transparent, jamais le défaut).
 */
interface ShapePathData {
    d: string;
    fill?: string;
    stroke?: string;
    /** Normalisé dans l'espace 100x100, comme le `d`. */
    strokeWidth?: number;
    /** Les trous d'une icône pleine ; absent = nonzero (le défaut SVG et Fabric). */
    fillRule?: "evenodd";
}
interface CatalogShape {
    id: string;
    paths: ShapePathData[];
    /** Largeur réelle du dessin dans la boîte 100x100. */
    width: number;
    /** Hauteur réelle du dessin dans la boîte 100x100. */
    height: number;
}
/** Forme legacy du catalog.json historique (mono-path à plat). */
interface LegacyCatalogShape {
    id: string;
    d: string;
    width?: number;
    height?: number;
}
type CatalogShapeInput = CatalogShape | LegacyCatalogShape;
/** Remplace le catalogue courant (idempotent — un seul catalogue par page). */
declare function registerShapes(shapes: CatalogShapeInput[]): void;
declare function registeredShapes(): CatalogShape[];
declare function getCatalogShape(id: string): CatalogShape | undefined;
/** Mono-path = géométrie : recolorable et éligible au cadrage (clip). */
declare function isMonoPath(shape: CatalogShape): boolean;
/**
 * Le clip inliné d'un ImageFrame : le `d` voyage DANS le document (autoporteur),
 * l'id de catalogue n'est plus qu'un affichage/cycle. width/height = dims du
 * dessin dans la boîte 100x100 (le rendu HTML en a besoin pour son contain).
 */
interface ClipData {
    d: string;
    width: number;
    height: number;
    /** La règle du path d'origine : une découpe evenodd garde ses trous. */
    fillRule?: "evenodd";
}
/** Le clip d'une forme du registre — mono-path uniquement (un clip veut UNE région). */
declare function clipDataFor(id: string): ClipData | undefined;

interface EditorConfig {
    width: number;
    height: number;
    fonts?: FontsConfig;
    /**
     * Le catalogue de formes de l'hôte (global + groupe) — la lib n'embarque aucune
     * forme, mais doit savoir résoudre les clipShape par id du stock (registerShapes).
     */
    shapes?: CatalogShapeInput[];
    defaultColor?: string;
    /** Base color for all visual guides (snap lines, layout margins, hints). */
    guideColor?: string;
    /** Les pastilles des variables d'un texte lié (tokens) — défaut : guideColor. */
    tokenColor?: string;
    /** Badge des images à fournir (défaut : « À fournir ») — la traduction de l'hôte. */
    userSlotLabel?: string;
    /** Invite dans les images à fournir, sous l'icône (si elle tient) — la traduction de l'hôte. */
    userSlotPrompt?: string;
    /** Badge des textes à personnaliser (défaut : « À personnaliser ») — la traduction de l'hôte. */
    userTextLabel?: string;
    /** Les mots du badge d'une image tirée (défaut : « media au hasard », « 1 parmi 7 ») — les
     *  traductions de l'hôte, cf. `MediaLabels`. */
    mediaLabels?: MediaLabels;
    /**
     * Le lecteur est l'AUTEUR des entrées à fournir : il écrit l'exemple d'un texte à
     * personnaliser, ses frappes ne le règlent pas (cf. userTexts). Sans : l'utilisateur final,
     * dont la première frappe personnalise le texte.
     */
    authorsUserInputs?: boolean;
    /** Les raccourcis : la table de départ, le document écouté, la plateforme (tests). */
    shortcuts?: ShortcutManagerOptions;
    container?: HTMLElement;
    transparent?: boolean;
    /**
     * Plan de travail : le canvas remplit le container, le cadre du document y est centré,
     * le hors-cadre reste visible sous un voile (voir DesignCanvas.enableWorkspace).
     * Sans : canvas = cadre (le comportement historique).
     */
    workspace?: boolean | WorkspaceOptions;
}
type FontsConfig = Record<string, FontConfig>;
interface FontConfig {
    family: string;
    url: string;
    weight?: string;
    /**
     * La police d'emojis de l'hôte (emoji.ts) : pas chargée d'emblée comme les autres, mais à la
     * demande, et déclarée en repli de tous les textes. Une seule par page.
     */
    emoji?: boolean;
}

interface LayerData {
    type: string;
    layerId?: string;
    left?: number;
    top?: number;
    scaleX?: number;
    scaleY?: number;
    angle?: number;
    fill?: string | Record<string, unknown>;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    /** Mode de verrouillage du calque */
    lockMode?: LockMode;
    /** Indique si le contenu (image) est verrouillé */
    lockContent?: boolean;
    /** Layout data (container or child) — see layout/types.ts */
    layout?: LayoutData;
    /** Bindings du dialecte template (apibots) : { champ: { expr, scope, resolved } } */
    bindings?: Bindings;
    [key: string]: unknown;
}
interface TextLayerOptions {
    text?: string;
    left?: number;
    top?: number;
    fontFamily?: string;
    fontSize?: number;
    fontWeight?: string;
    fill?: string;
    layerId?: string;
    /** Le texte est un exemple à remplacer (CustomTextbox#placeholder). */
    placeholder?: boolean;
}
interface ImageLayerOptions {
    left?: number;
    top?: number;
    scaleX?: number;
    scaleY?: number;
    originX?: "left" | "center" | "right";
    originY?: "top" | "center" | "bottom";
    layerId?: string;
    /** Les clés de `image` posées par l'hôte à côté de `src` (cf. ImageFrameOptions.imageMeta). */
    imageMeta?: Record<string, unknown>;
}
interface ShapeLayerOptions {
    left?: number;
    top?: number;
    width?: number;
    height?: number;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    layerId?: string;
    shapeType?: ShapeType;
    /**
     * Données de paths inline (payload toolbox) : prioritaires sur shapeType —
     * l'asset devient du contenu à l'insertion. N paths → Group de FabPath.
     */
    paths?: ShapePathData[];
}
type ShapeType = "rect" | "circle" | (string & {});
interface ObjectControlsConfig {
    type: string;
    options: ControlOption[];
}
/** `image` : les capacités d'image (remplacer, recadrer, promouvoir en fond). */
type ControlOption = "clip" | "color" | "font" | "outline" | "corner_radius" | "image";
interface SelectionCallbacks {
    onSelect?: (object: FabricObject) => void;
    /**
     * Sélection de plusieurs objets (déjà normalisée : jamais un objet avec son ancêtre,
     * jamais un verrouillé). Absent, la lib retombe sur onSelect(premier objet).
     */
    onSelectMany?: (objects: FabricObject[]) => void;
    onDeselect?: () => void;
    /** Appelé quand une transformation commence (déplacement, rotation, redimensionnement) */
    onTransformStart?: () => void;
    /** Appelé quand une transformation se termine */
    onModified?: (object: FabricObject | null) => void;
}
interface SaveOptions {
    rasterize?: boolean;
    ajaxCall?: boolean;
    form?: HTMLFormElement;
}
interface SaveResult {
    layers: LayerData[];
    dataUrl?: string;
    /** URLs Cloudinary des assets uploadés pendant la sauvegarde */
    uploadedAssets?: string[];
}
declare module "fabric" {
    interface FabricObject {
        layerId?: string;
        layerType?: string;
        layout?: LayoutData;
    }
}

/**
 * Le recadrage d'une image dans son cadre (ImageFrame) : trois nombres, normalisés.
 *
 * L'image couvre d'abord le cadre tout juste (cover), puis se grossit de `scale` (≥ 1) et
 * se cale à `x`, `y` (0 → 1, 0.5 = centrée). Dans le repère du cadre (largeur W, hauteur
 * H, origine en haut à gauche), l'image affichée occupe :
 *   Iw = largeur cover × scale          L = x × (W − Iw)
 *   Ih = hauteur cover × scale          T = y × (H − Ih)
 *
 * Normalisé plutôt qu'en pixels : la zone choisie survit au cadre qui change de taille et
 * à l'image remplacée par une autre (binding), sans connaître la taille de l'image. L'image
 * couvre toujours le cadre : on ne peut pas la tirer au point de laisser un vide.
 */
interface Crop {
    x: number;
    y: number;
    scale: number;
}
interface Size {
    w: number;
    h: number;
}
/** Une boîte dans le repère du cadre. */
interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}
declare const NO_CROP: Crop;
declare const MAX_CROP_SCALE = 4;
declare const isCropped: (c: Crop) => boolean;
/** L'image entière, dans le repère du cadre. */
declare function photoRect(W: number, H: number, nat: Size, c: Crop): Rect;
/**
 * L'inverse : l'image posée en `r` → le recadrage. L'échelle ne descend pas sous 1 (l'image
 * couvre toujours le cadre), et la position est bornée en conséquence.
 */
declare function cropFromRect(W: number, H: number, nat: Size, r: Rect): Crop;
/** Décale l'image de (dx, dy) pixels de cadre. */
declare function panCrop(W: number, H: number, nat: Size, c: Crop, dx: number, dy: number): Crop;
/** Change l'échelle en gardant fixe le point (px, py) du cadre (par défaut son centre). */
declare function zoomCrop(W: number, H: number, nat: Size, c: Crop, scale: number, px?: number, py?: number): Crop;

interface ImageFrameOptions {
    left?: number;
    top?: number;
    angle?: number;
    layerId?: string;
    lockMode?: LockMode$1;
    clipShape?: ShapeType;
    /** Clip inliné (formes hors catalogue global — le document reste autoporteur). */
    clipData?: ClipData;
    /** Corner radius in pixels for "rect" clip shape (0 = sharp corners). */
    cornerRadius?: number;
    /** Le recadrage de l'image dans le cadre (cf. crop.ts) ; centrée, cover, sans. */
    crop?: Partial<Crop>;
    /** Cf. ImageFrameData.fit ; en contain, frameWidth/frameHeight sont la boîte. */
    fit?: ImageFit;
    /** @deprecated Documents d'avant : le décalage du centre de l'image en pixels de cadre. */
    imageOffsetX?: number;
    imageOffsetY?: number;
    /** Scale initial du frame (pour limiter la taille à l'import) */
    frameScale?: number;
    /** Dimensions explicites du frame (prioritaires sur frameScale) */
    frameWidth?: number;
    frameHeight?: number;
    /** Les clés de `image` que l'hôte pose à côté de `src` (apibots : `content_medium_id`).
     *  Elles suivent la SOURCE : une image remplacée arrive avec les siennes, ou sans. */
    imageMeta?: ImageMeta;
    /** Cf. ImageFrameData.blur. */
    blur?: number;
}
type ImageMeta = Record<string, unknown>;
/** Le cadre impose sa forme à l'image (cover), ou la prend d'elle (contain). */
type ImageFit = "cover" | "contain";
interface ImageFrameData {
    originX?: "left" | "center" | "right";
    originY?: "top" | "center" | "bottom";
    stroke?: string;
    strokeWidth?: number;
    type: "ImageFrame";
    left: number;
    top: number;
    angle: number;
    scaleX: number;
    scaleY: number;
    frameWidth: number;
    frameHeight: number;
    clipShape?: ShapeType;
    /**
     * Le `d` du clip, inliné au save : les nouveaux documents ne dépendent plus du
     * registre pour se recharger — l'id (clipShape) reste pour l'affichage et le
     * cycle. Le stock legacy (id seul) se résout via le registre et s'upgrade au
     * prochain save.
     */
    clipData?: ClipData;
    /** Corner radius in pixels (only meaningful when clipShape is "rect"). */
    cornerRadius?: number;
    /**
     * `contain` : le cadre prend la forme de son image — le côté le plus long de l'image se cale
     * sur la boîte `frameWidth` × `frameHeight`, l'autre suit le ratio. Pour une image dont le
     * ratio change d'un lecteur à l'autre (le logo d'une company) : le cadre a la taille concrète
     * de l'image, la mise en page se déroule autour (une pastille qui épouse le logo). La boîte
     * est ce qui se sauve ; un cadre sans image l'occupe entière — c'est ainsi que l'auteur d'une
     * image liée la voit et la règle (LayerManager#showImageValue). Absent = cover.
     */
    fit?: ImageFit;
    /**
     * Le flou de l'image, en px de cadre (le `filter: blur(Npx)` du CSS : l'écart-type du
     * gaussien). Calculé en JS (cf. imageBlur), pareil dans l'éditeur et au rendu. Absent = net.
     */
    blur?: number;
    layerId?: string;
    lockMode?: LockMode$1;
    lockContent?: boolean;
    opacity?: number;
    /** L'ombre portée (Shadow#toObject) : couleur, flou, décalages. */
    shadow?: Record<string, unknown>;
    /**
     * `src` absent = cadre EN ATTENTE : le fichier n'existe pas encore (média en cours de
     * production côté hôte), ou la source est liée (imageSlots : le binding la donnera). Il se
     * dessine en damier — en emplacement s'il est lié — et se sauve tel quel, sans `src` ; ses
     * autres clés (l'identité du média) survivent au tour éditeur.
     *
     * Le recadrage est `cropX`, `cropY` (0 → 1) et `scale` (≥ 1) — voir crop.ts. Les
     * documents d'avant portent `offsetX`, `offsetY` (pixels) : lus, convertis, plus écrits.
     */
    image: {
        src?: string;
        cropX?: number;
        cropY?: number;
        scale?: number;
        /** @deprecated */
        offsetX?: number;
        /** @deprecated */
        offsetY?: number;
        [key: string]: unknown;
    };
}
/**
 * ImageFrame - Un conteneur pour images avec cadre fixe
 *
 * L'image est toujours contenue dans un cadre (frame) de dimensions fixes.
 * Lors du remplacement d'image, le cadre garde ses dimensions et la nouvelle image
 * s'adapte en mode "cover". Le clipPath s'applique sur le Group entier.
 */
declare class ImageFrame extends Group {
    frameWidth: number;
    frameHeight: number;
    clipShape?: ShapeType;
    clipData?: ClipData;
    /** Corner radius in pixels for "rect" clip shape. 0 = sharp corners. */
    cornerRadius: number;
    /** Cf. ImageFrameData.fit. */
    fit: ImageFit;
    /** Cf. ImageFrameData.blur. */
    blur: number;
    /** Le flou posé sur l'image au dernier calcul (élément source, échelle, rayon) : rien à refaire
     *  tant qu'il ne change pas. */
    private _blurKey;
    /** En contain, la boîte où l'image se cale ; frameWidth/frameHeight sont alors sa taille. */
    private _box;
    private _crop;
    private _image;
    private _imageMeta;
    private _source;
    /** Le damier est effacé (concealPlaceholder) : l'hôte montre son propre aperçu dessous. */
    private _concealed;
    /** L'emplacement au dernier rendu, par sa clé (isCacheDirty). */
    private _drawnSlot;
    constructor(image: FabricImage, options?: ImageFrameOptions);
    get image(): FabricImage;
    /** La source du DOCUMENT — vide pour un cadre en attente, quoi qu'il affiche. */
    get imageSrc(): string;
    /** La source AFFICHÉE : celle du document, un aperçu de session, la valeur d'une liaison —
     *  vide pour un cadre qui ne montre rien. */
    get displayedSrc(): string;
    /** Les clés de `image` qui ne sont pas à la lib (cf. ImageFrameOptions.imageMeta). */
    get imageMeta(): ImageMeta;
    /** Cadre en attente de sa source : pas de `src` au save (cf. ImageSource). `replaceImage`
     *  le sort de l'attente. */
    get pending(): boolean;
    /** Un cadre en attente : l'image est le damier, aux dimensions du cadre. */
    static pending(options: ImageFrameOptions & {
        frameWidth: number;
        frameHeight: number;
    }): ImageFrame;
    /** L'image affichée n'est pas celle du document (une url de session, le temps d'un
     *  upload) : le cadre se sauve sans `src` jusqu'à ce que la vraie source la remplace. */
    markSourcePending(): void;
    /**
     * Le cadre montre la VALEUR de sa source liée pour le lecteur du moment (son avatar, son
     * logo) : affichée, recadrable, jamais sauvée — le document garde le binding, sans `src`.
     * Le recadrage du document s'applique à elle. Sans `image`, celle déjà affichée devient
     * cette valeur (une carte posée avec l'image du lecteur, puis liée).
     */
    showValue(image?: FabricImage): void;
    /**
     * Le cadre lâche sa source : il redevient vide (en attente), son recadrage gardé pour
     * l'image qui viendra. Lié, il se dessine en emplacement (imageSlots) ; sinon en damier.
     */
    clearSource(): void;
    /** Un cadre en attente dont l'hôte montre lui-même l'aperçu sous le canvas : le damier
     *  s'efface (transparent, et pas d'emplacement dessiné), le cadre reste en attente — rien
     *  ne change au save. */
    concealPlaceholder(): void;
    get crop(): Crop;
    /** Se recadre : une vraie image, en place pour de bon — celle du document, ou la valeur
     *  d'une source liée ; ni un damier, ni un emplacement, ni un aperçu d'upload. */
    get croppable(): boolean;
    get isCropped(): boolean;
    /** La taille native de l'image. */
    get naturalSize(): {
        w: number;
        h: number;
    };
    setCrop(crop: Partial<Crop>): void;
    resetCrop(): void;
    /** L'image entière, dans le repère du cadre. */
    photoRect(): Rect;
    /** L'image posée en `rect` (repère du cadre) : bornée pour couvrir le cadre. */
    setPhotoRect(rect: Rect): void;
    /** Décale l'image de (dx, dy) pixels de cadre depuis `from` (le recadrage au début du geste). */
    panCrop(dx: number, dy: number, from?: Crop): void;
    /** Change l'échelle en gardant fixe le point (px, py) du cadre, depuis `from`. */
    zoomCrop(scale: number, px?: number, py?: number, from?: Crop): void;
    /**
     * Remplace l'image du frame en mode cover. Les clés `imageMeta` sont celles de la NOUVELLE
     * source — jamais héritées : une image remplacée qui garderait l'identité de l'ancienne
     * est exactement le bug qu'elles servent à éviter.
     */
    replaceImage(newImage: FabricImage, imageMeta?: ImageMeta): void;
    /** L'image du groupe change, en cover, au recadrage courant ; le cadre ne bouge pas. */
    private _swapImage;
    /**
     * Redimensionne le frame : l'image reste en cover, le recadrage (normalisé) garde la même
     * zone autant que possible.
     */
    resizeFrame(newWidth: number, newHeight: number): void;
    /**
     * Change de mode (cf. ImageFrameData.fit). Vers contain, le cadre du moment devient la boîte
     * et l'image s'y montre entière : son recadrage repart de zéro. Vers cover, le cadre garde la
     * taille qu'il a.
     */
    setFit(fit: ImageFit): void;
    /** Taille visuelle (contrat des formes, utilisé par le layout) : le frame, image en cover. */
    setSize(w: number, h: number): void;
    /**
     * Applique une forme de clip au frame
     */
    applyClipShape(shapeType: ShapeType): void;
    /**
     * Cycle vers la forme de clip suivante
     */
    nextClipShape(): void;
    /**
     * Set the corner radius (in pixels) for the "rect" clip shape.
     * Automatically switches to "rect" if another clip shape is active.
     */
    setCornerRadius(radius: number): void;
    getCornerRadius(): number;
    /**
     * Contour (capacité de forme) : un Group ne dessine pas de trait — on trace la forme
     * de découpe par-dessus, hors clip, trait centré sur le bord comme pour une forme.
     */
    render(ctx: CanvasRenderingContext2D): void;
    /** Le binding de l'emplacement à dessiner — null dès que le cadre montre une image, ou que
     *  l'hôte a pris l'aperçu à sa charge. */
    private _slot;
    /** Le cadre a toujours son cache (clipPath) : poser, changer ou retirer le binding ne le
     *  salit pas aux yeux de fabric — c'est le changement d'emplacement qui le fait. */
    isCacheDirty(skipCanvas?: boolean): boolean;
    /** Le contenu du cadre : son image — ou, vide et lié, l'emplacement, sous la même découpe. */
    drawObject(ctx: CanvasRenderingContext2D, forClipping: boolean | undefined, context: any): void;
    /**
     * La taille du cadre : en contain, celle de l'image calée dans la boîte (la boîte entière
     * sans image) ; sinon frameWidth/frameHeight tels quels. Le groupe suit.
     */
    private _fitFrame;
    /** L'image dans le groupe (origine au centre) : cover × échelle, centre décalé selon le recadrage. */
    private _applyCrop;
    /** Floute l'image (ou la rend nette) : elle s'affiche floutée à son échelle courante. */
    setBlur(radius: number): void;
    /**
     * L'élément dessiné par l'image : la source, ou sa version floutée à la résolution
     * d'affichage (cf. imageBlur) — la source reste `_originalElement`, celle qui se sauve. Le
     * damier d'un cadre en attente ne se floute pas. Recalculé seulement quand la source,
     * l'échelle (à 2 % près) ou le rayon changent.
     */
    private _applyBlur;
    private _applyClip;
    private _rectClip;
    /**
     * Fallback : absorbe le scale si les contrôles natifs sont utilisés
     */
    private _setupScaleAbsorption;
    private _setupControls;
    toObject(propertiesToInclude?: any[]): any;
    static fromObject(data: ImageFrameData): Promise<ImageFrame>;
    /**
     * Convertit une image legacy (FabricImage avec scale/clipPath) en ImageFrame
     * Préserve les dimensions affichées et le clip shape
     */
    static fromLegacyImage(img: FabricImage, options?: {
        clipShape?: ShapeType;
        layerId?: string;
        lockMode?: LockMode$1;
    }): ImageFrame;
}

/**
 * Gère les calques (layers) du canvas Fabric.js
 * Responsable de l'ajout, suppression et organisation des objets
 */
/**
 * Les propriétés de l'éditeur qu'un calque sérialise en plus de celles de Fabric — la liste
 * que tout hôte qui sérialise un objet seul doit passer à `toObject`. `bindingSegments` : la
 * carte d'interpolation d'un texte lié affiché (apibots), le temps d'un snapshot ; l'export
 * du document la consomme et la retire.
 */
declare const LAYER_PROPS: readonly ["layerId", "lockMode", "lockContent", "layout", "bindings", "bindingSegments"];
declare class LayerManager {
    private canvas;
    /** La dernière valeur demandée pour chaque cadre lié (showImageValue) : un chargement
     *  dépassé ne s'affiche pas. */
    private valueRequests;
    constructor(canvas: DesignCanvas);
    /**
     * Retourne tous les calques (excluant l'image de fond)
     */
    get all(): FabricObject[];
    /**
     * Retourne l'image de fond
     */
    get background(): FabricObject | undefined;
    /**
     * Trouve un calque par son ID
     */
    findById(layerId: string): FabricObject | undefined;
    /**
     * Charge l'image de fond
     */
    loadBackgroundImage(url: string): Promise<FabricImage>;
    /**
     * Désérialise plusieurs calques sans les ajouter au canvas — la moitié asynchrone
     * (chargement d'images compris) du chargement, pour que l'appelant puisse faire le swap
     * ancien/nouveau contenu de façon synchrone (anti-flicker).
     */
    deserializeAll(layers: LayerData[]): Promise<(FabricObject | null)[]>;
    /**
     * Charge plusieurs calques depuis leurs données JSON
     */
    loadLayers(layers: LayerData[]): Promise<FabricObject[]>;
    /**
     * Ajoute un objet au canvas et le sélectionne (si interactif)
     */
    add(obj: FabricObject): FabricObject;
    /** Le centre du document. */
    private get center();
    /**
     * La boîte d'un calque neuf (forme, image) : NEW_LAYER_RATIO du document dans chaque sens.
     * Un calque y entre en gardant ses proportions. 40 % depuis le 2026-10-28 (c'était la
     * moitié : trop grand, surtout pour une icône).
     */
    private get newLayerBox();
    private fitNewLayerBox;
    /** Un calque ajouté sans position (un clic, pas un lâcher) se pose au centre du document. */
    private centerUnplaced;
    /**
     * Supprime un objet du canvas
     */
    remove(obj: FabricObject): void;
    /**
     * Supprime plusieurs objets
     */
    removeMany(objects: FabricObject[]): void;
    /**
     * Monte l'objet (ou les objets) devant le premier objet de même niveau qui le
     * chevauche. Un container emmène ses descendants (toujours au-dessus de lui) ; un enfant
     * reste parmi les enfants de son container ; des objets montés ensemble ne se doublent pas.
     */
    bringForward(obj: FabricObject | FabricObject[]): void;
    /**
     * Descend l'objet (ou les objets) d'un niveau, mêmes règles de blocs que bringForward.
     * Ne peut pas descendre en dessous de l'image de fond.
     */
    sendBackward(obj: FabricObject | FabricObject[]): void;
    private applyStackOrder;
    /**
     * Crée et ajoute un calque texte
     */
    /**
     * Crée un calque texte sans l'ajouter au canvas.
     * Source unique des défauts texte — utilisé par addText et par le
     * drag externe (DropHandler).
     */
    createText(options?: TextLayerOptions): CustomTextbox;
    addText(options?: TextLayerOptions): CustomTextbox;
    /**
     * Crée et ajoute un calque image dans un ImageFrame
     */
    addImage(url: string, options?: ImageLayerOptions): Promise<ImageFrame>;
    /**
     * Crée et ajoute une image simple (legacy, sans frame)
     * Utilisé pour le background ou cas spéciaux
     */
    addImageLegacy(url: string, options?: ImageLayerOptions): Promise<FabricImage>;
    /**
     * Remplace la source d'une image existante en conservant toutes ses propriétés
     * Supporte à la fois ImageFrame et FabricImage legacy
     *
     * @param options.opacity - Opacité à appliquer (utile si target.opacity est temporairement modifiée)
     * @param options.imageMeta - Les clés de la nouvelle source (une forme-image seulement)
     * @param options.select - Sélectionner l'image remplacée (défaut)
     *
     * C'est un geste d'auteur : « cette image-ci, ici ». Un cadre dont la source était liée
     * (imageSlots) se délie — sinon la liaison reprendrait la main au prochain affichage, et à
     * l'expansion. L'hôte qui pose une image liée relie après (son binding), et montre la valeur
     * d'une liaison par showImageValue, jamais par ici.
     */
    replaceImageSource(target: ImageFrame | FabricImage, newUrl: string, options?: {
        opacity?: number;
        imageMeta?: ImageMeta;
        select?: boolean;
    }): Promise<ImageFrame | FabricImage>;
    /**
     * Montre dans une forme-image la VALEUR de sa source liée (imageSlots) pour le lecteur du
     * moment — ou, sans valeur (`null`), la vide : le cadre se dessine alors en emplacement.
     * Affichage seul : rien n'entre dans le document (le cadre reste en attente, sauvé sans
     * `src`), la sélection ne bouge pas. Sans effet sur ce qui n'est pas une forme-image.
     *
     * Un cadre en contain ne montre jamais de valeur : il en prendrait la forme, celle du logo de
     * qui regarde, et l'auteur ne verrait plus la boîte qu'il règle — ses poignées n'auraient
     * plus prise sur elle. Il reste en emplacement, à la taille de sa boîte ; le rendu, lui,
     * reçoit l'image dans le document et lui donne sa forme.
     */
    showImageValue(target: FabricObject, value: string | null): Promise<void>;
    /**
     * Le mode d'une forme-image (cf. ImageFrameData.fit) : `contain` pour une image dont le ratio
     * change d'un lecteur à l'autre (le logo d'une company). Le cadre change de taille, ses
     * containers s'y refont. Sans effet sur ce qui n'est pas une forme-image.
     */
    setImageFit(target: FabricObject, fit: ImageFit): void;
    /** Un cadre en contain change de taille avec son image : ses containers s'y refont. */
    private _reflowContained;
    /**
     * Remplace la source d'une image legacy (FabricImage sans frame)
     * @internal
     */
    private _replaceImageSourceLegacy;
    /**
     * Remplace une forme (shape) par un ImageFrame contenant l'image donnée.
     * La forme sert de masque : l'image épouse ses dimensions et son clipShape.
     * L'ImageFrame est inséré au même z-index que la forme d'origine.
     */
    replaceShapeWithImage(shape: FabricObject, imageUrl: string, imageMeta?: ImageMeta): Promise<ImageFrame>;
    /**
     * Demande l'image à l'utilisateur final (userSlots) : le calque devient une forme liée à
     * une image à fournir, avec sa consigne. Une forme le reste ; une forme-image redevient la
     * forme de sa découpe, aux mêmes dimensions — son image est abandonnée (pas d'exemple :
     * le damier dit « à fournir »), ses autres bindings la suivent.
     *
     * Rend la forme, ou null si le calque ne peut pas recevoir d'image (texte, groupe de paths).
     */
    requestUserImage(obj: FabricObject, hint?: string): FabricObject | null;
    /**
     * Donne un texte à personnaliser à l'utilisateur final (userTexts), ou le reprend
     * (`requested: false`) : le texte du calque devient — ou cesse d'être — l'exemple. Un texte
     * lié à une expression cesse de l'être. Son verrou est réappliqué : un texte à personnaliser
     * s'édite même verrouillé.
     *
     * Rend le texte, ou null si le calque n'en est pas un.
     */
    setUserText(obj: FabricObject, requested?: boolean): FabricObject | null;
    /**
     * Un calque en remplace un autre à sa place : son layout (container, enfant) et son
     * verrouillage — sinon ses enfants restent orphelins, ou il sort de son container — et
     * son rang dans la pile (sous ses enfants).
     */
    private takeOver;
    /**
     * Crée et ajoute un calque forme (rectangle par défaut)
     */
    /**
     * Crée un calque forme sans l'ajouter au canvas.
     * Source unique des défauts forme — utilisé par addShape et par le
     * drag externe (DropHandler).
     */
    createShape(options?: ShapeLayerOptions): FabricObject;
    /** Crée un cadre à fournir (un rect lié, cf. userSlots) sans l'ajouter au canvas. */
    createUserSlot(options?: ShapeLayerOptions & {
        hint?: string;
    }): FabricObject;
    addUserSlot(options?: ShapeLayerOptions & {
        hint?: string;
    }): FabricObject;
    addShape(options?: ShapeLayerOptions): FabricObject;
    /**
     * @legacy Fusionne des objets dans un `fabric.Group` (éditeur SAFTI legacy, « fusionner
     * les calques »). Pour grouper dans l'éditeur : `FabricEditor.groupSelection` (un groupe
     * libre, ses objets restent des calques).
     */
    groupObjects(objects: FabricObject[]): Group;
    /**
     * Sérialise tous les calques en JSON
     * Inclut les propriétés custom : layerId, lockMode, lockContent
     */
    serialize(): LayerData[];
    /**
     * Désérialise un calque depuis ses données JSON
     * Les images legacy (type "Image") sont automatiquement migrées vers ImageFrame
     */
    deserialize(layer: LayerData): Promise<FabricObject | null>;
    /**
     * Applique un mode de verrouillage à un objet
     * Délègue à la fonction du module locking.ts
     */
    applyLockMode(obj: FabricObject, mode: LockMode$1): void;
    /**
     * Génère un ID unique pour un calque
     */
    private generateId;
    /**
     * Détecte le type de clip depuis un clipPath legacy sérialisé
     */
    private detectLegacyClipShape;
    private detectClipPath;
}

/**
 * Gère la sélection des objets sur le canvas
 */
declare class SelectionManager {
    private canvas;
    private _current;
    private callbacks;
    private isTransforming;
    private _silenced;
    /**
     * When set, we are "inside" this container: hover and click target
     * children directly instead of redirecting to the container.
     */
    private _enteredId;
    constructor(canvas: DesignCanvas);
    /** The layerId of the container we're currently editing inside, or null. */
    get enteredContainerId(): string | null;
    /** @deprecated Use `enteredContainerId` (any container can be entered, not only a group). */
    get activeGroupId(): string | null;
    /**
     * L'objet actuellement sélectionné (ou tableau si sélection multiple)
     */
    get current(): FabricObject | null;
    /**
     * Les objets sélectionnés (toujours un tableau)
     */
    get selected(): FabricObject[];
    /**
     * Vérifie si quelque chose est sélectionné
     */
    get hasSelection(): boolean;
    /**
     * Vérifie si c'est une sélection multiple
     */
    get isMultipleSelection(): boolean;
    /**
     * Configure les callbacks de sélection
     */
    setCallbacks(callbacks: SelectionCallbacks): void;
    /**
     * Définit le callback onSelect
     */
    set onSelect(callback: ((obj: FabricObject) => void) | undefined);
    /**
     * Définit le callback onSelectMany
     */
    set onSelectMany(callback: ((objects: FabricObject[]) => void) | undefined);
    /**
     * Définit le callback onDeselect
     */
    set onDeselect(callback: (() => void) | undefined);
    /**
     * Définit le callback onTransformStart
     */
    set onTransformStart(callback: (() => void) | undefined);
    /**
     * Définit le callback onModified
     */
    set onModified(callback: ((obj: FabricObject | null) => void) | undefined);
    /**
     * Given a Fabric target (the object under the cursor), return the object
     * that should actually be hovered / selected / dragged: a layout child
     * outside the entered container resolves to its container, up the chain (a
     * grandchild resolves to the outermost container that isn't the active
     * entered container's child).
     */
    resolveTarget(obj: FabricObject): FabricObject;
    /**
     * Retourne les contrôles disponibles pour l'objet sélectionné
     */
    getAvailableControls(): ControlOption[];
    /**
     * Vérifie si un contrôle est disponible pour l'objet sélectionné
     */
    hasControl(control: ControlOption): boolean;
    /**
     * Désélectionne tout et re-rend le canvas
     */
    clear(): void;
    /**
     * Suspend tous les callbacks de sélection (onSelect, onDeselect, etc.).
     * Utilisé par changeShape() qui fait un remove+add synchrone : sans suppression,
     * les contrôleurs externes (toolbox) interpréteraient les événements intermédiaires
     * comme de vraies actions utilisateur.
     */
    silenceCallbacks(): void;
    /**
     * Réactive les callbacks de sélection après une suppression.
     */
    restoreCallbacks(): void;
    /**
     * Sélectionne un objet
     */
    select(obj: FabricObject): void;
    /**
     * Sélectionne un objet par son layerId — depuis l'extérieur du canvas (la piste Calques
     * d'une vidéo, un panneau). Un enfant de container est sélectionné LUI, pas son container :
     * on entre dans le container comme un double-clic, sinon resolveTarget remonterait la
     * sélection d'un cran.
     */
    selectByLayerId(layerId: string): boolean;
    /**
     * Sélectionne plusieurs objets (normalisés comme une sélection à la souris). Un seul
     * objet retenu : sélection simple ; aucun : rien n'est sélectionné.
     */
    selectMany(objects: FabricObject[]): void;
    /**
     * Travaille sur les objets sélectionnés hors de la sélection de Fabric — dedans, leurs
     * positions sont relatives à elle — puis les resélectionne, dans le même container entré. L'hôte
     * n'entend que la resélection : la barre se replace sur la nouvelle boîte.
     */
    withSelectionReleased(fn: (objects: FabricObject[]) => void): void;
    /**
     * Configure les écouteurs d'événements du canvas
     */
    private setupListeners;
    /**
     * Fabric picks the target of a press (and of hover) in searchPossibleTargets:
     * redirecting there — not after the selection — makes a press on a child
     * outside its entered container a press on its container, so that a click + drag moves
     * the container right away instead of grabbing the child.
     */
    private redirectTargetSearch;
    /** What was selected before this press — Fabric selects before firing mouse:down. */
    private _selectedBeforePress;
    private handleMouseDownBefore;
    /**
     * Exit: a press outside the entered container (or on empty canvas) leaves it.
     * Entering is decided on release (see handleMouseUp), so that a drag on a
     * selected container still moves it.
     */
    private handleMouseDown;
    /**
     * Enter: a click (no drag) on a container that was already selected
     * enters it and selects its child under the pointer.
     */
    private handleMouseUp;
    /** Enter `container` and select its topmost child under `point`. */
    private enterContainer;
    /**
     * Double-click on a text inside a container: its two clicks entered the
     * container and selected the text (the press targeted the container, so
     * Fabric's own double-click editing didn't run) — edit it now, word under
     * the pointer selected, like Fabric does.
     */
    private handleDoubleClick;
    /**
     * Gère la création/mise à jour de sélection
     * Les objets verrouillés sont exclus des sélections multiples
     */
    private handleSelection;
    /**
     * Une sélection multiple ne garde que des objets du niveau visé : chacun remonte à son
     * container comme un clic (resolveTarget), un objet dont l'ancêtre est pris suit cet
     * ancêtre, les verrouillés restent dehors. Si la sélection de Fabric n'est pas déjà
     * celle-là, on la remplace — l'événement qui suit repasse ici, sélection conforme.
     * Pas de poignées de taille ni de rotation : un redimensionnement ne s'empile jamais
     * en `scale`, et la sélection n'a pas encore le sien (cf. groupes libres). Des enfants
     * d'une pile ne se déplacent pas à plusieurs : leur place est celle que la pile leur
     * donne (ceux d'un groupe, si).
     */
    private handleMultipleSelection;
    /**
     * Les objets d'une sélection multiple ramenés au niveau visé, dans l'ordre de la pile.
     * Le container dans lequel on est entré n'en fait pas partie : c'est le cadre de la
     * sélection, pas un de ses éléments.
     */
    normalizeMany(objects: FabricObject[]): FabricObject[];
    /**
     * Gère la désélection
     */
    private handleDeselection;
    /**
     * Gère le début d'une transformation (déplacement, rotation, redimensionnement)
     * Appelé une seule fois au début de la transformation
     */
    private handleTransformStart;
    /** Le canal « un geste commence » : ce que l'hôte écoute pour effacer sa barre — un geste
     *  que Fabric ne connaît pas (deux doigts, gestures/pinch.ts) le prévient par là. */
    notifyTransformStart(): void;
    /**
     * Gère la fin d'une modification d'objet
     */
    private handleModified;
    /** Le canal « quelque chose a changé » : ce que l'hôte écoute après un geste — les
     *  commandes de l'éditeur (coller, décaler, dupliquer) le préviennent par là aussi. */
    notifyModified(target: FabricObject | null): void;
    /**
     * Nettoie les écouteurs
     */
    dispose(): void;
}

/**
 * Gère les masques appliqués au canvas
 */
declare class MaskManager {
    private canvas;
    constructor(canvas: DesignCanvas);
    /**
     * Vérifie si un masque est appliqué
     */
    get hasMask(): boolean;
    /**
     * Retourne le masque actuel s'il existe
     */
    findMask(): FabricObject | undefined;
    /**
     * Retourne l'image de fond
     */
    private findBackground;
    /**
     * Configure le masque existant (au chargement)
     */
    setup(container: HTMLElement): Promise<void>;
    /**
     * Applique un nouveau masque depuis une URL
     */
    applyMask(maskUrl: string): Promise<FabricImage>;
    /**
     * Retire le masque actuel
     */
    removeMask(): void;
    /**
     * Redimensionne le canvas et l'image de fond pour correspondre au masque
     */
    private cropCanvasToMask;
}

/**
 * Gère les fichiers en attente d'upload vers Cloudinary
 *
 * Permet d'utiliser des blob URLs pendant l'édition et d'uploader
 * tous les fichiers en une seule fois à la sauvegarde.
 */
declare class PendingUploadsManager {
    /** Map blob URL → File original */
    private pending;
    /** Fonction d'upload (injectée pour découplage) */
    private uploadFn;
    /** Compteur pour générer des IDs uniques en environnement Node.js */
    private static nodeIdCounter;
    constructor(uploadFn: (file: File) => Promise<string>);
    /**
     * Ajoute un fichier en attente d'upload
     * @returns URL blob locale utilisable immédiatement
     */
    add(file: File): string;
    /**
     * Vérifie si une URL est un blob en attente
     */
    isPending(url: string): boolean;
    /**
     * Vérifie si des fichiers sont en attente
     */
    hasPending(): boolean;
    /**
     * Nombre de fichiers en attente
     */
    get count(): number;
    /**
     * Upload tous les fichiers en attente vers Cloudinary
     * @returns Map blob URL → Cloudinary URL
     */
    uploadAll(): Promise<Map<string, string>>;
    /**
     * Remplace les blob URLs par les URLs Cloudinary dans un objet JSON
     * @param obj Objet contenant potentiellement des blob URLs (layers, etc.)
     * @param urlMap Map blob URL → Cloudinary URL
     * @returns Nouvel objet avec URLs remplacées
     */
    static replaceUrls<T>(obj: T, urlMap: Map<string, string>): T;
    /**
     * Nettoie toutes les ressources (blob URLs) sans uploader
     * À appeler si l'utilisateur abandonne
     */
    clear(): void;
}

/**
 * Gère la sauvegarde et le chargement des données de l'éditeur
 */
declare class PersistenceManager {
    private canvas;
    private layers;
    private pendingUploads;
    constructor(canvas: DesignCanvas, layers: LayerManager);
    /**
     * Configure le gestionnaire d'uploads en attente
     */
    setPendingUploads(manager: PendingUploadsManager): void;
    /**
     * Sauvegarde l'état actuel de l'éditeur
     *
     * Si des fichiers sont en attente d'upload, ils sont uploadés en parallèle
     * du rendu canvas pour optimiser le temps total.
     */
    save(options?: SaveOptions): Promise<SaveResult>;
    /**
     * Upload les fichiers en attente vers Cloudinary
     */
    private uploadPendingFiles;
    /**
     * Rasterise le canvas en image base64
     */
    rasterize(): Promise<string>;
    /**
     * Compacte le canvas autour des calques (pour le mode standalone)
     *
     * Calcule le bounding box manuellement sans Group, car Fabric.js 7
     * transforme les coordonnées des enfants en relatif au centre du groupe.
     */
    compactAroundLayers(): void;
    /**
     * Exporte les données des calques en JSON
     */
    exportLayersJSON(): string;
    /**
     * Importe des calques depuis du JSON
     */
    importLayersJSON(json: string): Promise<void>;
    /**
     * Réinitialise l'éditeur (supprime tous les calques sauf le fond)
     */
    reset(): void;
}

interface HistoryState {
    canUndo: boolean;
    canRedo: boolean;
}
interface HistoryCallbacks {
    /** Appelé quand l'état undo/redo change */
    onStateChange?: (state: HistoryState) => void;
}
/**
 * Gère l'historique des modifications pour undo/redo
 *
 * Utilise une approche "snapshot" : à chaque modification,
 * l'état complet des calques est sérialisé et stocké.
 */
declare class HistoryManager {
    private canvas;
    private layers;
    private stack;
    private index;
    private maxSize;
    private callbacks;
    private isRestoring;
    constructor(canvas: DesignCanvas, layers: LayerManager, options?: {
        maxSize?: number;
    });
    /**
     * Configure les callbacks
     */
    setCallbacks(callbacks: HistoryCallbacks): void;
    /**
     * Définit le callback onStateChange
     */
    set onStateChange(callback: ((state: HistoryState) => void) | undefined);
    /**
     * Vérifie si on peut annuler
     */
    get canUndo(): boolean;
    /**
     * Vérifie si on peut refaire
     */
    get canRedo(): boolean;
    /**
     * Retourne l'état actuel
     */
    get state(): HistoryState;
    /**
     * Enregistre l'état actuel dans l'historique
     * Appelé après chaque modification
     */
    push(): void;
    /**
     * Annule la dernière modification (Ctrl+Z)
     * @returns true si l'annulation a réussi
     */
    undo(): Promise<boolean>;
    /**
     * Refait la dernière modification annulée (Ctrl+Y / Ctrl+Shift+Z)
     * @returns true si le redo a réussi
     */
    redo(): Promise<boolean>;
    /**
     * Réinitialise l'historique
     * Utile après un chargement initial ou une sauvegarde
     */
    clear(): void;
    /**
     * Initialise l'historique avec l'état actuel
     * À appeler après le chargement initial des calques
     */
    initialize(): void;
    /**
     * Restaure l'état à l'index actuel
     */
    private restore;
    /**
     * Notifie les callbacks du changement d'état
     */
    private notifyStateChange;
}

interface SnappingConfig {
    /** Distance en pixels ÉCRAN pour déclencher le snap (défaut: 8) — divisée par le zoom */
    threshold?: number;
    /** Activer le snap au centre du canvas (défaut: true) */
    snapToCenter?: boolean;
    /** Activer le snap aux bords du canvas (défaut: true) */
    snapToEdges?: boolean;
}
interface SnapGuide$1 {
    orientation: "horizontal" | "vertical";
    position: number;
}
interface ResizeSnapResult {
    /** Nouvelle largeur ajustée (ou null si pas de snap horizontal) */
    width: number | null;
    /** Nouvelle hauteur ajustée (ou null si pas de snap vertical) */
    height: number | null;
    /** Guides actifs à afficher */
    guides: SnapGuide$1[];
}
/**
 * Gère le snapping (aimantage) des objets sur le canvas.
 *
 * Déplacement : guides façon Figma/Canva (src/snap.ts) — les bords et centres de l'objet
 * s'aimantent sur ceux de la page et des autres objets, sans état (l'objet suit le pointeur
 * dès qu'il sort du seuil), un guide joint l'objet et sa cible.
 *
 * Redimensionnement d'une image (ImageFrame) : bords et centre de la page.
 */
declare class SnappingManager {
    private canvas;
    private config;
    private guides;
    private enabled;
    /** Les guides actifs du déplacement en cours (préférés tant qu'ils restent dans le seuil) */
    private kept;
    private resizeSnapState;
    /** Multiplicateur pour le seuil de sortie du snap (défaut: 2x le seuil d'entrée) */
    private exitMultiplier;
    constructor(canvas: DesignCanvas, config?: SnappingConfig, guideColor?: string);
    /**
     * Active ou désactive le snapping
     */
    setEnabled(enabled: boolean): void;
    /**
     * Retourne si le snapping est activé
     */
    isEnabled(): boolean;
    /**
     * Met à jour la configuration
     */
    updateConfig(config: Partial<SnappingConfig>): void;
    private readonly onMoving;
    private readonly onResizing;
    private readonly onSettled;
    private setupEventListeners;
    /**
     * Un objet (ou une sélection) se déplace : il s'aimante sur les bords et centres de la
     * page et des autres objets, dans le seuil (pixels écran). Un enfant de pile n'est pas
     * aimanté — la pile le place. Ni l'objet, ni sa descendance, ni ses ancêtres ne sont des
     * cibles : un groupe suit son enfant, s'y caler ferait boucle.
     */
    private handleObjectMoving;
    private handleObjectScaling;
    private updateGuides;
    /**
     * Calcule le snap pendant le redimensionnement d'un objet
     *
     * @param bounds - Les bords de l'objet (left, top, right, bottom)
     * @param changeX - Direction du resize horizontal (-1 = gauche, 1 = droite, 0 = pas de changement)
     * @param changeY - Direction du resize vertical (-1 = haut, 1 = bas, 0 = pas de changement)
     * @param pointer - Position actuelle du pointeur
     * @returns Les dimensions ajustées et les guides à afficher
     */
    calculateResizeSnap(bounds: {
        left: number;
        top: number;
        right: number;
        bottom: number;
    }, changeX: -1 | 0 | 1, changeY: -1 | 0 | 1, pointer: {
        x: number;
        y: number;
    }): ResizeSnapResult;
    /**
     * Réinitialise l'état du snap de resize (à appeler quand le resize est terminé)
     */
    resetResizeSnap(): void;
    /**
     * Nettoie les ressources
     */
    dispose(): void;
}

/** Size presets of the UI (same vocabulary for containers and texts). */
type SizePreset = "hug" | "hug-y" | "fixed";
interface LayoutManagerCallbacks {
    /** Called after a layout relationship is committed (drag-to-layout or panel edit). */
    onLayoutCreated?: () => void;
    /** Called after any layout change (relayout, margin/anchor/mode change). */
    onLayoutChanged?: () => void;
    /** The layerId of the container the user entered (clicked into), null otherwise. */
    getEnteredContainerId?: () => string | null;
}
/**
 * The layout of the canvas, as the host sees it (`editor.layout`):
 * 1. **Commands** of the layout panel: size mode, padding, gap, direction,
 *    alignment, free / stacked arrangement, "use as a block" (makeContainer).
 * 2. **Gestures** on existing containers, wired to the canvas events: a moved
 *    container or group takes its content along, a container resized by a corner
 *    scales with its content (ScaleSession), a stack resized by an edge settles
 *    (StackResizeSession), a child of a group moves freely, a text edit relayouts
 *    its ancestors.
 * 3. **Dropping into a stack**: delegated to DragToLayout (native drags through
 *    object:moving, toolbox drags through the external drag API below).
 */
declare class LayoutManager {
    private canvas;
    private callbacks;
    private guides;
    private readonly drag;
    private resizeSession;
    /** La mise à l'échelle d'un container par un coin, en cours (ouverte à before:transform). */
    private scaling;
    /** Les descendants qui suivent les objets déplacés (un groupe, une sélection multiple). */
    private followers;
    /** Les descendants qui suivent les objets tournés (un container, une sélection multiple). */
    private rotation;
    constructor(canvas: DesignCanvas, callbacks?: LayoutManagerCallbacks, guideColor?: string);
    /** Set or update callbacks after construction (merges with existing). */
    setCallbacks(callbacks: LayoutManagerCallbacks): void;
    /** Run layout on all canvas objects (programmatic relayout). */
    relayout(): void;
    /** A layout change: everything settles, then the host hears about it. */
    private changed;
    /** A panel edit on a container's own block (ignored on anything else). */
    private editContainer;
    /** A panel edit on a child's block (ignored outside a container). */
    private editChild;
    /**
     * Set the size mode of a container or a text:
     * - "hug": width and height follow the content
     * - "hug-y": fixed width (texts wrap), height follows the content
     * - "fixed": fixed width and height (texts apply their overflow)
     * Choosing a mode drops the floor set by the handles (`minSize`): the box fits its
     * content again, as the mode says.
     */
    setMode(obj: FabricObject, mode: SizePreset): void;
    /** What a text does when its box is smaller than its content. */
    setOverflow(obj: FabricObject, overflow: TextOverflow): void;
    /** Padding of a container — one side, or "all" four. */
    setPadding(obj: FabricObject, side: string, value: number): void;
    /** Un groupe libre ou rangé (une pile) — la bascule ne fait rien sauter (cf. arrangement). */
    setArrangement(obj: FabricObject, arrangement: Arrangement): void;
    /**
     * Une forme devient un bloc : un container, même vide, en colonne — les objets qu'on y
     * glisse s'y rangent. Il épouse son contenu sans jamais descendre sous sa taille actuelle
     * (hug, plancher minSize). Glisser un objet sur une forme simple ne la change plus en
     * container : c'est ce geste-ci, ou grouper puis ranger. Dégrouper la rend simple.
     */
    makeContainer(obj: FabricObject): void;
    /** Cross-axis alignment of one child in its stack. */
    setAlignSelf(obj: FabricObject, value: string): void;
    /** Space between the children of a stack. */
    setGap(obj: FabricObject, value: number): void;
    /** Direction of a stack. */
    setFlexDirection(obj: FabricObject, direction: "column" | "row"): void;
    /** Cross-axis alignment of a stack's children. */
    setAlignItems(obj: FabricObject, value: string): void;
    /** Main-axis distribution of a stack's children. */
    setJustifyContent(obj: FabricObject, value: string): void;
    /**
     * Advance the DTL state machine for an externally-dragged object.
     * Call this on every dragover frame with the source object and the
     * cursor position in scene coordinates.
     *
     * The source's position is updated to follow the cursor.
     */
    tickExternalDrag(source: FabricObject, cursor: {
        x: number;
        y: number;
    }): void;
    /**
     * Commit the current DTL session from an external drag.
     * Call this on drop. No-op if no session is active (the caller should
     * handle the "simple add" case itself).
     *
     * Returns true if a session was committed, false otherwise.
     */
    commitExternalDrag(): boolean;
    /**
     * Rollback any in-progress DTL state from an external drag.
     * Call this on dragleave / cancel. Rolls back the session if anchored,
     * clears timers otherwise. The caller owns the source object and is
     * responsible for removing it from the canvas.
     */
    rollbackExternalDrag(): void;
    /**
     * Le geste en cours est abandonné (Échap, ou deux doigts qui prennent la main), `target`
     * déjà remis dans son état de départ : sa descendance l'y rejoint, la session de dépôt
     * rend ce qu'elle tenait, et plus aucune session ne suit ce geste — sans quoi le prochain
     * `object:modified` rejouerait le déplacement abandonné sur la descendance.
     */
    abandonGesture(target: FabricObject): void;
    /** Whether the DTL state machine is currently in ANCHORED phase. */
    get isAnchored(): boolean;
    /** Nothing is being dropped into a container (no timer, no session). */
    get isIdle(): boolean;
    /** Clean up event listeners. */
    dispose(): void;
    private onMovingBound;
    private onRotatingBound;
    private onModifiedBound;
    private onResizingBound;
    private onTextChangedBound;
    private onBeforeTransformBound;
    private setupEventListeners;
    private onMoving;
    /**
     * Les descendants des objets déplacés (un groupe, ou les objets d'une sélection multiple
     * — jamais dans la sélection, cf. SelectionManager) suivent la translation de `target`
     * depuis le début du geste. Sans relayout : dans une sélection, les positions des
     * containers sont relatives à elle.
     */
    private moveFollowers;
    /** Un container (bloc, groupe) ou une sélection qu'on tourne : la descendance tourne avec,
     *  comme un bloc — autour du centre de départ, depuis le début du geste. */
    private onRotating;
    private rotateFollowers;
    /**
     * Le début d'une transformation : un container pris par un coin garde son état de départ,
     * il va être mis à l'échelle avec son contenu (un bord règle sa boîte : StackResizeSession).
     */
    private onBeforeTransform;
    /** A text inside a container was edited → its ancestors adapt. */
    private onTextChanged;
    private onModified;
    private onResizing;
}

/**
 * Les styles mixtes d'un texte : ce qu'un texte porte par plage de caractères (`styles`
 * de Fabric) en plus de ses propriétés d'objet — police, graisse, italique, souligné,
 * couleur. La taille reste une propriété du texte entier (l'autofit la pilote).
 *
 * Un état de style résume une plage : chaque clé vaut la valeur commune, ou "mixed" quand
 * la plage n'est pas homogène. Les helpers ici sont purs ; les commandes (StyleCommands)
 * décident où un réglage s'applique (la plage sélectionnée, ou le texte entier).
 */
/** Les propriétés qu'une plage de caractères peut porter. */
declare const TEXT_STYLE_KEYS: readonly ["fontFamily", "fontWeight", "fontStyle", "underline", "fill"];
type TextStyleKey = (typeof TEXT_STYLE_KEYS)[number];
type TextStyleValue = string | number | boolean | undefined;
declare const MIXED = "mixed";
/** Le style d'une plage (ou du texte) : une valeur par clé, ou "mixed". */
type TextStyleState = Record<TextStyleKey, TextStyleValue | typeof MIXED>;
type StyleDeclaration = Partial<Record<TextStyleKey, TextStyleValue>>;
/** Le `styles` de Fabric à l'exécution (ligne → caractère → déclaration), ou sérialisé
 *  (plages `{ start, end, style }`). */
type CharStyles = Record<string, Record<string, StyleDeclaration>>;
/** Un poids compte comme gras à partir de 600. */
declare function isBold(weight: TextStyleValue | typeof MIXED): boolean;
/**
 * Résume des déclarations complètes (objet + caractère) en un état : la valeur commune
 * par clé, "mixed" sinon. Sans déclaration, chaque clé est `undefined`.
 */
declare function summarizeStyles(declarations: StyleDeclaration[]): TextStyleState;
/**
 * L'état d'un texte hors édition : ses propriétés d'objet, "mixed" là où des caractères
 * en dévient.
 */
declare function summarizeObject(object: StyleDeclaration, styles: CharStyles | undefined): TextStyleState;
/**
 * Les familles de police qu'utilisent ces calques, styles par caractère compris — ce
 * qu'il faut charger avant de les rendre. Descend dans les groupes.
 */
declare function fontFamiliesOf(layers: object[]): string[];

/** Un arrêt de dégradé : sa couleur (hex ou rgba) et sa position, de 0 à 1. */
interface GradientStop {
    color: string;
    offset: number;
}

/**
 * Aligner et répartir : la géométrie, en fonctions pures sur des boîtes (coordonnées scène,
 * alignées sur les axes). L'éditeur décide de la référence (la sélection, le container,
 * l'artboard) et de ce qui bouge ; ici, seulement de combien.
 */

type AlignEdge = "left" | "center" | "right" | "top" | "middle" | "bottom";
type DistributeAxis = "horizontal" | "vertical";
interface Delta {
    dx: number;
    dy: number;
}
/** L'axe d'un alignement : gauche, centre, droite sont horizontaux. */
declare function alignAxis(edge: AlignEdge): "x" | "y";
/** Le déplacement qui aligne `box` sur le bord (ou le centre) `edge` de `ref`. */
declare function alignDelta(box: Box, ref: Box, edge: AlignEdge): Delta;
/**
 * Les déplacements qui répartissent les boîtes à espace égal sur un axe : les deux
 * extrêmes restent en place, les autres se rangent entre elles dans leur ordre actuel.
 * Rendus dans l'ordre des boîtes reçues ; moins de trois boîtes : rien ne bouge.
 */
declare function distributeDeltas(boxes: Box[], axis: DistributeAxis): Delta[];

/**
 * Les entrées à fournir d'une page : tout ce que l'utilisateur final doit régler lui-même
 * avant de publier — une image à fournir (userSlots) ou un texte à personnaliser (userTexts).
 * Le miroir de `CompositionDocument::Bindings#pending_user_inputs` (apibots), qui fait foi.
 *
 * La lib dit l'ÉTAT (cet objet attend, de telle sorte, à tel endroit) et le dessine dans le
 * canvas ; ce que l'hôte en fait à côté — une bulle dans son style, un compteur, un verrou
 * d'enregistrement — est son affaire (`FabricEditor#onUserInputsChange`, `#clientRectOf`).
 */
type UserInputKind = "image" | "text";
/** Une entrée en attente, et sa boîte en coordonnées scène (le repère de getBoundingRect). */
interface UserInput {
    object: FabricObject;
    layerId?: string;
    kind: UserInputKind;
    /** La consigne de l'auteur (images) ; vide pour un texte, dont l'exemple est la consigne. */
    hint: string;
    rect: {
        left: number;
        top: number;
        width: number;
        height: number;
    };
}
/** La sorte d'entrée qu'un objet attend, ou null s'il n'attend rien. */
declare function userInputKindOf(obj: FabricObject): UserInputKind | null;
/** Les entrées en attente parmi des objets, dans l'ordre de la pile. */
declare function collectUserInputs(objects: FabricObject[]): UserInput[];

declare class CropMode {
    private readonly canvas;
    private readonly guideColor;
    private frame;
    private before;
    private drag;
    private saved;
    constructor(canvas: DesignCanvas, guideColor: string);
    get active(): boolean;
    get target(): ImageFrame | null;
    /** Entre en recadrage sur `frame` ; un recadrage en cours se valide d'abord. */
    start(frame: ImageFrame): void;
    /** Valide : le recadrage courant reste. */
    commit(): void;
    /** Annule : le recadrage d'avant revient. */
    cancel(): void;
    /** Recentre, échelle ×1 — sans sortir du mode. */
    reset(): void;
    /**
     * Deux doigts (gestures/pinch.ts) : l'image grossit avec leur écart, le point de la scène entre eux
     * (`focus`) reste en place. Le glisser que le premier doigt avait commencé est abandonné.
     * Rend le pas du geste — `k` fois l'écart de départ —, ou rien hors recadrage.
     */
    pinch(focus: {
        x: number;
        y: number;
    }): ((k: number) => void) | null;
    dispose(): void;
    private get fc();
    private fire;
    private end;
    private changed;
    private readonly onKeyDown;
    /** Le point de la scène dans le repère du cadre. */
    private toFrame;
    /** Le point du cadre à l'écran (pixels CSS du canvas). */
    private toScreen;
    /** Une unité d'écran en unités de cadre. */
    private frameUnit;
    private hitAt;
    private onDown;
    private onMove;
    private onUp;
    private cursorFor;
    private paint;
    /** Le liseré du cadre : la forme de découpe, tracée par-dessus (comme son contour). */
    private paintOutline;
}

declare const ROTATION_STEP = 15;
declare class GestureManager {
    private readonly editor;
    private current;
    private readonly onBeforeTransform;
    private readonly onMoving;
    private readonly onRotating;
    private readonly onEnd;
    constructor(editor: FabricEditor);
    /** Un geste est en cours (entre le départ et le relâchement). */
    get active(): boolean;
    /**
     * Annule le geste en cours : l'objet reprend sa place, sa taille et son angle ; la copie
     * de ⌥ s'efface ; la pile qui l'accueillait le rend. Faux sans geste.
     */
    cancel(): boolean;
    dispose(): void;
    private begin;
    /** ⇧ pendant un glisser : l'axe dominant depuis le départ, l'autre coordonnée reste. */
    private moving;
    /** Le cran de 15°, ou la rotation libre tant que ⇧ est tenu (lu au pas suivant). */
    private rotating;
    private end;
    private restoreSnap;
}

declare class PinchGesture {
    private readonly editor;
    private readonly touch;
    private pinch;
    private readonly surface;
    constructor(editor: FabricEditor, touch: TouchManager);
    dispose(): void;
    /** Deux doigts sont à l'œuvre. */
    get active(): boolean;
    private get fabricCanvas();
    private readonly onFingers;
    private beginPinch;
    /** Ce que ces deux doigts vont faire, là où ils se posent — rien, s'ils n'ont pas la main. */
    private pinchAction;
    /**
     * Deux doigts à vide : le zoom de la vue, demandé à l'hôte depuis celui du départ. Vue zoomée,
     * `anchor` — le point de la scène pris entre les doigts — est ramené sous eux à chaque pas.
     */
    private pinchView;
    /** Deux doigts sur un objet : il grandit et tourne (PinchSession), puis s'annonce modifié. */
    private pinchObject;
    /** Un point de l'écran (px client) dans la scène. */
    private scenePoint;
    private stepPinch;
    /** Un doigt se lève : le geste est fini — le doigt qui reste ne reprend rien. */
    private endPinch;
}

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

declare class TouchManager {
    private editor;
    /** Les deux doigts (pinch.ts). */
    readonly pinch: PinchGesture;
    /** L'état du lasso avant le toucher en cours (le recadrage le coupe aussi, de son côté). */
    private lasso;
    private panFrom;
    private _croppingAtDown;
    constructor(editor: FabricEditor);
    dispose(): void;
    /** Le premier doigt s'est posé pendant un recadrage (qu'il a pu valider en touchant à côté). */
    get croppingAtDown(): boolean;
    /** Le doigt posé ne déplacera plus la vue (deux doigts prennent la main). */
    stopPan(): void;
    private get fabricCanvas();
    private readonly onDownBefore;
    private readonly onDown;
    private readonly onMove;
    private readonly onUp;
}

/**
 * Éditeur d'images basé sur Fabric.js
 *
 * Coordonne les différents managers pour fournir une API unifiée
 * pour l'édition d'images avec calques.
 */
declare class FabricEditor {
    readonly canvas: DesignCanvas;
    readonly layers: LayerManager;
    readonly selection: SelectionManager;
    readonly masks: MaskManager;
    readonly persistence: PersistenceManager;
    readonly history: HistoryManager;
    readonly snapping: SnappingManager;
    readonly layout: LayoutManager;
    /** Le recadrage d'une image dans son cadre (CropMode). */
    readonly crop: CropMode;
    /** Les raccourcis : la table du canvas, plus ceux que l'hôte enregistre (ShortcutManager). */
    readonly shortcuts: ShortcutManager;
    /** Les gestes de souris avec une touche (⌥-dupliquer, ⇧-axe, cran de rotation, Échap). */
    readonly gestures: GestureManager;
    /** Le canvas au doigt : pas de lasso, déplacement de la vue zoomée, deux doigts (gestures/touch.ts, gestures/pinch.ts). */
    readonly touch: TouchManager;
    private config;
    private _displayScale;
    private _userZoom;
    private _resizeObserver;
    private _resizeCallbacks;
    private _refitCallbacks;
    private readonly styles;
    private readonly clipboard;
    private readonly commands;
    /** Largeur de l'artboard en coordonnées scène. */
    get width(): number;
    /** Hauteur de l'artboard en coordonnées scène. */
    get height(): number;
    constructor(canvasElement: HTMLCanvasElement, config: EditorConfig);
    private _initialized;
    /**
     * Async initialization: loads fonts from config if present.
     * Idempotent — safe to call multiple times.
     */
    init(): Promise<void>;
    /**
     * Register a callback to be called after each container resize (and initial fit).
     */
    onResize(callback: () => void): void;
    /**
     * Le container a changé de taille (une feuille s'ouvre, le clavier monte, la fenêtre est
     * redimensionnée) et le cadre a été recalé d'un coup, de `from` à `to` : à l'hôte d'adoucir
     * le saut, s'il le veut. Appelé après les callbacks d'onResize (ses couches sont déjà à leur
     * place), et seulement là : un zoom, un déplacement de la vue ou un changement de format
     * ne passent pas ici, et le premier ajustement non plus (rien n'a bougé).
     */
    onRefit(callback: (from: FrameRect, to: FrameRect) => void): void;
    /**
     * Clear all layers, ensure fonts are loaded, load new layers, and render.
     * Single entry point for both initial load and undo/redo restore.
     */
    replaceAllLayers(layers: LayerData[]): Promise<void>;
    private _replaceToken;
    /**
     * Current CSS scale applied by fitToContainer.
     */
    get displayScale(): number;
    /**
     * Resize the canvas buffer to fit inside its container and use
     * Fabric's viewportTransform to scale the content.
     *
     * This avoids CSS `transform: scale()` which causes sub-pixel blur.
     * The canvas buffer matches the display size exactly → pixel-perfect.
     */
    fitToContainer(): number;
    /**
     * Le format se décide en cours d'édition : l'artboard change de dimensions, les calques
     * restent en place — au caller de mettre à jour son document et son conteneur (ratio).
     */
    resizeArtboard(width: number, height: number): void;
    /**
     * Set user zoom level (1 = fit to container, >1 = zoom in).
     * Re-runs fitToContainer to apply the new scale.
     */
    setUserZoom(zoom: number): void;
    get userZoom(): number;
    /**
     * Le cadre du document à l'écran (px CSS, relatifs à l'élément canvas) — pour caler
     * dessus les couches HTML de l'hôte (iframe vidéo, fonds HTML, damier). Change à
     * chaque ajustement, zoom ou déplacement : voir onResize.
     */
    get frameRect(): FrameRect;
    /**
     * Plan de travail zoomé : la molette déplace la vue (le minimum pour atteindre le
     * hors-cadre ; les limites du déplacement viendront plus tard). Au doigt, c'est un glisser
     * à vide (gestures/touch.ts), et deux doigts à vide demandent le zoom (gestures/pinch.ts).
     */
    private installWorkspacePan;
    /** Déplace la vue du plan de travail (px écran) et prévient l'hôte, dont les couches suivent le cadre. */
    panView(dx: number, dy: number): void;
    /**
     * Double-clic sur une forme-image : son recadrage ; à vide, dans le cadre : celui du fond
     * de la page (le calque `bg`, inerte au ciblage), s'il est une image. Le double-clic d'un
     * texte (édition) ne passe pas ici : ce n'est pas un ImageFrame.
     */
    private installCropOnDoubleClick;
    /**
     * Un emoji tapé dans un document qui n'en avait pas : sa police arrive (emoji.ts), puis les
     * textes se remesurent — l'emoji du système, affiché en attendant, n'a pas la même chasse.
     */
    private installEmojiFontOnTyping;
    /** Le fond image de la page, si `point` tombe dans le cadre. */
    private backgroundFrame;
    /**
     * Observe the container for size changes and automatically re-fit.
     * Called automatically by init() when a container is configured.
     */
    private observeResize;
    /**
     * Returns positioning config for external controls (e.g. FabricControls).
     *
     * @param anchorEl - The positioned ancestor in which controls live.
     *                   Typically the flex-centering wrapper around the canvas box.
     */
    getControlsConfig(anchorEl: HTMLElement): {
        getContainer: () => HTMLElement;
        getDisplayScale: () => number;
        getCanvasOffset: () => {
            left: number;
            top: number;
        };
    };
    /**
     * Convertit des coordonnées du document vers des coordonnées CSS relatives à l'élément
     * canvas : l'échelle, plus la position du cadre (nulle hors plan de travail).
     */
    canvasToDisplayCoords(rect: {
        left: number;
        top: number;
        width: number;
        height: number;
    }): {
        left: number;
        top: number;
        width: number;
        height: number;
    };
    /**
     * Positionne un élément HTML par-dessus un objet Fabric.
     *
     * @param element - L'élément HTML à positionner (doit être dans le DOM, dans le container)
     * @param obj - L'objet Fabric sur lequel positionner l'élément
     * @param options.anchor - Point d'ancrage : "center", "top", "bottom", "left", "right"
     * @param options.offset - Espacement en pixels entre l'élément et l'objet (défaut: 0)
     * @param options.autoFlip - Bascule automatiquement top↔bottom ou left↔right si pas assez d'espace,
     *                           et passe à l'intérieur si pas de place des deux côtés (défaut: false)
     * @param options.clampToContainer - Contraint la position finale aux limites du container (défaut: false)
     */
    positionElementOverObject(element: HTMLElement, obj: FabricObject, options?: {
        anchor?: "center" | "top" | "bottom" | "left" | "right";
        offset?: number;
        autoFlip?: boolean;
        clampToContainer?: boolean;
    }): void;
    /**
     * Returns the bounding rect of a Fabric object as rounded pixel coordinates.
     */
    getObjectBounds(obj: FabricObject): {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    /**
     * Enable or disable canvas interactivity.
     * When disabled, discards selection and marks the canvas as non-interactive.
     * When enabled, discards selection (clean state) and optionally syncs visibility.
     */
    setInteractive(_enabled: boolean): void;
    /**
     * Initialise l'éditeur avec une image de fond et des calques optionnels
     */
    initialize(backgroundImageUrl: string, layers?: LayerData[]): Promise<void>;
    /**
     * Charge les polices personnalisées.
     * Une police qui échoue (URL morte, CORS…) est ignorée avec un warning :
     * le texte retombe sur la police par défaut au lieu de bloquer tout le rendu.
     */
    loadFonts(fonts: FontsConfig): Promise<void>;
    switchClip(): void;
    switchShape(): void;
    changeShape(shapeType: ShapeType): void;
    toggleOutline(): void;
    changeColor(color: string): void;
    changeOpacity(opacity: number): void;
    setStrokeEnabled(enabled: boolean): void;
    setStrokeWidth(width: number): void;
    setStrokeColor(color: string): void;
    setFillColor(color: string): void;
    setFillGradient(stops: GradientStop[], angleDeg: number): void;
    setCornerRadius(radius: number): void;
    changeFont(fontFamily: string, fontWeight?: string): void;
    setFontSize(size: number): void;
    setTextAlign(align: "left" | "center" | "right" | "justify"): void;
    toggleTextStyle(style: "bold" | "italic" | "underline"): void;
    /** Le style du texte sélectionné là où un réglage s'appliquerait (plage, curseur, texte). */
    textStyle(): TextStyleState | null;
    setShadow(opts: {
        color?: string;
        blur?: number;
        offsetX?: number;
        offsetY?: number;
    }): void;
    removeShadow(): void;
    copySelection(): void;
    pasteClipboard(): Promise<FabricObject[]>;
    /**
     * Le dessin de l'emplacement d'une image liée (imageSlots), dans la couleur de cet éditeur,
     * en data-URL : ce que l'hôte tient en main le temps de poser un cadre lié qui n'a pas de
     * valeur à montrer (aperçu de glisser, image de départ). Jamais une source de document.
     */
    imageSlotUrl(spec: BindingSpec): string;
    /**
     * Les entrées à fournir de la page — images à fournir, textes à personnaliser (userInputs) —
     * boîtes en coordonnées scène.
     */
    userInputs(): UserInput[];
    /**
     * Prévient l'hôte quand les entrées à fournir changent — apparition, disparition (un texte
     * personnalisé, un cadre rempli), consigne, boîte, visibilité, échelle ou cadrage : de quoi
     * (re)placer ses bulles, avec `clientRectOf`. Comparé à chaque rendu et à chaque
     * redimensionnement, appelé seulement sur changement (et une fois tout de suite). Rend la
     * fonction de désabonnement.
     */
    onUserInputsChange(callback: (inputs: UserInput[]) => void): () => void;
    /**
     * La boîte d'un objet À L'ÉCRAN, dans le repère de la fenêtre (celui de
     * getBoundingClientRect) : de quoi ancrer un élément de l'hôte — une bulle — contre un objet
     * du canvas. Calculée à l'appel : zoom, cadrage et place du canvas dans la page compris.
     */
    clientRectOf(obj: FabricObject): {
        x: number;
        y: number;
        left: number;
        top: number;
        right: number;
        bottom: number;
        width: number;
        height: number;
    };
    groupSelection(): FabricObject | null;
    selectAll(): FabricObject[];
    deselect(): void;
    nudgeSelection(dx: number, dy: number): boolean;
    cutSelection(): void;
    cloneInPlace(objects: FabricObject[]): Promise<FabricObject[]>;
    duplicateSelection(): Promise<FabricObject[]>;
    ungroupSelection(): FabricObject[];
    alignSelection(edge: AlignEdge): void;
    distributeSelection(axis: DistributeAxis): void;
    deleteSelection(): void;
    /**
     * Trouve l'image ou ImageFrame situé sous un point donné (coordonnées canvas)
     * Retourne null si aucune image n'est trouvée
     */
    findImageAtPoint(x: number, y: number): FabricImage | ImageFrame | null;
    /**
     * Trouve la cible d'une image de la toolbox sous un point : le plus haut objet opaque
     * (une forme la prend en fond, une forme-image remplace la sienne — voir rulesOf). Il
     * peut ne pas réagir (verrouillé, groupe de paths) : DropHandler n'arme alors pas le
     * remplacement, et l'image est ajoutée.
     */
    findDropTargetAtPoint(x: number, y: number, exclude?: FabricObject): FabricObject | null;
    /**
     * Nettoie les ressources
     */
    dispose(): void;
    /**
     * Étend FabricObject pour inclure layerId dans la sérialisation
     */
    private static _toObjectExtended;
    private extendFabricObject;
}

declare function forgetFontMeasures(family: string): void;

interface EmojiFont {
    family: string;
    /** La source CSS de la face, comme pour toute police : `url(https://…)`. */
    url: string;
}
/** Ce texte porte-t-il un emoji ? */
declare function hasEmoji(text: unknown): boolean;
/** L'hôte déclare sa police d'emojis (ou la retire). La même déclarée deux fois ne recharge rien. */
declare function declareEmojiFont(font: EmojiFont | null): void;
/**
 * Charge la police d'emojis si l'hôte en a déclaré une. Rend `true` quand elle est prête : les
 * textes déjà mesurés sont alors à remesurer. Un seul chargement par page, quel que soit le
 * nombre d'appelants.
 */
declare function ensureEmojiFont(): Promise<boolean>;

/**
 * Canvas de preview readonly — la version dépouillée, pour vignettes et posters.
 *
 * StaticCanvas : pas d'upper canvas (le calque d'interaction doublerait la mémoire pixel),
 * pas d'écouteurs DOM, pas de sélection ni de controls — et LayerManager.add ne sélectionne
 * jamais faute de setActiveObject. Aucun manager (layout, guides, snapping, historique)
 * n'est instancié : la mémoire se réduit au buffer du canvas et aux objets.
 *
 * Comme DesignCanvas, sépare l'espace design (celui des layers) de la taille d'affichage :
 * fitToSize dimensionne le buffer et pose le viewportTransform.
 *
 * `guideColor` : la couleur d'édition de l'hôte, la même que celle de FabricEditor — les images
 * à fournir s'y dessinent (icône seule, pas d'invite). Sans elle, la couleur par défaut.
 */
declare class PreviewCanvas extends StaticCanvas {
    readonly designWidth: number;
    readonly designHeight: number;
    constructor(el: HTMLCanvasElement, opts: {
        width: number;
        height: number;
        guideColor?: string;
    } & Record<string, any>);
    /**
     * `contain` : le buffer épouse le design réduit (letterbox géré par le parent).
     * `cover` : le buffer épouse le conteneur, le design centré déborde — le crop est fait par
     * le canvas lui-même (un object-fit CSS étirerait le bitmap).
     */
    fitToSize(containerW: number, containerH: number, fit?: "contain" | "cover"): number;
    /**
     * Cadre la vue sur le CONTENU — l'union des boîtes des objets, avec une marge relative —
     * dans le buffer tel que fitToSize l'a dimensionné. Pour un document dont la page est un
     * espace de travail et non un format (un sticker) : la vignette montre le calque, pas le
     * vide autour. Sans objet, la vue de la page reste.
     */
    fitToContent(padding?: number): void;
    /**
     * Remplace le contenu par ces layers et rend — l'unique verbe d'une preview.
     *
     * Anti-flicker : la désérialisation (chargement d'images compris) se fait AVANT le clear,
     * puis clear + add + renderAll dans la même tâche — clear() efface les pixels
     * immédiatement (clearContext), le rendu synchrone interdit toute frame blanche entre les
     * deux. Les rendus concurrents se départagent par jeton : le dernier appelé gagne.
     */
    showLayers(layers: LayerData[], { relayout }?: {
        relayout?: boolean;
    }): Promise<void>;
    private _showToken;
}

/** Un guide : un trait sur l'axe `axis` (x : vertical, y : horizontal) à la coordonnée
 *  `at`, de `from` à `to` sur l'autre axe. `center` : il joint deux centres ; `page` : sa
 *  cible est la page — les deux ensemble, c'est « centré sur la page », le repère rouge. */
interface SnapGuide {
    axis: "x" | "y";
    at: number;
    from: number;
    to: number;
    center?: boolean;
    page?: boolean;
}

/**
 * Manages ephemeral visual guides (overlays) on a Fabric canvas.
 *
 * All colors are derived from a single base color passed at construction.
 *
 * Provides both low-level primitives (addLine, addRect) and
 * high-level presets for common guide patterns (layout margins,
 * snap lines, hover hints).
 *
 * Each consumer gets its own CanvasGuides instance — guides from
 * different owners don't interfere with each other.
 */
declare class CanvasGuides {
    private canvas;
    private objects;
    private color;
    /** Derived colors (computed once from base color). */
    private strokeColor;
    private fillLight;
    private hatchPattern;
    constructor(canvas: DesignCanvas, color?: string);
    /** Add a line guide. */
    addLine(coords: [number, number, number, number], opts?: {
        stroke?: string;
        strokeWidth?: number;
        strokeDashArray?: number[];
    }): void;
    /** Add a rectangle guide (highlight zone, margin indicator, etc.). */
    addRect(opts: {
        left: number;
        top: number;
        width: number;
        height: number;
        fill?: string | Pattern;
        stroke?: string;
        strokeWidth?: number;
        strokeDashArray?: number[];
    }, insertAbove?: FabricObject): void;
    /** Remove all guides added by this instance. */
    clear(): void;
    /** Clear + render in one call (common pattern). */
    clearAndRender(): void;
    /** Whether this instance currently has guides on the canvas. */
    get hasGuides(): boolean;
    /**
     * Draw a hatched overlay (same style as margin guides) covering an
     * arbitrary rectangle.  Useful anywhere a region needs to be visually
     * "claimed" — e.g. hinting that a shape is about to become a container.
     */
    showHatchOverlay(rect: {
        left: number;
        top: number;
        width: number;
        height: number;
    }, insertAbove?: FabricObject): void;
    /**
     * Show a dashed hover hint around a shape (used during PENDING state
     * in drag-to-layout to signal that anchoring is about to happen).
     *
     * When `insertAbove` is provided, guides are inserted in the z-order
     * just above that object instead of on top of everything — this
     * prevents the overlay from covering the shape's children.
     */
    showHintHighlight(shape: FabricObject, insertAbove?: FabricObject): void;
    /**
     * Show layout guides: a dashed outline around the container,
     * hatched overlays for each non-zero margin zone, and anchor
     * indicators (`<-->`) on the edges where the child is pinned.
     */
    showLayoutGuides(container: FabricObject, child: FabricObject): void;
    /**
     * Show insert-session guides: a dashed container outline + a hatched
     * gap indicator between the new child and its nearest neighbor.
     * No margin-to-edge indicators (those are for ContainerizeSession).
     */
    showInsertGuides(container: FabricObject, children: FabricObject[], direction: "column" | "row"): void;
    /**
     * Draw a `<-->` anchor indicator: a line with chevrons at each end.
     *
     * - "horizontal": draws left-to-right from (x, y) with given length
     * - "vertical": draws top-to-bottom from (x, y) with given length
     */
    private addAnchorArrow;
    /**
     * Show snap alignment lines (horizontal/vertical) spanning the full canvas.
     */
    /**
     * Les guides de l'aimant d'un déplacement (SnappingManager, src/snap.ts) : un pointillé
     * fin à l'écran quel que soit le zoom, qui joint l'objet et sa cible et dépasse un peu
     * de chaque côté. Le centre de la PAGE (`center` + `page`) se dit autrement, dans la même
     * couleur : un trait plein d'un bord à l'autre, et une croix de 9 px au centre de l'objet
     * — on voit qu'on est centré, sur un axe ou les deux.
     */
    showSnapGuides(guides: SnapGuide[], zoom: number, center?: {
        x: number;
        y: number;
    }): void;
    /** Une croix de `size` de côté, centrée sur `at`, dans la couleur des guides. */
    private addCross;
    showSnapLines(guides: Array<{
        orientation: "horizontal" | "vertical";
        position: number;
    }>): void;
}

/**
 * Payload describing what is being dragged from an external source
 * (e.g. an HTML toolbox panel). The kind determines the drop capabilities:
 *
 * | kind  | drop on canvas | replace on hover | layout sessions |
 * |-------|----------------|------------------|-----------------|
 * | image | ✓              | ✓                | ✗               |
 * | text  | ✓              | ✗                | ✓               |
 * | shape | ✓              | ✗                | ✓               |
 */
type DragPayload = {
    kind: "image";
    url: string;
    opts?: Partial<ImageLayerOptions>;
} | {
    kind: "text";
    opts?: Partial<TextLayerOptions>;
} | {
    kind: "shape";
    shapeType: ShapeType;
    opts?: Partial<ShapeLayerOptions>;
}
/** Une image à fournir (userSlots) : se lâche comme une image — une forme ou une image
 *  survolée devient le cadre, sinon un cadre est posé. */
 | {
    kind: "userSlot";
    opts?: Partial<ShapeLayerOptions> & {
        hint?: string;
    };
};
/**
 * Ce qu'un drop a produit : un calque ajouté, ou la cible remplacée — `object` est alors le
 * calque qui l'occupe désormais (une forme remplie devient une forme-image, une image
 * devenue cadre une forme). null : rien n'a été posé (hors artboard, annulation, erreur).
 */
type DropResult = {
    kind: "add" | "replace";
    object: FabricObject;
};
interface DropHandlerConfig {
    /** Délai avant d'activer le mode remplacement (ms) */
    hoverDelay?: number;
    /** Fonction pour obtenir une URL à partir d'un fichier (blob URL ou upload) */
    getImageUrl: (file: File) => string;
    /**
     * Un fichier lâché depuis le bureau, résolu par l'hôte : l'upload, et l'identité qui en
     * résulte (imageMeta). L'aperçu (getImageUrl) s'affiche sans attendre ; le cadre se sauve
     * sans source jusqu'à ce que celle-ci le remplace en place.
     */
    resolveFile?: (file: File) => Promise<{
        url: string;
        imageMeta?: ImageMeta;
    }>;
    /**
     * Un fichier du bureau lâché : l'hôte peut le prendre (true) avant que le DropHandler le
     * pose — le fond au bord de l'artboard, par exemple (resolveFileInto reste à sa disposition).
     */
    onFile?: (file: File, e: DragEvent) => boolean;
    /** Élément HTML à afficher comme overlay (sera cloné). Prioritaire sur overlayContent. */
    overlayElement?: HTMLElement | undefined;
    /** Contenu HTML de l'overlay de remplacement (défaut: "Remplacer"). Ignoré si overlayElement est fourni. */
    overlayContent?: string;
    /** Callback après ajout/remplacement réussi */
    onSuccess?: () => void;
    /** Callback en cas d'erreur */
    onError?: (error: unknown) => void;
    /**
     * Le bord de l'artboard pendant qu'on glisse une image DU CANVAS : l'hôte dit si le
     * pointeur est dans sa bande du fond (`near` — le remplacement ne s'arme pas là), montre
     * son cue (`cue`), et prend le lâcher (`take` : l'image devient le fond ; vrai si prise —
     * le calque glissé est alors retiré du canvas). Un emplacement d'image (imageSlots) n'a
     * que la bande : `take` reçoit un cadre sans image, son binding fait le fond.
     */
    canvasEdge?: {
        near: (e: MouseEvent) => boolean;
        cue?: (near: boolean) => void;
        take: (source: FabricObject, e: MouseEvent) => boolean | Promise<boolean>;
    };
}
/** L'image qu'un calque du canvas porte — ce qu'il donnerait s'il venait de la toolbox. */
declare function canvasImageSource(obj: FabricObject): {
    url: string;
    imageMeta: ImageMeta;
} | null;
/**
 * Gère le drag & drop sur le canvas Fabric.js
 *
 * Supports images (native file drop + URL), text, and shapes.
 *
 * Image-specific behaviour:
 * - Drop rapide (< hoverDelay sur une cible) : ajoute une nouvelle image
 * - Drop après attente (>= hoverDelay sur une cible) : remplace l'image survolée
 *
 * Text & shape drops are always "add at position" — no replace mode.
 *
 * Une image DÉJÀ sur le canvas agit comme une image de la toolbox quand on la glisse
 * (object:moving) : au-dessus d'une forme ou d'une forme-image, le même « Remplacer » se
 * pose après la même attente, et le lâcher remplit la cible de son image — le calque glissé
 * disparaît. Une pile reste l'affaire de DragToLayout (la session d'insertion) ; la bande
 * du fond, celle de l'hôte (canvasEdge).
 */
declare class DropHandler {
    private editor;
    private state;
    private config;
    private dropZone;
    private drag;
    private moving;
    private lastPointer;
    private boundHandleDragOver;
    private boundHandleDragLeave;
    private boundHandleDrop;
    private boundOnCanvasMoving;
    private boundOnCanvasUp;
    constructor(editor: FabricEditor, config: DropHandlerConfig);
    /**
     * Attache les event listeners sur l'élément drop zone
     */
    attach(dropZone: HTMLElement): void;
    /**
     * Détache les event listeners (drop zone et canvas) et nettoie l'état
     */
    detach(): void;
    /**
     * Drop an image by URL. Replaces the hovered target if the replace timer
     * has armed (shape → conversion en ImageFrame masqué, image → nouvelle
     * source), otherwise adds a new image at the drop position.
     *
     * Single image-drop path: used by completeDrag (toolbox drags) and by
     * the native file drop handler.
     *
     * Returns the result so the caller can act on it (e.g. register the new object).
     */
    dropImage(url: string, e?: DragEvent, opts?: Partial<ImageLayerOptions>): Promise<DropResult | null>;
    /**
     * Arm an external drag with a payload. Creates the Fabric object that
     * follows the cursor, off-canvas; it manifests on the canvas on the
     * first trackPointer call. For images the object is a cosmetic preview
     * loaded asynchronously — the drop works even if it hasn't loaded yet.
     */
    prepareDrag(payload: DragPayload): void;
    /**
     * Complete the armed drag:
     * - image → replaces the hovered target if replace mode armed, else adds
     * - text/shape → commits the layout session if anchored, else adds at cursor
     *
     * Returns what the drop produced (see DropResult), or null.
     */
    completeDrag(e?: DragEvent): Promise<DropResult | null>;
    /**
     * Suspend the armed drag: rolls back any layout session and removes the
     * manifested object from the canvas, but keeps the drag armed so it can
     * resume if the cursor re-enters. Call on dragleave.
     */
    suspendDrag(): void;
    /**
     * Cancel the armed drag entirely. Call on dragend / abort.
     */
    cancelDrag(): void;
    /** Whether an external drag is currently armed. */
    get isExternalDrag(): boolean;
    private reset;
    /**
     * Track the pointer during a drag (native file or armed external drag).
     * Routes by capability: manifests and moves the armed object, drives the
     * layout state machine, and/or tracks the hover-to-replace target.
     * The caller is responsible for calling preventDefault() on the event.
     */
    trackPointer(e: DragEvent): void;
    /** La cible sous le pointeur : un changement relance l'attente avant « Remplacer ». */
    private trackHoverTarget;
    /** Un pas de glisser natif : une image du canvas au-dessus d'une cible, ou dans la bande du fond. */
    private onCanvasMoving;
    /** Le lâcher d'un glisser natif : la cible armée prend l'image, ou l'hôte prend le fond. */
    private onCanvasUp;
    /** Le glisser natif quitte notre périmètre (une pile l'a pris) : plus de cible, plus de cue. */
    private leaveCanvasDrag;
    /** Le calque glissé est entré dans sa cible : il quitte le canvas. */
    private removeSource;
    private handleDragOver;
    private handleDragLeave;
    private handleDrop;
    /**
     * La vraie source d'un fichier déjà affiché (url de session) : l'upload de l'hôte
     * (resolveFile), puis remplacement EN PLACE — le cadre garde sa géométrie, et ne se sauve
     * pas sans elle (source en attente). Public : l'hôte s'en sert pour les cadres qu'il pose
     * lui-même à partir d'un fichier (le fond).
     */
    resolveFileInto(object: FabricObject, file: File): Promise<void>;
    private extractImageFile;
    private activateReplaceMode;
    private clearTimer;
    private clearHighlight;
    /**
     * Met en surbrillance une cible : un voile sombre et le texte « Remplacer » ; sélectionnée
     * pour montrer ses contrôles — sauf pendant un glisser natif (`select` faux), où la
     * sélection est l'objet qu'on tient.
     */
    private highlightTarget;
    /**
     * Crée les overlays : un Rect Fabric (pour épouser le clipPath) + un élément HTML (pour le texte)
     */
    private createOverlay;
    /**
     * Crée l'overlay par défaut si aucun élément n'est fourni
     */
    private createDefaultOverlay;
    /**
     * Restaure le style original d'une cible et supprime l'overlay
     */
    private restoreTargetStyle;
    /**
     * Supprime les overlays (Fabric + HTML)
     */
    private removeOverlay;
    /**
     * True if dropping at `e` would put at least one pixel of the object on
     * the artboard. Without an object (image not yet loaded, native file),
     * falls back to a point-in-artboard test on the cursor.
     */
    private intersectsCanvas;
    /**
     * Cosmetic preview for an image drag: the real image, scaled like
     * addImage would (300px max), semi-transparent, and excluded from
     * drop-target detection.
     */
    private createImagePreview;
    /**
     * Lâcher une image à fournir, comme une image : la cible armée (forme, forme-image)
     * devient le cadre ; sinon — ou si elle ne peut pas (image legacy) — un cadre est posé
     * au point de drop.
     */
    dropUserSlot(e?: DragEvent, opts?: Partial<ShapeLayerOptions> & {
        hint?: string;
    }): DropResult | null;
    /** L'aperçu d'un cadre à fournir, translucide comme celui d'une image. */
    private createUserSlotPreview;
    private createDragObject;
}

interface Lockable {
    lockMode: LockMode$1;
    lockContent: boolean;
    applyLockMode(mode: LockMode$1): void;
    getLockMode(): LockMode$1;
    getNextLockMode(): LockMode$1;
    isPositionLocked(): boolean;
    isStyleLocked(): boolean;
    isContentLocked(): boolean;
}

declare class FabRect extends Rect$1 implements Lockable {
    static type: string;
    static customProperties: string[];
    lockMode: LockMode$1;
    lockContent: boolean;
    applyLockMode: (mode: LockMode$1) => void;
    getLockMode: () => LockMode$1;
    getNextLockMode: () => LockMode$1;
    isPositionLocked: () => boolean;
    isStyleLocked: () => boolean;
    isContentLocked: () => boolean;
    constructor(options?: Partial<TOptions<RectProps>>);
    setCornerRadius(radius: number): void;
    getCornerRadius(): number;
    /** Corner resize: free resize on both axes (no ratio lock). */
    /**
     * Coin : proportions gardées, le facteur passe dans width/height (jamais dans un scale),
     * depuis la taille de départ du geste. Un container y ajoute son contenu (ScaleSession).
     */
    handleCornerResize(transform: any, x: number, y: number): boolean;
    /** Edge resize: single-axis width or height change. */
    handleEdgeResize(transform: any, x: number, y: number): boolean;
    setSize(w: number, h: number): void;
}

declare class FabCircle extends Circle implements Lockable {
    static type: string;
    static customProperties: string[];
    lockMode: LockMode$1;
    lockContent: boolean;
    applyLockMode: (mode: LockMode$1) => void;
    getLockMode: () => LockMode$1;
    getNextLockMode: () => LockMode$1;
    isPositionLocked: () => boolean;
    isStyleLocked: () => boolean;
    isContentLocked: () => boolean;
    /** Natural diameter — stays fixed, scale absorbs sizing. */
    private _naturalSize;
    constructor(options?: Partial<TOptions<CircleProps>>);
    /** Corner resize: uniform scaling (aspect ratio locked). */
    handleCornerResize(transform: any, x: number, y: number): boolean;
    /** Edge resize: single-axis stretch, absorbed into scale. */
    handleEdgeResize(transform: any, x: number, y: number): boolean;
    setSize(w: number, h: number): void;
}

declare class FabPath extends Path implements Lockable {
    static type: string;
    static customProperties: string[];
    lockMode: LockMode$1;
    lockContent: boolean;
    applyLockMode: (mode: LockMode$1) => void;
    getLockMode: () => LockMode$1;
    getNextLockMode: () => LockMode$1;
    isPositionLocked: () => boolean;
    isStyleLocked: () => boolean;
    isContentLocked: () => boolean;
    private _naturalW;
    private _naturalH;
    constructor(path: string | any[], options?: Partial<TOptions<PathProps>>);
    /** Corner resize: uniform scaling (aspect ratio locked). */
    handleCornerResize(transform: any, x: number, y: number): boolean;
    /** Edge resize: single-axis stretch, absorbed into scale. */
    handleEdgeResize(transform: any, x: number, y: number): boolean;
    setSize(w: number, h: number): void;
    /**
     * Create a FabPath from raw path data (normalized `d` + optional authored fill).
     * The authored fill wins over options.fill: callers pass their GENERIC default
     * there (LayerManager's DEFAULT_SHAPE_FILL) — a colorless path takes it, an authored one
     * keeps its charte color. Recoloring happens on the object afterwards, never here.
     *
     * Dimension logic:
     * - Both width & height: scale to fill both
     * - Only width: scale height proportionally
     * - Only height: scale width proportionally
     * - Neither: longest axis = 300px
     */
    static fromPathData(pathData: ShapePathData, options?: Partial<TOptions<PathProps>>): FabPath;
    /** Scale to the requested box (see fromPathData) — natural dims stay untouched. */
    fitTo(width?: number, height?: number): void;
    /**
     * Create a FabPath from the injected shape registry (mono-path entries only —
     * multi-path artwork goes through createPathsShape, and is never a clip).
     */
    static createFromCatalog(shapeId: string, options?: Partial<TOptions<PathProps>>): FabPath;
}

/**
 * Un groupe de paths : une forme multi-régions (un SVG de charte, un logo) qui se déplace,
 * se redimensionne et se colore d'un bloc — la couleur va à chaque path enfant, le groupe
 * lui-même n'en peint aucune. Il porte les propriétés de calque comme les autres formes,
 * pour que `layerType: "shape"` survive à la sérialisation : un `fabric.Group` nu les
 * perdait au save, et la forme redevenait « autre » (sans couleur ni contour) au
 * rechargement. Enregistré sous "Group" : tout groupe du stock se relit en FabGroup, le
 * type dans les documents ne change pas.
 */
declare class FabGroup extends Group {
    static customProperties: string[];
    /** La couleur commune des enfants ; null quand ils diffèrent (une œuvre polychrome). */
    commonFill(): TFiller | string | null;
    /** Une seule couleur pour tout le groupe : un logo bicolore s'aplatit, c'est le choix fait. */
    setFill(fill: TFiller | string): void;
}

/**
 * Crée un FabRect, optionnellement avec coins arrondis via rx/ry.
 */
declare function createRect(options?: Partial<TOptions<RectProps>>): FabRect;
/**
 * Crée un FabCircle
 */
declare function createCircle(options?: Partial<TOptions<CircleProps>>): FabCircle;
/**
 * @legacy Use createPathShape("heart", ...) instead.
 */
declare function createHeart(options?: Partial<TOptions<PathProps>>): FabPath;
/**
 * @legacy Use createPathShape("hexagon", ...) instead.
 */
declare function createHexagon(options?: Partial<TOptions<PathProps>>): FabPath;
/**
 * Crée un FabPath à partir d'un ShapePath normalisé.
 * Factory générique — remplace createHeart/createHexagon.
 */
declare function createPathShape(shapeId: string, options?: Partial<TOptions<PathProps>>): FabPath;
/**
 * Crée une image avec les contrôles de crop
 */
declare function createImage(url: string, options?: Record<string, unknown>): Promise<FabricImage>;
interface CreateShapeOptions {
    fill?: string;
    stroke?: string;
    left?: number;
    top?: number;
    height?: number;
    width?: number;
}
/**
 * Crée une forme depuis ses données de paths (le payload de la toolbox les porte
 * inline — l'asset devient du contenu à l'insertion, jamais une référence).
 *
 * 1 path → FabPath ordinaire (fill d'auteur prioritaire, recolorable, cf.
 * FabPath.fromPathData). N paths → FabGroup de FabPath : l'œuvre polychrome, recolorable d'un bloc, à
 * ses couleurs d'auteur, sélectionnée/scalée d'un bloc. Les positions relatives
 * viennent des coordonnées des paths (espace normalisé 100x100 partagé) : chaque
 * enfant est replacé sur son pathOffset — le centre de sa bbox dans cet espace.
 */
declare function createPathsShape(paths: ShapePathData[], options?: CreateShapeOptions & {
    id?: string;
    strokeWidth?: number;
}): FabPath | FabGroup;
/**
 * Factory générique pour créer une forme par son type.
 *
 * width/height sont optionnels :
 * - rect/rounded/circle : default 300x300
 * - path shapes : une seule dimension donnée → l'autre est calculée
 *   proportionnellement ; aucune → axe principal = 300
 */
declare function createShape(shapeType: ShapeType, options?: CreateShapeOptions): FabRect | FabCircle | FabPath | Group;
interface ShapeCatalogEntry {
    id: ShapeType;
    /** SVG path `d` attribute for preview rendering, or null for built-in primitives. */
    path: string | null;
    /** viewBox to use when rendering the preview SVG (e.g. "0 0 100 100"). */
    viewBox: string;
}
/**
 * Built-ins + mono-path registry entries, with preview data. Multi-path artwork
 * is deliberately absent: this catalog feeds the clip cycling (a clip wants ONE
 * region) and the legacy shape wheel — the insertion palette lives host-side.
 */
declare function getShapeCatalog(): ShapeCatalogEntry[];
/**
 * @legacy Shape switching is no longer supported.
 */
declare function switchShape(obj: FabricObject, nextShapeType: ShapeType): FabRect | FabCircle | FabPath | Group;

/**
 * @legacy Use the injected shape registry (registerShapes) instead.
 * These raw path strings are kept only for backward compatibility
 * with legacy createHeart/createHexagon/clipStrategies.
 */
declare const HEART_PATH = "M 0 13 Q -1 13 -4 11 C -12 5 -17 -3 -12 -10 C -9 -14 -2 -13 0 -7 C 2 -13 9 -14 12 -10 C 17 -3 11 5 4 11 Q 1 13 0 13 Z";
declare const HEXAGON_PATH = "M-2 -23.3453C-0.7624 -24.0598 0.7624 -24.0598 2 -23.3453L19.2176 -13.4047C20.4552 -12.6902 21.2176 -11.3697 21.2176 -9.9406V10.4406C21.2176 11.8697 20.4552 13.1902 19.2176 13.9047L2 23.8453C0.7624 24.5598 -0.7624 24.5598 -2 23.8453L-19.2176 13.9047C-20.4552 13.1902 -21.2176 11.8697 -21.2176 10.4406V-9.9406C-21.2176 -11.3697 -20.4552 -12.6902 -19.2176 -13.4047L-2 -23.3453Z";

/**
 * @legacy Shape cycling UI. Built on top of getShapeCatalog().
 */

/**
 * Retourne la forme suivante dans le cycle
 */
declare function nextShape(currentId?: ShapeType): ShapeType;
/**
 * Vérifie si un ID est une forme valide
 */
declare function isValidShape(id: string): id is ShapeType;
/**
 * Retourne la liste des formes disponibles
 */
declare function getAvailableShapes(): ShapeType[];

/**
 * Règlement des capacités : pour un objet, « que fais-je quand… » et « quelles
 * options je propose ». Le code pose ses questions ici au lieu de tester des types
 * (layerType, instanceof) ou des verrous chacun de son côté.
 *
 * La sorte d'objet décide des réactions ; l'état les affine :
 * - hors-jeu (fond legacy, calque inerte, objet de l'éditeur) : aucune réaction ;
 * - verrou de position : plus de style ni de place dans la pile, seules les options
 *   d'image restent (le placeholder reçoit son image) ;
 * - verrou total : plus rien ;
 * - image à fournir (userSlots) : la forme propose l'image et la prend en fond, quel que
 *   soit son verrou — c'est tout son contrat.
 *
 * Être container n'est pas une sorte d'objet : c'est la capacité d'accueillir (`hosts`)
 * plus l'état d'avoir des enfants.
 *
 * C'est le seul endroit qui lit `layerType` (toujours écrit sur les objets : il est
 * sauvegardé dans les documents).
 *
 * Plan : apibots docs/plans/object-capabilities.md.
 */

/**
 * - `text` : un texte
 * - `shape` : rect, cercle, path (catalogue), groupe de paths
 * - `imageShape` : une forme dont le fond est une image (ImageFrame) — mêmes capacités
 *   qu'une forme, sauf la couleur de fond ; remplace son image au lieu de la prendre
 * - `legacyImage` : image brute d'avant les ImageFrame (le fond legacy, notamment)
 * - `other` : tout le reste (groupes, objets de l'éditeur)
 */
type ObjectKind = "text" | "shape" | "imageShape" | "legacyImage" | "other";
/** Ce que fait l'objet d'une image lâchée depuis la toolbox. */
type ToolboxImageReaction = "fill" | "replaceImage";
interface ObjectRules {
    kind: ObjectKind;
    /** Image lâchée depuis la toolbox : la prendre en fond, remplacer la sienne, ou rien. */
    onToolboxImage: ToolboxImageReaction | null;
    /** Un objet traîné au-dessus : l'accueillir comme enfant (devenir container). */
    hosts: boolean;
    /** Options proposées par la toolbox (`image` : remplacer, recadrer). */
    options: ControlOption[];
    /** Changer de style : couleur, police, contour, opacité, découpe. */
    restyles: boolean;
    /** Changer de place dans la pile : monter, descendre, passer en fond. */
    restacks: boolean;
    /** Être supprimé. */
    deletes: boolean;
}
interface RulesQuery {
    /**
     * Les réactions de la sorte d'objet, verrou ignoré. Pour la recherche de cible d'un
     * drop : un objet verrouillé reste opaque (une image lâchée sur une image verrouillée
     * ne va pas remplir la forme cachée dessous) — c'est l'armement qui lit le verrou.
     */
    ignoreLock?: boolean;
}
declare function kindOf(obj: FabricObject): ObjectKind;
declare function rulesOf(obj: FabricObject, { ignoreLock }?: RulesQuery): ObjectRules;

interface NormalizedShapePath {
    d: string;
    fill?: string;
    stroke?: string;
    /** Normalisé dans la boîte 100x100, comme le `d`. */
    strokeWidth?: number;
    /** Seulement quand le path le déclare : nonzero est le défaut. */
    fillRule?: "evenodd";
}
interface NormalizedShape {
    id: string;
    paths: NormalizedShapePath[];
    /** Largeur réelle du dessin dans la boîte 100x100. */
    width: number;
    /** Hauteur réelle du dessin dans la boîte 100x100. */
    height: number;
    viewBox: string;
}
/**
 * Parse + normalise un fichier SVG. `id` = nom de la forme (basename du fichier).
 * Lève une Error au premier contenu hors périmètre.
 */
declare function normalizeShape(id: string, svgContent: string, warn?: (msg: string) => void): NormalizedShape;

/**
 * Calcule les facteurs d'anti-scale pour maintenir les proportions d'un clip
 * sur un objet étendu de manière non-uniforme.
 *
 * Quand un objet est étiré (scaleX !== scaleY), les clips appliqués seraient
 * également étirés. Cette fonction calcule les facteurs de compensation
 * pour que le clip garde ses proportions.
 *
 * @param obj - L'objet Fabric avec des propriétés scaleX et scaleY
 * @returns Tuple [scaleX, scaleY] pour compenser le scale de l'objet
 *
 * @example
 * // Objet étiré horizontalement (scaleX: 2, scaleY: 1)
 * antiScale(obj) // Retourne [0.5, 1] pour compenser
 */
declare function antiScale(obj: FabricObject): [number, number];

/**
 * @legacy Replaced by ImageFrame's own clip system (_applyClip, applyClipShape, cycleClipShape).
 * These standalone clip functions use on("scaling") (old model).
 * Rewired to use the new shape factories underneath.
 */

/**
 * Applique un clip circulaire à un objet
 */
declare function addCircleClip(obj: FabricObject): void;
/**
 * Applique un clip en forme de cœur à un objet
 */
declare function addHeartClip(obj: FabricObject): void;
/**
 * Applique un clip hexagonal à un objet
 */
declare function addHexagonClip(obj: FabricObject): void;
/**
 * Passe au clip suivant dans le cycle des formes
 */
declare function switchClip(obj: FabricObject): void;
/**
 * Applique un clip spécifique à un objet
 */
declare function applyClip(obj: FabricObject, shapeType: ShapeType): void;

/**
 * Ajoute les contrôles de crop personnalisés à un objet image
 */
declare function addCropControls(obj: FabricObject): FabricObject;
/**
 * Retire les contrôles de crop d'un objet
 */
declare function removeCropControls(obj: FabricObject): void;

/**
 * Résultat de la conversion d'un layer en HTML
 */
interface HtmlLayerOutput {
    /** Le HTML du layer */
    html: string;
    /** Les fonts requises (noms de famille) */
    fonts?: string[];
}
/**
 * Options pour le rendu HTML global
 */
interface HtmlRenderOptions {
    /** Largeur du canvas */
    width: number;
    /** Hauteur du canvas */
    height: number;
    /** URL de l'image de fond */
    backgroundImage?: string;
    /** Classe CSS à ajouter au container */
    containerClass?: string;
    /** Générer les imports Google Fonts */
    includeGoogleFonts?: boolean;
}

/**
 * Convertit un tableau de layers Fabric en HTML
 *
 * @param layers Les données des layers (telles que retournées par serialize())
 * @param options Options de rendu (dimensions, background, etc.)
 * @returns Le HTML complet prêt à être affiché
 *
 * @example
 * ```typescript
 * const html = fabricToHtml(layers, {
 *   width: 800,
 *   height: 600,
 *   backgroundImage: 'https://example.com/bg.jpg',
 *   includeGoogleFonts: true
 * });
 * ```
 */
declare function fabricToHtml(layers: LayerData[], options: HtmlRenderOptions): string;
/**
 * Convertit un seul layer en HTML (utile pour des updates partiels)
 */
declare function layerToHtmlStandalone(layer: LayerData, zIndex: number): HtmlLayerOutput;

/**
 * Les badges de cadre — brutalistes : un rectangle net, collé au contour, sans arrondi. Ils
 * accompagnent le CADRE, pas le calque : ils ne s'affichent qu'avec lui (survol ou
 * sélection), comme une étiquette du cadre.
 *
 * Ils sont peints sur le canvas PRINCIPAL, juste avant que fabric y dessine les contrôles de
 * l'objet actif : les poignées passent par-dessus, quel que soit le badge. Un badge de plus =
 * un `BadgeLabeler` de plus — rien à dessiner, rien à ordonner.
 */
/** Ce qu'un objet affiche en badge, ou null. */
type BadgeLabeler = (obj: FabricObject) => string | null;
/**
 * Peint un badge au coin haut-gauche du cadre. Il réutilise la position que fabric a déjà
 * calculée pour ses poignées : `oCoords` est en espace écran (viewportTransform et zoom
 * compris) — c'est ce qui le fait suivre à toutes les échelles.
 */
declare function drawFrameBadge(ctx: CanvasRenderingContext2D, obj: FabricObject, label: string, color: string): void;
/** Les labels d'un objet réunis en un seul badge (dédoublonnés), ou null. */
declare function badgeLabel(obj: FabricObject, labelers: BadgeLabeler[]): string | null;

/**
 * Les unités d'un texte — ses lignes, ses mots ou ses caractères — et leur rendu séparé :
 * ce qu'un moteur d'animation (creatorstudio) anime une par une, au lieu d'une image du
 * texte entier.
 *
 * Fabric reste seul maître de la mise en page (retours à la ligne, alignement, styles
 * mixtes, autofit) : les unités se lisent dans ses mesures (`__charBounds`), et une unité
 * se rend en rejouant le rendu normal du texte, filtré sur sa plage de caractères. Les
 * glyphes sont donc dessinés exactement comme dans l'image entière : l'union des tuiles,
 * recomposée, est cette image au pixel près.
 *
 * Les unités PARTITIONNENT le texte : chaque caractère affiché appartient à une unité et
 * une seule (un mot emporte les espaces qui le suivent, un caractère aussi ; les espaces
 * d'ouverture vont à la première unité). Les boîtes d'une même ligne se touchent sans se
 * recouvrir — c'est ce qui permet de découper aussi le fond de texte et les soulignés.
 *
 * Limites connues : une ligature (texte sans espacement de caractères — la lib en pose
 * toujours un) est rompue par un découpage qui passe au milieu ; un fond de texte
 * (`textBackgroundColor`, que l'éditeur n'offre pas) peut garder un liseré d'un pixel entre
 * deux lignes. Un texte tourné se repose en rééchantillonnant ses tuiles : bords un peu
 * plus doux qu'un rendu direct, que `resolution` compense.
 *
 * Coordonnées : le repère local du texte, origine en son centre (celui de `_render`), sans
 * sa transformation. `textUnitTiles` renvoie la matrice qui y ramène le canvas.
 */

type TextUnitKind = "line" | "word" | "char";
interface TextUnitBox {
    x: number;
    y: number;
    w: number;
    h: number;
}
/** Une unité : sa plage de graphèmes [start, end) et une boîte par ligne affichée. */
interface TextUnit {
    index: number;
    start: number;
    end: number;
    text: string;
    boxes: TextUnitBox[];
}
/** La tuile d'une boîte d'unité : son image, à `box` (marge comprise), en repère local. */
interface TextTile {
    box: TextUnitBox;
    part: TextLayerPart;
    canvas: HTMLCanvasElement;
}
interface TextUnitTiles {
    units: (TextUnit & {
        tiles: TextTile[];
    })[];
    /** Les couches peintes, dans l'ordre d'empilement. */
    parts: TextLayerPart[];
    /** Repère local du texte → canvas (la `calcTransformMatrix` de l'objet). */
    matrix: TMat2D;
    /** La résolution des tuiles (pixels de tuile par unité locale). */
    resolution: number;
}
/**
 * Les unités d'un texte, dans l'ordre de lecture. Un mot coupé par le retour à la ligne
 * (mot trop long) reste un mot, avec une boîte par morceau.
 */
declare function textUnits(text: object, kind: TextUnitKind): TextUnit[];
/**
 * Les couches d'un texte, dans l'ordre où Fabric les peint : `under` (fond de texte,
 * souligné), `glyphs`, `over` (surligné, barré). Une animation qui déplace ses unités garde
 * l'ordre d'empilement en posant toutes les couches `under`, puis les `glyphs`, puis les
 * `over` : le fond d'un mot ne passe jamais sur le débord d'un glyphe voisin.
 */
type TextLayerPart = "under" | "glyphs" | "over";
/** Les couches que ce texte peint vraiment (les glyphes toujours). */
declare function textParts(text: object): TextLayerPart[];
interface RenderRangeOptions {
    /** Les boîtes de la plage : le fond et les décorations y sont coupés. */
    clip?: TextUnitBox[];
    /** La couche à peindre (toutes par défaut). */
    part?: TextLayerPart | "all";
}
/**
 * Dessine la plage [start, end) d'un texte, comme `text.render(ctx)` dessinerait le texte
 * entier (transformation, opacité, ombre, contour compris) : seuls les glyphes de la plage
 * sont tracés ; le fond de texte et les décorations sont coupés aux boîtes de la plage.
 *
 * Le cache de l'objet est contourné le temps du rendu (il porte le texte entier).
 */
declare function renderTextRange(text: object, ctx: CanvasRenderingContext2D, start: number, end: number, { clip, part }?: RenderRangeOptions): void;
/**
 * La marge d'une tuile autour de sa boîte : ce qu'un glyphe peut déborder de sa chasse
 * (italique, jambage, accent) — un tiers de la plus grande police du texte —, plus le
 * contour et l'ombre.
 */
declare function tilePadding(text: object): number;
/**
 * Les tuiles d'un texte : par unité, une image par boîte et par couche peinte (`textParts`),
 * marge comprise, rendue dans le repère local du texte (non tourné). Pour les poser, le
 * consommateur applique `matrix` à un conteneur, y place chaque tuile à `tile.box`, et
 * empile les couches dans l'ordre `under`, `glyphs`, `over`.
 *
 * Un texte ni tourné ni retourné a ses tuiles et ses coupes calées sur la grille de pixels
 * du canvas : reposées telles quelles, elles redonnent son image au pixel près.
 *
 * `resolution` : pixels de tuile par unité locale (1 : la taille du document).
 */
declare function textUnitTiles(text: object, kind: TextUnitKind, { resolution, pad }?: {
    resolution?: number;
    pad?: number;
}): TextUnitTiles;

/**
 * Deux états d'auteur d'un objet absent de la sortie (apibots : un calque masqué par sa
 * condition de visibilité pour le sujet d'aperçu, et ses descendants). L'hôte les pose et les
 * retire d'après ce qu'il sait ; la lib ne fait que les rendre.
 *
 * - Un **fantôme** est rendu à 22 % : sélectionnable, déplaçable, dans le flux de sa pile —
 *   l'objet révélé pour être réglé.
 * - Un objet **éclipsé** n'est ni dessiné, ni atteignable au pointeur, ni compté par le layout
 *   (hors du flux de sa pile, hors de la boîte d'un groupe libre) : le canvas montre ce que le
 *   rendu montrera, les voisins se resserrent. C'est l'état par défaut d'un masqué ; l'hôte
 *   le signale à côté (une pastille) et le révèle en fantôme à la demande.
 *
 * Jamais sérialisés : ni `ghost` ni `eclipsed` ne sont dans `toObject`, un instantané
 * d'historique ou un export n'en portent pas la trace — l'hôte les repose après chaque
 * chargement.
 */
declare const GHOST_OPACITY = 0.22;
declare function isGhost(obj: FabricObject): boolean;
/** Pose ou retire le fantôme ; rend true si l'état a changé (à l'hôte de redessiner). */
declare function setGhost(obj: FabricObject, ghost: boolean): boolean;
declare function isEclipsed(obj: FabricObject): boolean;
/** Pose ou retire l'éclipse ; rend true si l'état a changé (à l'hôte de relancer le layout et
 *  de redessiner — l'objet entre ou sort du flux). */
declare function setEclipsed(obj: FabricObject, eclipsed: boolean): boolean;

declare function displayFill(obj: FabricObject): string | null;
/** Pose ou retire la couleur d'affichage ; rend true si elle a changé (à l'hôte de redessiner). */
declare function setDisplayFill(obj: FabricObject, fill: string | null): boolean;

/**
 * Les images à fournir (apibots, plan user-image-slots) : un cadre que l'utilisateur final
 * doit remplir lui-même. C'est un binding `image.src` de scope `user` — pas d'expression,
 * une consigne :
 *
 *   bindings: { "image.src": { scope: "user", hint: "Photo de l'équipe" } }
 *
 * `expand!` et `interpolate!` n'évaluent pas ce scope : le cadre traverse la chaîne
 * intact, et tant qu'il est en attente le document n'est pas résolu (pas de rendu).
 *
 * Le cadre est une FORME (rect, cercle, path) : elle prend en fond l'image qu'on lui
 * lâche, comme toute forme (règlement : `onToolboxImage: "fill"`). En attente, elle se
 * dessine en damier avec une icône d'upload et une invite — dans son propre rendu, pas en overlay, pour
 * que les aperçus (vignettes de pages, PreviewCanvas) montrent aussi le trou à combler.
 * Remplie, le binding passe `resolved` et reste comme provenance.
 */
declare const USER_SCOPE = "user";
declare const USER_SLOT_FIELD = "image.src";
/** Le binding d'image à fournir, s'il est en attente. */
declare function userSlotBinding(obj: FabricObject): BindingSpec | null;
declare function isUserSlot(obj: FabricObject): boolean;
declare function userSlotHint(obj: FabricObject): string;

/**
 * Les textes à personnaliser (apibots, PROJ-915) : un texte que l'utilisateur final doit
 * réécrire lui-même avant de publier. C'est un binding `text` de scope `user` — pas
 * d'expression, rien ne s'interpole : le texte du calque est l'EXEMPLE (« Ville »), écrit par
 * l'auteur.
 *
 *   { type: "Textbox", text: "Ville", bindings: { text: { scope: "user" } } }
 *
 * À ne pas confondre avec un texte lié (`{ expr: "$VILLE", scope: "company" }`), que le
 * serveur remplit seul : un champ porte l'un ou l'autre binding, jamais les deux.
 *
 * Deux lecteurs, un même geste (taper dans le texte), deux sens — c'est l'hôte qui dit lequel
 * (`EditorConfig.authorsUserInputs`) :
 * - l'AUTEUR écrit l'exemple : ses frappes ne règlent rien, le texte reste à personnaliser ;
 * - l'utilisateur final le PERSONNALISE : la première frappe qui change le texte passe le
 *   binding `resolved`, qui reste comme provenance.
 *
 * Le texte reste éditable quel que soit son verrou, avant comme après (c'est son contrat,
 * cf. locking). En attente, il porte un liseré pointillé dans la couleur d'édition — dans son
 * propre rendu, comme le damier d'une image à fournir, pour que les aperçus le montrent aussi.
 */
declare const USER_TEXT_FIELD = "text";
/** Le binding de texte à personnaliser, s'il est en attente. */
declare function userTextBinding(obj: FabricObject): BindingSpec | null;
declare function isUserText(obj: FabricObject): boolean;
/** Un texte confié à l'utilisateur final, en attente ou déjà personnalisé : il s'édite quel
 *  que soit son verrou. */
declare function isUserOwnedText(obj: FabricObject): boolean;

/**
 * Les emplacements d'image (apibots : les médias dynamiques) : un cadre dont la source est
 * LIÉE. Le binding dit ce que l'image sera, par `media` — le rang d'une photo du sujet (compté
 * à partir de 1), `"each"` pour celle de l'itération, `"draw"` pour une image tirée, ou le nom
 * d'une image du lecteur (`"avatar"`, `"logo"`) :
 *
 *   bindings: { "image.src": { scope: "subject", media: 3 } }
 *   bindings: { "image.src": { scope: "company", media: "avatar" } }
 *
 * Le binding EST l'information « ici viendra telle image » : le document ne stocke aucune
 * source à côté, et surtout pas un dessin d'exemple. Le rendu s'en déduit — tant que rien ne
 * vient remplir le cadre (ImageFrame#showValue, l'expansion côté hôte), il se dessine
 * lui-même : un aplat dans la couleur d'édition, un disque, et le repère de ce qu'il attend
 * (le rang de la photo, `i` pour l'itération, `?` pour une image tirée, un pictogramme pour
 * une image nommée).
 *
 * Comme les images à fournir (userSlots, le scope `user`), le dessin est dans le rendu de
 * l'objet, pas en overlay : les aperçus (PreviewCanvas, vignettes) le montrent aussi.
 *
 * Une source liée par une expression de l'hôte (`expr`, sans `media`) est aussi un
 * emplacement : la lib n'en sait rien de plus, elle la dessine en photo.
 */
declare const IMAGE_SLOT_FIELD = "image.src";
/** `media` de l'image de l'itération courante (page ou séquence répétée). */
declare const EACH_MEDIA = "each";
type SlotGlyph = "photo" | "person";
/** Ce qu'un emplacement affiche en son centre. */
type SlotMark = {
    label: string;
} | {
    glyph: SlotGlyph;
};
/** Le binding d'image liée en attente — hors images à fournir (scope `user`, cf. userSlots). */
declare function imageSlotBinding(obj: FabricObject): BindingSpec | null;
/** Le repère d'un emplacement : le rang d'une photo, `i` pour l'itération, `?` pour une image
 *  tirée, sinon un pictogramme — une personne pour l'avatar, une photo par défaut. */
declare function slotMark(spec: BindingSpec): SlotMark;
/**
 * Dessine un emplacement de `width` × `height` centré sur l'origine du repère courant : le
 * dégradé de la couleur d'édition (clair en haut à gauche), un disque, le repère en blanc.
 * Proportionnel au cadre : un emplacement se lit pareil en vignette et plein écran.
 */
declare function drawImageSlot(ctx: CanvasRenderingContext2D, width: number, height: number, mark: SlotMark, color?: string): void;
/**
 * Le dessin d'un emplacement en image (data-URL carrée) : ce qu'un geste de l'hôte tient en
 * main le temps de poser le cadre (aperçu de glisser, image de départ) — jamais une source
 * de document, le cadre posé la lâche (ImageFrame#clearSource).
 */
declare function imageSlotDataUrl(mark: SlotMark, color?: string, size?: number): string;

/**
 * La couleur de l'éditeur quand l'hôte n'en donne pas (`guideColor`) : sélection, liseré du
 * cadre, médias à fournir, recadrage.
 */
declare const DEFAULT_GUIDE_COLOR = "#d946ef";
/**
 * Les guides d'aimantation et de mise en page, quand l'hôte ne donne pas de `guideColor` : le
 * magenta franc des outils de design (Canva, Figma) — un code que les gens reconnaissent.
 */
declare const DEFAULT_SNAP_GUIDE_COLOR = "#ff00ff";

export { type AlignEdge, type AlignItems, type AlignSelf, type Arrangement, type BadgeLabeler, type BindingLabels, type BindingSpec, type Bindings, type Box, CANVAS_SHORTCUTS, CanvasGuides, type CatalogShape, type CatalogShapeInput, type ChildData, type ClipData, type ContainerData, ContainerizeSession, type ControlOption, type Crop, CropMode, CustomTextbox, DEFAULT_GUIDE_COLOR, DEFAULT_SNAP_GUIDE_COLOR, DRAW_MEDIA, type Delta, DesignCanvas, type DistributeAxis, type DragPayload, DropHandler, type DropHandlerConfig, type DropResult, EACH_MEDIA, type EditorConfig, type EmojiFont, FabCircle, FabGroup, FabPath, FabRect, FabricEditor, type FlexDirection, type FontConfig, type FontsConfig, type FrameRect, FreeResizeSession, GHOST_OPACITY, GestureManager, type GestureShortcut, type GradientStop, HEART_PATH, HEXAGON_PATH, type HistoryCallbacks, HistoryManager, type HistoryState, type HtmlLayerOutput, type HtmlRenderOptions, IMAGE_SLOT_FIELD, type ImageFit, ImageFrame, type ImageLayerOptions, InsertChildSession, type JustifyContent, type KeyShortcut, LAYER_PROPS, type LayerData, LayerManager, type LayoutData, LayoutManager, type LayoutManagerCallbacks, type LayoutParents, type LayoutSession, type LockMode$1 as LockMode, type Lockable, MAX_CROP_SCALE, MIN_PAD, MIXED, MaskManager, type MediaLabels, type Modifier, NO_CROP, type NormalizedShape, type NormalizedShapePath, type ObjectControlsConfig, type ObjectKind, type ObjectRules, PendingUploadsManager, PersistenceManager, type Platform, PreviewCanvas, ROTATION_STEP, type RenderRangeOptions, ResizeSession, type ResizeSnapResult, type SaveOptions, type SaveResult, ScaleSession, type SelectionCallbacks, type SelectionKind, SelectionManager, type ShapeCatalogEntry, type ShapeLayerOptions, type ShapePathData, type ShapeType, type ShortcutContext, type ShortcutEntry, type ShortcutGroup, ShortcutManager, type ShortcutManagerOptions, type ShortcutScope, type SizeMode, type SizePreset, type SizingData, type SlotGlyph, type SlotMark, type SnappingConfig, SnappingManager, StackResizeSession, TEXT_STYLE_KEYS, type TextLayerOptions, type TextLayerPart, type TextOverflow, type TextStyleKey, type TextStyleState, type TextStyleValue, type TextTile, type TextUnit, type TextUnitBox, type TextUnitKind, type TextUnitTiles, type ToolId, type ToolboxImageReaction, type TreeLayer, USER_SCOPE, USER_SLOT_FIELD, USER_TEXT_FIELD, type UserInput, type UserInputKind, type WorkspaceOptions, addCircleClip, addCropControls, addHeartClip, addHexagonClip, alignAxis, alignDelta, antiScale, applyClip, applyLockMode, badgeLabel, bindingBadgeLabel, canvasImageSource, clampTopLeft, clipDataFor, collectUserInputs, createCircle, createDropSession, createHeart, createHexagon, createImage, createPathShape, createPathsShape, createRect, createShape, cropFromRect, declareEmojiFont, detectPlatform, displayFill, distributeDeltas, drawBindingBadge, drawFrameBadge, drawImageSlot, ensureEmojiFont, fabricToHtml, fitFreeContainer, fontFamiliesOf, forgetFontMeasures, formatCombo, formatModifier, getAvailableShapes, getCatalogShape, getLockMode, getNextLockMode, getShapeCatalog, hasEmoji, hasExceededOffset, hasPendingBindings, imageSlotBinding, imageSlotDataUrl, initYoga, isBold, isContentLocked, isCropped, isEclipsed, isFreeContainer, isGhost, isKeyShortcut, isMonoPath, isPositionLocked, isStyleLocked, isUserOwnedText, isUserSlot, isUserText, isValidShape, kindOf, layerToHtmlStandalone, layoutChildren, layoutDescendants, layoutParents, layoutRoot, mediaLabel, nextShape, normalizeShape, panCrop, parseCombo, pendingBindings, photoRect, pointInObject, registerShapes, registeredShapes, removeCropControls, renderTextRange, rulesOf, runLayout, scaledSize, selectionKindOf, setDisplayFill, setEclipsed, setGhost, setTextContent, slotMark, stackBlock, stackParentOf, summarizeObject, summarizeStyles, switchClip, switchShape, textParts, textUnitTiles, textUnits, tilePadding, toolsFor, topLeft, unionBox, userInputKindOf, userSlotBinding, userSlotHint, userTextBinding, wrapContainerAroundChild, yogaLayout, zoomCrop };
