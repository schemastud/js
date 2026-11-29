import * as _schemastud_seam from '@schemastud/seam';
import { SchemaNode, FormIntentBus, WidgetRegistry, SchemaFetcher } from '@schemastud/seam';
import { FacetsTransport, FilterSchema, FilterVariants, FilterOption, SavedFilter, SavedFilterQueryParameters, FacetsPrimitives, UseUrlState } from '@schemastud/facets';
import * as react from 'react';
import { ReactNode, ComponentType } from 'react';
import { WidgetProps } from '@rjsf/utils';
import { StatTone } from '@schemastud/ui';

type FrameLayoutWidth = '3xl' | '4xl' | '5xl' | '6xl';
/**
 * Canvas — the flat/dotted background treatment (ticket 02 §3: MasterDetail is the
 * "dotted" grammar; SingleColumn/SubNavColumn are flat). Authored as the STRUCTURAL
 * cascade twin of the color tokens (ticket 36 / apocryphon
 * `satellite-re-treatment-is-a-deployment-root-cascade`): a plug states its grammar
 * DEFAULT by setting `[data-canvas]` on its own container and painting via the
 * `canvas-surface` utility, which reads `--canvas-bg` off the cascade. It never
 * hardcodes a `dotted-bg` pattern — so a deployment root (or satellite) that sets
 * `[data-canvas]` higher up re-treats it with zero JS.
 */
type FrameLayoutCanvas = 'flat' | 'dotted';
interface SingleColumnProps {
    width?: FrameLayoutWidth;
    className?: string;
    children: ReactNode;
}
interface SubNavItem {
    key: string;
    label: string;
}
interface SubNavColumnProps {
    nav: SubNavItem[];
    active: string;
    onSelect: (key: string) => void;
    children: ReactNode;
    width?: FrameLayoutWidth;
    className?: string;
}
/**
 * How the detail region is presented (ticket 02 §3 / ticket 05):
 *  • `inline` — side-by-side, always visible; detail sticks on scroll.
 *  • `panel`  — a persistent first-class docked panel that stays open (image 8 /
 *    scaffold-pack); the owner-preferred shape. Does not displace the master.
 *  • `sheet`  — a TRANSIENT overlay, docked right, dismissible. Per ticket 05 it
 *    CONTRIBUTES into the mainframe `overlay` slot rather than inventing a second
 *    overlay path: when the host injects a `SidePanel` (bind to
 *    `FramePrimitives.SidePanel` — ticket 03's Layer-2 slot, which the mainframe
 *    wires to its Layer-3 `overlay` core slot), the detail routes through it and
 *    does NOT nest its own portal. Absent a host `SidePanel` (standalone / Storybook)
 *    it falls back to the foundation `@schemastud/ui` Sheet.
 */
type DetailPresentation = 'inline' | 'panel' | 'sheet';
/**
 * Responsive-collapse policy (orthogonal to `presentation`, ticket 02 cross-cutting
 * axes): below `breakpoint` the two panes fold to one column, either
 *  • `stack` — detail stacks under the master (works everywhere; the default), or
 *  • `sheet` — detail detaches into a right Sheet (ar22), reusing the same overlay
 *    path as `presentation="sheet"`.
 */
type CollapseMode = 'stack' | 'sheet';
/**
 * The host overlay a `sheet` detail routes through. Bind to
 * `FramePrimitives.SidePanel`; the mainframe contributes it into its `overlay` core
 * slot so the sheet does not nest its own portal (ticket 03/05).
 */
type FrameLayoutSidePanel = ComponentType<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title?: ReactNode;
    children: ReactNode;
}>;
interface MasterDetailProps {
    master: ReactNode;
    detail: ReactNode;
    /** Detail presentation (default `inline`). See {@link DetailPresentation}. */
    presentation?: DetailPresentation;
    /** Below-breakpoint fold policy (default `stack`). See {@link CollapseMode}. */
    collapse?: CollapseMode;
    /** The fold breakpoint (default `md`). `lg` for the wider two-pane grammars. */
    breakpoint?: 'md' | 'lg';
    width?: FrameLayoutWidth;
    /**
     * Canvas treatment (default `dotted` — MasterDetail is ticket 02 §3's dotted
     * grammar). Authored off the `[data-canvas]` cascade; a satellite re-defaults it
     * per-deployment by setting the attribute at the root. See {@link FrameLayoutCanvas}.
     */
    canvas?: FrameLayoutCanvas;
    className?: string;
    /**
     * Whether the detail sheet is open. Used only by the `sheet` overlay path
     * (`presentation="sheet"`, or `collapse="sheet"` once folded). Controlled when
     * provided; uncontrolled otherwise (opens whenever `detail` is non-null). Ignored
     * by the inline/panel presentations, which are always visible.
     */
    sheetOpen?: boolean;
    onSheetOpenChange?: (open: boolean) => void;
    /** Accessible title for the detail sheet (overlay path only). */
    sheetTitle?: ReactNode;
    sheetDescription?: ReactNode;
    /**
     * Host overlay for the `sheet` path — bind to `FramePrimitives.SidePanel` so the
     * detail contributes into the mainframe `overlay` slot instead of a self-portaling
     * foundation Sheet (ticket 05). Absent, the `@schemastud/ui` Sheet is used.
     */
    SidePanel?: FrameLayoutSidePanel;
}
type FrameLayoutVariant = 'single' | 'subnav' | 'master-detail';
type FrameLayoutProps = ({
    variant?: FrameLayoutVariant | null;
} & SingleColumnProps) | ({
    variant: 'subnav';
} & SubNavColumnProps) | ({
    variant: 'master-detail';
} & MasterDetailProps);
declare function FrameLayout({ variant, ...rest }: FrameLayoutProps): react.JSX.Element;

/**
 * The seven render contexts, in three subject grains:
 *
 *  - property   `edit`, `detail`, `list-column`, `row-cell` — one field of one record;
 *               live under a property pointer.
 *  - record     `list-item` — one whole record (a card body, a row); lives at pointer "".
 *  - collection `summary`, `overview` — the whole collection, compressed to figures
 *               (`summary`) or expanded to a card with a body (`overview`); also at "".
 *
 * "A summary of THIS record" is `list-item`, not a new context. The PHP projector
 * refuses a record or collection context on a property, so the client never sees one
 * under a property pointer.
 *
 * These are frame's OWN contexts. A host or package may register more (frame-foundation
 * 86, 91): see {@link FrameContext} and the kit's context registry (`contextRegistry.ts`).
 */
type KnownFrameContext = 'edit' | 'detail' | 'list-column' | 'list-item' | 'row-cell' | 'summary' | 'overview';
/**
 * A render context: one of frame's seven, or any context a host or package registered in
 * its kit (decision 86, ruling item 6). `string & {}` keeps the seven completing in an
 * editor while a host context type-checks with no cast. What actually exists at run time
 * is the kit's context registry, not this type.
 */
type FrameContext = KnownFrameContext | (string & {});
/**
 * Per-node participation entry. `widget` is a NAME only (never a component) —
 * component resolution happens client-side through the seam registry.
 */
interface NodeParticipation {
    participates: boolean;
    widget?: string;
    options?: Record<string, unknown>;
    sort?: number;
    label?: string;
    inheritsBinding?: boolean | string;
    heavyweight?: boolean;
}
/**
 * The per-resource contexts manifest. `byNode` keys: "" = resource root, carrying
 * every class-level declaration (`list-item`, `summary`, `overview`, and the
 * `#[RowActions]` `list-column` entry); any other key = a property key. `inherits`
 * is the cascade graph on the wire; `known` echoes the enabled contexts.
 */
interface ContextManifest {
    byNode: Record<string, Partial<Record<FrameContext, NodeParticipation>>>;
    inherits: Partial<Record<FrameContext, FrameContext[]>>;
    known: FrameContext[];
    /**
     * The resource's declared inner-layout grammar (ticket 31) — the FrameLayout
     * socket's `variant` token, emitted off the PHP `#[AdminResource(layout: …)]`.
     * A host resolves the surface's layout straight from the manifest with
     * `<FrameLayout variant={manifest.layout ?? undefined} …>`. `null`/absent = the
     * resource is layout-agnostic; the socket falls back to `SingleColumn` (ticket 09).
     * Optional so existing manifests (and hand-built fixtures) still typecheck.
     */
    layout?: FrameLayoutVariant | null;
    /**
     * Where this resource's create affordance lives — the RESOLVED value the shells read.
     *
     *  - `'frame'` — frame's list toolbar emits the "New …" button. Today's behaviour, and the
     *    default wherever the field is absent (an older server, a hand-built fixture).
     *  - `'host'` — frame emits none: either the resource is not creatable at all, or its
     *    declaration says the host's own chrome owns the affordance.
     *
     * It rides the per-resource context manifest rather than `AdminResourceDefinition` for the
     * same reason `layout` does: a shell is handed its `ContextManifest` and not the definition,
     * and this is a presentation fact about the surface, not a new capability. Resolving the two
     * inputs SERVER-side (`creatable === false ⇒ 'host'`, else the declared slot) is what keeps
     * the client from carrying a second spelling of `creatable` that could drift from the first.
     *
     * ⚠️ It gates only frame's OWN toolbar. A host Toolbar slot receives it as
     * `ToolbarSlotProps.framesCreate` and is free to ignore it — see that prop's docblock for the
     * two live host toolbars that would have been deleted had this been folded into `canCreate`.
     */
    createAffordance?: 'frame' | 'host';
    /**
     * What this resource calls ONE record — the noun a create affordance puts after "New"
     * ("New scaffold pack"), RESOLVED server-side from the declared `singularLabel` or, absent
     * one, the plural display label inflected.
     *
     * It rides this block rather than the definition for the same reason `layout` and
     * `createAffordance` do — a shell is handed its manifest and never the definition — and it
     * is resolved server-side because the client has neither the label nor an inflector. That
     * is precisely why frame's own toolbar has been offering "New scaffold-packs": the raw
     * resource KEY was the only noun it had.
     *
     * Optional, and absent/empty falls back to the key, so every pre-existing manifest and
     * hand-built fixture renders exactly as before.
     */
    singularLabel?: string;
    /**
     * What THIS ACTOR may do to this resource — the axis every other field on this block lacks.
     *
     * `createAffordance`, `creatable`, `deletable` and `editable` all describe the RESOURCE: may
     * this be created at all, whose chrome owns the button. None of them describes who is asking,
     * so a shell driven by them alone renders a "New entry" button and a column of "Delete entry"
     * buttons to a reader holding nothing but `view`. Measured at `~/Herd/beam` on 2026-09-05:
     * exactly that, 13 delete buttons for a member.
     *
     * Resolved SERVER-side (`ResourceAuthorizer::capabilities()`) by the same object the write
     * endpoint asks, so an offered button and the 403 behind it cannot disagree. Already ANDed
     * with the resource flags, so a `deletable: false` resource reports `delete: false` no matter
     * what the actor holds — the shell reads one field per verb and never recombines two.
     *
     * ⚠️ This is **advisory**. It exists to stop offering controls that cannot work; it is not the
     * gate. The gate is the endpoint, which re-checks with the real record and 403s. A host wires
     * this into the injected {@link FrameCan} rather than the shells reading it directly, because
     * `can` is the seam frame already calls and a host may have a richer answer than the manifest's
     * class-level one.
     *
     * Absent (an older server, a hand-built fixture) ⇒ a host's `can` falls back to whatever it did
     * before, so nothing that exists today changes shape.
     */
    can?: {
        create?: boolean;
        update?: boolean;
        delete?: boolean;
        /**
         * Per declared action key: may THIS ACTOR press it (ADR-0005). Answered server-side by the
         * producer with the rule the action's own URL enforces. A shell draws an action only where
         * this is `true` — absent or `false` hides it — and the URL still refuses a wrong answer.
         */
        actions?: Record<string, boolean>;
    };
    /**
     * The resource's declared ACTIONS (ADR-0005), riding this block for the reason `layout` does: a
     * shell is handed its manifest, never the definition. Absent for a resource that declares none.
     */
    actions?: ResourceActionDefinition[];
    /** Actor-readable Collection choices for a resource backed by multiple Collections. */
    collections?: ResourceCollectionAddress[];
}
/**
 * Frame's OWN seven contexts, in wire order: the seed of every kit's context registry, and the
 * `known` a fixture uses for a host that registers nothing (86 Q15). Not the set that exists at
 * run time: read the kit's context registry for that.
 */
declare const KNOWN_CONTEXTS: FrameContext[];
/**
 * The cascade edges, in the single-parent form the resolver consumes:
 *
 *  - `row-cell` inherits `edit`'s binding unless the node opts out
 *    (inheritsBinding:false) or the parent binding is heavyweight (suppressed).
 *  - `overview` inherits `summary`'s binding unless the node opts out, so a resource
 *    that declares only a summary still renders an honest overview card.
 *
 * The wire `inherits` block carries the same edges as arrays. These are frame's OWN two
 * edges, seeded into every kit's context registry as one-element fallback lists (86 Q15);
 * the resolver, the cards and the vocabulary writer read the registry, never this constant.
 */
declare const INHERITS: Partial<Record<FrameContext, FrameContext>>;

/**
 * The resource-key type map (ruling 03). Empty here; a host registers its generated map onto it, in a `.ts` module
 * (the beam shell stamp writes it as `resources/js/frame-resource-map.ts`):
 *
 * ```ts
 * import type {} from '@schemastud/frame';
 * import type { FrameResources } from '@/generated/frame-resources';
 * declare module '@schemastud/frame' { interface FrameResourceMap extends FrameResources {} }
 * ```
 *
 * The first import is what puts frame's declarations in a host program that imports no frame value of its own;
 * without it the augmentation fails TS2664 (ticket 31's interface decision).
 *
 * Registered, a key that is not in the map does not compile, and a shell's rows, columns and saved records are
 * typed by the key. Unregistered, `ResourceKey` is `string` and every row is `Row`, exactly as before. A host with
 * no generator may register by hand, adding `[key: string]: FrameResourceEntry` to keep every other key legal.
 */
interface FrameResourceMap {
}
/** What one key carries: its read row, its edit projection, its create result, and its actions' inputs. */
interface FrameResourceEntry {
    row: Row;
    edit: Row;
    createResult: Row;
    actions: Record<string, unknown>;
}
/** A resource key: the registered map's keys, or any string when nothing is registered. */
type ResourceKey = [keyof FrameResourceMap] extends [never] ? string : keyof FrameResourceMap & string;
type EntryOf<K extends string> = K extends keyof FrameResourceMap ? FrameResourceMap[K] : FrameResourceEntry;
type Member<E, M extends string, Fallback> = E extends {
    [P in M]: infer T;
} ? T : Fallback;
/** The key's read row; `Row` when unregistered. */
type RowOf<K extends string = ResourceKey> = Member<EntryOf<K>, 'row', Row>;
/** The key's edit projection; `Row` when unregistered. */
type EditOf<K extends string = ResourceKey> = Member<EntryOf<K>, 'edit', Row>;
/** What creating a record of the key returns; `Row` when unregistered. */
type CreateResultOf<K extends string = ResourceKey> = Member<EntryOf<K>, 'createResult', Row>;
/** The key's declared action keys. */
type ActionKeyOf<K extends string = ResourceKey> = keyof Member<EntryOf<K>, 'actions', Record<string, unknown>> & string;
/** The input an action of the key takes (`null` for an action with no input). */
type ActionInputOf<K extends string, A extends ActionKeyOf<K>> = Member<EntryOf<K>, 'actions', Record<string, unknown>>[A];
/**
 * A field pointer into row `R`: any string for an untyped row; else a member, or `member.sub` one level into an
 * object-valued member (a folded slice such as `commerce.plan`).
 */
type FieldOf<R> = string extends keyof R ? string : {
    [M in keyof R & string]: M | (NonNullable<R[M]> extends readonly unknown[] ? never : NonNullable<R[M]> extends object ? `${M}.${keyof NonNullable<R[M]> & string}` : never);
}[keyof R & string];

/** The submit context handed to an `onSubmitted` handler alongside the saved record. */
interface SubmittedContext {
    resource: ResourceKey;
    mode: 'create' | 'edit';
}
/** A submit handler, its saved record typed by the key (the read row, or what a create returns). */
type SubmittedHandler<K extends ResourceKey = ResourceKey> = (record: RowOf<K> | CreateResultOf<K>, ctx: SubmittedContext) => void;
interface FrameHooks {
    /** Register a handler for a resource's successful submit; returns an unregister fn. */
    onSubmitted<K extends ResourceKey = ResourceKey>(resource: K, handler: SubmittedHandler<K>): () => void;
    /** Fire every handler registered for `resource` with the saved record + context. */
    fireSubmitted(resource: ResourceKey, record: Row, ctx: SubmittedContext): void;
}
/**
 * Create an isolated hook bus. Handlers are held in a `Map<resource, Set<handler>>`;
 * a resource with no handlers is a silent no-op. `fireSubmitted` iterates a copy so a
 * handler that unregisters mid-fire never mutates the set under iteration.
 */
declare function createFrameHooks(): FrameHooks;

/**
 * One figure of a summary: `{ key, label, value, tone?, forecast? }`.
 *
 * `forecast` marks a figure as a projected period rather than a measured one. Only a series
 * widget (`trend-card`) reads it: the figures are its periods, in order, and a forecast period
 * draws as the dashed segment. Absent or null means measured, so every summary that predates the
 * field reads exactly as it did.
 *
 * The PHP side is `schemastud/laravel-frame`'s `SummaryFigureData::$forecast`
 * (`bool|null|Optional`, sent only when a producer sets it), which
 * `splicewire/laravel-beam-exec`'s `BoardFigureData::toSummaryFigure()` passes through.
 */
interface SummaryFigure {
    key: string;
    label: string;
    value: number | string;
    tone?: StatTone | null;
    forecast?: boolean | null;
}
/**
 * The `resources/{resource}/summary` response, and the `summary` payload on a dashboard
 * row. `key` is the resource key. No `href` — the socket is realm-blind; hrefs are stamped
 * onto the dashboard row by the realm-aware backing.
 */
interface SummaryPayload {
    key: string;
    label: string;
    icon?: string | null;
    figures: SummaryFigure[];
    overview?: OverviewPayload | null;
}
/**
 * The expanded body of a summary — the PHP `OverviewData`. `headline` is the one figure an
 * overview leads with; `items` are the top-N records of the resource (what `recent-list`
 * renders through the resource's own `list-item` binding); `period` names the window the
 * figures cover; `note` is a one-line caption.
 */
interface OverviewPayload {
    headline?: SummaryFigure | null;
    items: Row[];
    period?: string | null;
    note?: string | null;
}
/** One next step on a {@link WelcomePayload}: a host-routed destination, addressed by `key`. */
interface WelcomeAction {
    key: string;
    label: string;
    href: string;
}
/**
 * The panel a dashboard draws when it has nothing else for the viewer — the PHP
 * `DashboardWelcomeData`. `first-run`: the viewer is on no team; `empty`: nothing to show yet.
 * The copy is the server's; `actions` are only destinations the host routes, and `hint` is a
 * line with no destination of its own (null when it would promise a flow the host lacks).
 */
interface WelcomePayload {
    state: 'first-run' | 'empty';
    heading: string;
    body: string;
    actions: WelcomeAction[];
    hint?: string | null;
}
/**
 * A row of a `{realm}-dashboard` resource. `context` says which rendering of the TARGET
 * resource this card is (`overview` when the target declares one, else `summary`); a
 * jump-to tile appended from the realm's nav contribution carries `'nav'` and no summary.
 * A `'welcome'` row is the dashboard's ONLY row when it has no card and no tile for the
 * viewer: no `resource`, no `summary`, its panel in `welcome`.
 */
interface DashboardRow {
    resource?: string | null;
    context: Extract<FrameContext, 'summary' | 'overview'> | 'nav' | 'welcome';
    navOrder?: number | null;
    label: string;
    icon?: string | null;
    href: string;
    description?: string | null;
    summary?: SummaryPayload | null;
    welcome?: WelcomePayload | null;
}
/** What `nav-tile` draws — a nav leaf. */
interface NavTilePayload {
    label: string;
    icon?: string | null;
    href: string;
    description?: string | null;
}
/**
 * A host's icon-name → glyph resolver (`frameIcon` at beam-inertia). Frame ships no icon
 * vocabulary; the host passes one to {@link registerCardWidgets} and every card reads it
 * off its registry config as `options.iconFor`. Absent, cards draw no glyph.
 */
type IconResolver = (name: string | null | undefined) => ComponentType<{
    className?: string;
}> | undefined;
/**
 * A host's navigation primitive, the same seam `@schemastud/nav`'s `ExpandableNav` takes as
 * `renderLink`. Frame ships none: a raw `<a href>` full-page-reloads an Inertia or router
 * host. The host passes one to {@link registerCardWidgets} and every anchor a card draws —
 * the heading link, "View all", the whole nav tile — goes through it. Absent, cards render a
 * plain anchor carrying frame's own `data-frame-*` marker.
 */
type CardLinkRenderer = (props: {
    href: string;
    className?: string;
    children: ReactNode;
    'aria-label'?: string;
}) => ReactNode;
/** The registry config every card entry carries — reaches a widget as `options`. */
interface CardWidgetOptions {
    iconFor?: IconResolver;
    renderLink?: CardLinkRenderer;
    [key: string]: unknown;
}
/**
 * What a card receives: RJSF's `WidgetProps`, built by seam's `widgetProps` at every mount site (`SchemaView`'s
 * `list-item`, `dashboard-card`, the recent-list line), with `value` typed as the card's payload and `options`
 * as the card config, plus the dashboard `row` when `dashboard-card` is the one mounting it — that is how
 * `recent-list` learns its "View all" href (ruling 04 §5).
 */
interface CardWidgetProps<T = unknown> extends WidgetProps {
    value: T;
    options: CardWidgetOptions & WidgetProps['options'];
    row?: DashboardRow;
}

/** One context as the kit holds it. */
interface FrameContextEntry {
    readonly name: FrameContext;
    /**
     * The contexts whose binding this one borrows when it binds none, in order. The cascade is ONE step: the first
     * listed fallback whose entry at the same pointer participates lends (`lenderFor`); a lender never lends its own
     * fallback's binding. Empty: the context never cascades.
     */
    readonly fallback: readonly FrameContext[];
    /** Class-level widget names this context admits at pointer `""` that are not registry widgets (`row-actions`). */
    readonly reserved: readonly string[];
    /**
     * What the context renders, PHP's `ContextGrain`: one property, one whole record, or a collection. `record`:
     * `SchemaView` draws the whole record at pointer `""`. Absent (a host registration that names none): the
     * per-property walk.
     */
    readonly grain?: FrameContextGrain;
}
/** PHP's `ContextGrain`, by value (frame-foundation 92). */
type FrameContextGrain = 'property' | 'record' | 'collection';
/** What a registration may say beyond the name. `fallback` and `reserved` default to empty; `grain` to the displaced entry's, else none. */
interface FrameContextDefinition {
    fallback?: readonly FrameContext[];
    reserved?: readonly string[];
    grain?: FrameContextGrain;
}
/** The reads every surface needs: a shell, the resolver and the vocabulary writer take only this. */
interface FrameContextLookup {
    has(name: string): boolean;
    /** The entry, or `undefined` when no context of that name is registered. */
    get(name: string): FrameContextEntry | undefined;
    /** Every registered name, in registration order (a supersession keeps its slot). */
    names(): FrameContext[];
    /** Each context with a non-empty fallback, mapped to that fallback, in registration order. */
    edges(): Record<string, FrameContext[]>;
    /** Who registered the entry a name resolves to, or `null` when none or it named nobody. */
    registrant(name: string): string | null;
    /** What later registrations of the name displaced, oldest first. */
    superseded(name: string): {
        entry: FrameContextEntry;
        by: string | null;
        supersededBy: string | null;
    }[];
}
/**
 * The registry a host's `contexts` function is handed. Registering a name that exists REPLACES its entry in place
 * (`Supersede`): a host may change one of frame's seven's fallback or reserved names without forking frame (story 53).
 * There is no `forget`, so nothing can unregister a context a fallback names.
 *
 * `register` throws on a name that is not one key segment, a fallback naming the context itself, and any fallback on
 * `edit` (the resolver never cascades `edit`). A fallback naming a context NOT YET registered is legal at registration:
 * the kit checks every fallback once, after the host's function returns (`assertFallbacks`), so the order a host
 * registers in never matters.
 */
interface FrameContextRegistry extends FrameContextLookup {
    register(name: FrameContext, definition?: FrameContextDefinition, by?: string): void;
    /** Throws when any fallback names a context that is not registered, naming it and the registered contexts. */
    assertFallbacks(): void;
}
/** A host's contexts: what the kit and a `--widgets` module's named `contexts` export are handed. */
type KitContexts = (contexts: FrameContextRegistry) => void;
/** The lender `lenderFor` found: its context's name and its participation entry. */
interface FrameContextLender {
    context: FrameContext;
    entry: NodeParticipation;
}
/**
 * The cascade's ONE lookup (86 Q12): the first context in `ctx`'s fallback list whose entry at the same pointer
 * participates lends. An opted-out entry lends nothing and the next listed fallback is tried; lending never chains (a
 * lender's own fallback is never consulted), so a reader predicts the result from two entries and a cycle is harmless.
 * `byCtx` is one pointer's participation map (`manifest.byNode[ptr]`). `undefined` when nothing lends.
 *
 * Pass the SAME `contexts` to `resolveWidgetFor`'s sixth argument: that is where the resolver learns whether `ctx`
 * cascades at all, and a lender found in one registry handed to a resolver reading another would disagree with it.
 */
declare function lenderFor(byCtx: Partial<Record<FrameContext, NodeParticipation>> | undefined, ctx: FrameContext, contexts?: FrameContextLookup): FrameContextLender | undefined;

type Row = Record<string, unknown>;
interface Paginated<T> {
    data: T[];
    total: number;
    page: number;
    perPage: number;
}
/** A streamed page has no total or numbered-page claim. */
interface CursorPaginated<T> {
    data: T[];
    perPage: number;
    nextCursor: string | null;
}
type ResourcePage<T> = Paginated<T> | CursorPaginated<T>;
type FormMode = 'enriched' | 'bare';
/** DTO projection axis, independent of widget presentation and interaction permissions. */
type SchemaPurpose = 'write' | 'read';
type FrameAction = 'viewAny' | 'view' | 'create' | 'update' | 'delete';
type FrameCan<Key extends string = ResourceKey> = (action: FrameAction, resource: Key, record?: unknown) => boolean;
interface FrameTransport<Key extends string = ResourceKey> extends FacetsTransport {
    /** Collection selection is explicit per request; the host map remains an override. */
    getFilterSchema(resource: Key, variant?: string, collection?: string): Promise<FilterSchema>;
    getFilterVariants(resource: Key, collection?: string): Promise<FilterVariants>;
    getFilterOptions(resource: Key, ref: string, search: string, collection?: string): Promise<FilterOption[]>;
    getSavedFilters(resource: Key, variant?: string, collection?: string): Promise<SavedFilter[]>;
    saveFilter(resource: Key, payload: {
        name: string;
        queryParameters: SavedFilterQueryParameters;
    }, collection?: string): Promise<SavedFilter>;
    deleteSavedFilter(resource: Key, id: string, variant?: string, collection?: string): Promise<void>;
    list<Result = Row>(resource: Key, params: Record<string, string>): Promise<ResourcePage<Result>>;
    summary(resource: Key, params: Record<string, string>): Promise<SummaryPayload>;
    get(resource: Key, id: string, params?: Record<string, string>): Promise<Row>;
    /** Omitted purpose retains the write/edit schema. Read requires a purpose-aware producer. */
    getFormSchema(resource: Key, form: FormMode, purpose?: SchemaPurpose, params?: Record<string, string>): Promise<SchemaNode>;
    /** Create returns the resource's declared createResultData, or its ordinary row by default. */
    create<Result = Row>(resource: Key, data: unknown, params?: Record<string, string>): Promise<Result>;
    save(resource: Key, id: string, data: unknown, params?: Record<string, string>): Promise<Row>;
    remove(resource: Key, id: string, params?: Record<string, string>): Promise<void>;
    /**
     * Send a declared ACTION's request to its own URL (schemastud/laravel-frame ADR-0005). The action's
     * URL is the producer's mount — frame does not route it through its socket — so the transport
     * sends `method` to `url` (with a record action's `{id}` filled from `target.id`) and hands back the
     * response's `message`/`data`. Reject with a {@link FrameActionError} on a non-2xx answer so the
     * shell can show the server's message and a 422's field errors.
     *
     * Optional: a transport without it renders no action buttons at all — hidden, never broken.
     * `createResourceTransport` supplies it when the host's HTTP adapter can `write`.
     */
    invoke?(action: ResourceActionDefinition, target: {
        id?: string | null;
        data?: unknown;
    }): Promise<ActionResult>;
    /**
     * The form schema of an action with a declared `input` —
     * `GET {prefix}/resources/{resource}/actions/{action}/schema`. Optional like `invoke`; an action
     * with an input and no way to fetch its form renders no button.
     */
    getActionSchema?(resource: Key, action: string, params?: Record<string, string>): Promise<SchemaNode>;
    /**
     * The socket's manifest — `GET {prefix}/manifest`, or the realm's own manifest URL. Read through
     * the same client and credentials as every other request. Optional: a transport without it has
     * no manifest, so a kit over it reads every write affordance as false.
     */
    getManifest?(): Promise<FrameManifest>;
}
/**
 * What a frame manifest endpoint serves (laravel-frame's `FrameManifestController`). `resources`
 * and `contexts` are always there. `nav` and `routeContext` are served only when the host binds a
 * nav contributor (laravel-beam-ux does); `nav`'s shape is the contributor's, so a host that reads
 * it names it: `FrameManifest<{ items: MyNavNode[] }>`.
 */
interface FrameManifest<Nav = unknown> {
    resources: AdminResourceDefinition[];
    contexts: Record<string, ContextManifest>;
    nav?: Nav;
    routeContext?: RouteContextEntry[];
}
/**
 * One ACTION a resource offers beyond CRUD — the hand-written mirror of the PHP
 * `Schemastud\Frame\Registry\ResourceActionDefinition` (ADR-0005). It names no producer and no
 * operation system: a button, the request it sends, an optional form, and how the answer is shown.
 */
interface ResourceActionDefinition {
    /** Unique within the resource; the `can.actions` key and the schema endpoint's segment. */
    key: string;
    label: string;
    /** `resource` renders beside the list's "New"; `record` on each row and on the detail page. */
    scope: 'resource' | 'record';
    method: string;
    /** Host-relative URL; a `record` action's template carries `{id}`. */
    url: string;
    /**
     * The generated type of the request body, dot form (never a PHP class) — or null for a
     * CONFIRM-ONLY action that sends no body. The form's schema comes from `getActionSchema`.
     */
    input: string | null;
    /** `toast` shows the response's message and refetches the resource; `navigate` opens the resulting record. */
    result: 'toast' | 'navigate';
    /** Reads as dangerous; a confirm-only press asks in those words. */
    destructive: boolean;
    /**
     * The keys of what must be in place before this action may run, as the server declares them (laravel-frame's
     * `actions[].requires`). Opaque to frame: it only asks the host's `actionLock` about an action that carries some.
     * Absent when none.
     */
    requires?: string[];
}
/**
 * A host's answer that a declared action is locked until the person does something first. `label` says why, in the
 * host's words, and is exposed as the button's description; `unlock()` runs the host's own step and resolves true
 * when the action may proceed. Frame knows nothing of what the lock is.
 */
interface ActionLock {
    label: string;
    unlock(): Promise<boolean>;
}
/** What an action's response hands back — the `{ message, data }` of a producer's response envelope. */
interface ActionResult {
    message?: string | null;
    data?: unknown;
}
/**
 * A notification frame asks the host to show — an action's result. A host binds its own toast
 * (`FrameInjection.notify`); absent one, the shell renders the message inline in a status region.
 */
interface FrameNotice {
    tone: 'success' | 'error';
    message: string;
}
interface FramePrimitives extends FacetsPrimitives {
    /**
     * No shell reads it: the list's table is the `Table` slot. Optional, and deleted from this
     * type by the change that removes the last bundle's `Table:` line (ruling 02, row 02-2).
     */
    Table?: ComponentType<any>;
    Skeleton: ComponentType<any>;
    SidePanel: ComponentType<any>;
    Dialog?: ComponentType<any>;
    /**
     * The full-surface container an `EditShell` with `container="page"` renders into. Optional, and its
     * absence falls back to a plain `<div>` — NEVER to `SidePanel`, which is what it used to do and is
     * why a page route could silently render as a drawer.
     */
    Page?: ComponentType<any>;
}
/**
 * Another resource's context manifest, by key. THE ONE shape for this lookup: the mount
 * dispatcher's `manifestFor` option and the injection's `manifestFor` below are both this
 * type, so a host wires one function (`(resource) => manifest.contexts[resource]`) and hands
 * it to both — the two cannot drift. A hook is the expected wiring, so it is called during
 * render, never at dispatch time; `undefined` is the normal answer while the manifest query
 * is in flight and for a resource this host does not mount.
 */
type ManifestLookup<Key extends string = ResourceKey> = (resource: Key) => ContextManifest | undefined;
interface FrameInjection<Key extends string = ResourceKey> {
    transport: FrameTransport<Key>;
    primitives: FramePrimitives;
    useUrlState: UseUrlState;
    registry: WidgetRegistry;
    /**
     * The kit's context registry (frame-foundation 91): frame's seven plus the host's. A surface reads it to find
     * which context lends a binding (`lenderFor`). Optional so a hand-built injection still compiles; absent, a
     * surface reads frame's own seven.
     */
    contexts?: FrameContextLookup;
    schemaFetcher: SchemaFetcher;
    can: FrameCan<Key>;
    /**
     * Look up ANOTHER resource's context manifest (realm-dashboards ticket 03). A shell is
     * handed its own manifest as a prop; a card on a dashboard renders a row that names a
     * different resource (`{ resource: 'tenants', context: 'summary', … }`) and must resolve
     * that resource's root `summary`/`overview` entry, so the lookup rides the injection.
     * Optional so every existing consumer still compiles — absent, `dashboard-card` and
     * `recent-list` render nothing for a row that needs it (a drop, never a throw).
     */
    manifestFor?: ManifestLookup<Key>;
    /**
     * Optional host-side hook bus. When present, frame fires `onSubmitted` after a
     * successful save (see EditShell). Optional so existing consumers still compile;
     * a host opts in by passing `createFrameHooks()`.
     */
    hooks?: FrameHooks;
    /**
     * Optional canonical whole-object form resolver ({@see createFormResolver}). When present,
     * `DefaultFormBody` consults it to render a bespoke form for an object whose schema kind is
     * registered, in place of the generic `SchemaForm`; an explicit root `x-widget` and any
     * unregistered schema fall through unchanged. Optional so existing consumers still compile —
     * absent, every object root renders the generic form (zero migration).
     */
    formResolver?: FormResolver;
    /**
     * The app-wide DEFAULT design-system slot sets. A host that has picked a design system
     * (`@schemastud/frame/shadcn`) names it once here instead of every page spreading
     * `slots={shadcnListSlots}` by hand — which is what 13 surfaces at the flagship were doing,
     * one import at a time, with a plain-HTML table as the punishment for forgetting.
     *
     * Merged PER SLOT, not per object: a page's own `slots.Table` wins for `Table` alone and
     * still inherits `Cell`, `Empty`, `Pagination` … from here. The resolution order in both
     * shells is `page slot → injection default → frame's plain-HTML default`, so absent these
     * keys nothing changes anywhere (zero-migration, exactly like `hooks`/`formResolver`).
     *
     * ⚠️ `editSlots.Container` is the one slot the `container` prop outranks: an `EditShell`
     * asked for `container: 'page'` is making an explicit per-render statement about being a
     * full page rather than a drawer, and an app-wide default must not silently turn that back
     * into a panel. See `EditShell`.
     */
    listSlots?: Partial<ListSlots>;
    editSlots?: Partial<EditSlots>;
    /**
     * Show a notice — an action's result (ADR-0005). A host binds its toast here. Optional: absent,
     * the list and detail shells render the message in their own `role="status"` region, so an
     * action's outcome is never silent.
     */
    notify?: (notice: FrameNotice) => void;
    /**
     * Ask the host whether a declared action is locked (agreements 06 is one host use). Consulted only for an action
     * that carries `requires`, and on EVERY render of its button, so it must be cheap and pure (read what the host
     * already holds; never fetch here). A lock draws the button locked before any request, and its `unlock()` runs
     * before the action's own form or confirmation; nothing is sent until it resolves true, and a second press while it
     * runs is ignored. A function that throws is treated as answering null. Optional so existing consumers still
     * compile — absent, or answering null, every action renders exactly as before.
     */
    actionLock?: (resource: Key, action: ResourceActionDefinition, record?: Row) => ActionLock | null;
}
/**
 * A registry for canonical whole-object forms keyed by schema identity (kind = terminal `$id`
 * segment) with a predicate escape hatch. See {@see createFormResolver} for the resolution order.
 */
interface FormResolver {
    registerFormForSchema(match: string | ((schema: SchemaNode) => boolean), form: ComponentType<FormBodySlotProps>): void;
    resolveFormForSchema(schema: SchemaNode): {
        form: ComponentType<FormBodySlotProps> | null;
        reason: 'x-widget' | 'by-kind' | 'by-predicate' | 'generic';
    };
}
interface FrameColumn<R = Row> {
    field: FieldOf<R>;
    header?: string;
    sortField?: string;
    cell?: (record: R) => ReactNode;
    /**
     * A control rendered in the column's header BEFORE its label — a host statement, like
     * `cell`, passed through by `resolveColumns` for the field it names. The ResourcePicker puts
     * its tri-state "select all on this page" checkbox here; the header's own sort button still
     * renders beside it. The shadcn Table reads it; the plain default ignores it.
     */
    headerControl?: () => ReactNode;
    /**
     * Who produced `cell` — set by `resolveColumns`, never by a host (a host that sets it
     * is describing its own column, which is always `'host'` anyway).
     *
     * It exists for exactly one decision. `ListShell`'s `row-cell` editable-in-place wiring
     * skips any column that already has a `cell`, on the reading "the host said how this
     * renders, so do not replace it". A cell synthesized from the manifest's declared
     * presentation kind is NOT that statement — it is frame's own default — and letting it
     * suppress inline editing would mean adding `#[Column('badge')]` to a field silently
     * turned that field read-only. So the editable wiring skips `'host'` and overrides
     * `'declared'`: an explicit `row-cell` declaration outranks a presentation default,
     * and a host closure outranks both.
     */
    cellSource?: 'host' | 'declared';
    /**
     * The column's value-to-label map, keyed by `String(value)`: what the default cell shows in place of a raw
     * enum value. `resolveColumns` sets it from a scalar enum node's `enumNames` (inline, behind a local `$ref`, or
     * in a nullable `anyOf`, as the form reads it), under ticket 44's rule (an array as long as the node's `enum`;
     * seam's `liftEnumNames`), so a list shows `Awaiting approval` where the form does, not `awaiting_approval`.
     * It is set only on a column with no `cell` (host or declared); a host column's own `enumLabels` wins over the
     * schema's. A value outside the map renders raw. A `cell` still wins: the map only feeds the default cell
     * (plain and shadcn).
     */
    enumLabels?: Readonly<Record<string, string>>;
}
type ResolveColumns = <R = Row>(resource: ResourceKey, schema: unknown, hostColumns: FrameColumn<R>[], manifest: ContextManifest | undefined, 
/** Where a column's kind resolves: frame's kinds are registered here, scoped to `list-column`. */
registry: _schemastud_seam.WidgetRegistry) => FrameColumn<R>[];
interface AdminResourceDefinition {
    key: string;
    /**
     * The GENERATED type of a list row, in dot form — `Vendor.Package.Data.RowData`, the exact
     * name `typescript:transform` emits — never a PHP class-string. Informational on the client:
     * a type name is not something to `import()`, it is the label that says which generated
     * interface these rows are.
     */
    data: string;
    /**
     * The generated type of the declared edit/create DTO, in the same dot form as `data`; null means
     * the edit shape is the read projection. Informational like `data` — the form's schema comes from
     * `GET {prefix}/resources/{key}/schema`, and a host need not emit every write DTO as a type.
     */
    editData: string | null;
    /** Generated create-result type identity, dot form; null means the ordinary read projection. */
    createResultData: string | null;
    form: FormMode;
    /**
     * The four capability gates the PHP `ResourceDefinition` has carried for some time and which
     * `GET {prefix}/manifest` has been serving on every entry — and which this projection did not
     * declare, so nothing on the client could read them without an `as any`. That gap is why the
     * flagship suppresses frame's create affordance by hand on nine surfaces: the declaration
     * already said `creatable: false` and the answer could not reach the shell.
     *
     * Optional purely so a hand-built fixture that predates them still typechecks; the server
     * always sends all four.
     */
    creatable?: boolean;
    editable?: boolean;
    deletable?: boolean;
    showable?: boolean;
    /**
     * Where this resource's create affordance lives — `'frame'` (its list toolbar emits the "New"
     * button) or `'host'` (the host's own page chrome owns it, so frame emits none). See
     * `ContextManifest.createAffordance` for the resolved per-resource value the shells read;
     * this is the raw declared slot.
     */
    createAffordance?: 'frame' | 'host';
    /**
     * The resource's declared ACTIONS beyond CRUD (ADR-0005). Also carried, with the per-actor
     * `can.actions` beside them, on the resource's `ContextManifest` — which is what the shells read.
     * Optional so an older server and a hand-built fixture still typecheck; absent means none.
     */
    actions?: ResourceActionDefinition[];
    /** Registered Collection choices for this resource that the current actor may read. */
    collections?: ResourceCollectionAddress[];
    nav: {
        label: string;
        group?: string | null;
        icon?: string | null;
        section?: string | null;
        navOrder?: number | null;
        routeName?: string | null;
    };
}
/** One actor-readable Collection schema stem offered by a shared Frame resource. */
interface ResourceCollectionAddress {
    stem: string;
    label: string;
}
type RouteMounts = 'list' | 'edit' | 'detail' | 'widget' | 'redirect';
interface RouteContextEntry {
    routeName: string;
    path: string;
    shell: string | null;
    lazy: boolean;
    guard: string | null;
    mounts: RouteMounts;
    widget?: string | null;
    resource?: string | null;
}
interface RealmDefinition {
    key: string;
    routeBase: string;
    guard: string | null;
    central: boolean;
    stack?: string[];
}
interface ToolbarSlotProps {
    resource: ResourceKey;
    onNew?: () => void;
    /**
     * May THIS ACTOR create — the injected `can('create', resource)`, unchanged.
     *
     * ⚠️ It is deliberately NOT ANDed with the resource's declared create affordance below, and
     * the separation is load-bearing. `canCreate` is an AUTHORIZATION answer; `framesCreate` is a
     * statement about WHERE the affordance lives. Folding the second into the first would have
     * silently deleted two host toolbars that read `canCreate` and render their own button —
     * `tenants` (`readOnly: true`, yet its create is real: it submits `CreateTenantData` to the
     * REST provisioning endpoint, which is why that declaration carries `editData` alongside
     * `readOnly`) and `fragments`. Both would have lost a working create behind a green suite.
     * Same shape as `FrameColumn.cellSource`: a frame-side default must never revoke a host's
     * own declaration by wearing its name.
     */
    canCreate: boolean;
    /**
     * Does FRAME own the create affordance for this resource — i.e. should a frame-supplied
     * Toolbar emit its own "New …" button at all?
     *
     * Resolved server-side onto the resource's `ContextManifest` from two facts (see
     * `ContextManifest.createAffordance`): the resource is not creatable at all, or it declares
     * that its create affordance is the HOST's (a page-title button, a reveal-once dialog).
     * Frame's own `DefaultToolbar`/`ShadcnToolbar` honour it; a host Toolbar slot receives it and
     * decides for itself, because a host component is the caller, not a default.
     *
     * Defaults to `true` wherever no manifest is present, so every existing surface is unchanged.
     */
    framesCreate: boolean;
    /**
     * What this resource calls ONE record — "scaffold pack", not the key `scaffold-packs`.
     *
     * Resolved SERVER-side onto the `ContextManifest` (declared `singularLabel`, else the plural
     * display label inflected) because the client has neither the label nor an inflector. Absent
     * a manifest it is `undefined` and frame's own toolbars fall back to the resource key, which
     * is byte-identical to their previous behaviour.
     *
     * ⚠️ It is a WORD, not a gate. Nothing here decides whether a create exists — `canCreate` and
     * `framesCreate` already answer that, separately and for different reasons.
     */
    singularLabel?: string;
}
/**
 * Props for the row-actions slot. `record` alone was the whole contract until the declared
 * fallback needed the other three; every existing host component typed `{ record: Row }` stays
 * assignable, so this is additive.
 */
interface RowActionsSlotProps {
    record: Row;
    /** The resource key, for the delete mutation and the transport's cache invalidation; `useRemoveResource` takes it as is. */
    resource: ResourceKey;
    /**
     * The verbs the RESOURCE declared (`#[RowActions([...])]`), already filtered to the ones
     * frame can render. Empty for every resource that declared nothing — which is why frame's
     * own fallback never appears on a list that did not ask for it.
     */
    actions: string[];
    /** The resolved display singular, for the button label and the confirm sentence. */
    singularLabel?: string;
}
interface CellSlotProps {
    column: FrameColumn;
    record: Row;
}
/**
 * Props for the cards slot — the list shell's SECOND row surface (realm-dashboards ticket 03),
 * taken instead of `Table` when the resource's root `list-item` entry resolves a card renderer.
 */
interface CardsSlotProps {
    resource: ResourceKey;
    rows: Row[];
    manifest: ContextManifest;
    /** The root node the `list-item` entry resolved against (the resource's list/filter schema). */
    schema: SchemaNode;
    onOpen?: (record: Row) => void;
    /**
     * Frame's per-row card body: `SchemaView` at context `list-item`, bound to this resource's
     * manifest and registry. A host `Cards` slot lays these out however it likes (a masonry, a
     * carousel) and keeps the resolved rendering; one that wants its own row rendering ignores it.
     */
    Card: ComponentType<{
        record: Row;
    }>;
}
interface ListSlots {
    Toolbar: ComponentType<ToolbarSlotProps>;
    Filters: ComponentType<any>;
    Table: ComponentType<any>;
    /**
     * The grid the cards path lays rows out in. Optional like `ErrorState`, and for the same
     * reason: a host that builds a whole `ListSlots` object must keep compiling. Frame's own
     * `DefaultCards` is an auto-fill grid riding the `--density-gap` token.
     *
     * ⚠️ This slot does not DECIDE the path — the manifest does (root `list-item` resolves a
     * component). Naming it only says how cards are laid out once that decision is made, so a
     * host cannot turn a table into cards by supplying it, and a table consumer that never
     * declares `list-item` never sees it.
     */
    Cards?: ComponentType<CardsSlotProps>;
    Cell: ComponentType<CellSlotProps>;
    /**
     * The row's action controls. Supplying it here (or per page) renders it UNCONDITIONALLY —
     * unchanged, and deliberately: a host naming this slot is making a statement about every
     * list it covers. Frame's own `DefaultRowActions` is the LAST fallback and is gated on the
     * resource's `#[RowActions]` declaration instead, so the estate does not grow a delete
     * column on 40-odd lists that never asked for one.
     */
    RowActions: ComponentType<RowActionsSlotProps>;
    Empty: ComponentType<any>;
    Loading: ComponentType<any>;
    /**
     * Rendered when the list READ FAILED, in place of `Empty` (api-surface-coherence 107).
     *
     * Optional so no existing host that builds a whole `ListSlots` object breaks; the shell
     * falls back to its own default. It is a separate slot rather than a flag on `Empty`
     * because the two say opposite things: `Empty` asserts the server answered and there is
     * nothing there, and for as long as this slot did not exist, every 5xx on every list in
     * the estate asserted that too — a hard server error rendering as a clean empty state.
     */
    ErrorState?: ComponentType<ErrorSlotProps>;
    Pagination: ComponentType<PaginationSlotProps>;
}
interface ErrorSlotProps {
    /** The transport/query error. `unknown` because a transport may reject with anything. */
    error: unknown;
    /** Re-run the list read. */
    retry: () => void;
}
interface PaginationCommonProps {
    perPage: number;
    disabled?: boolean;
    onPerPageChange?: (perPage: number) => void;
    perPageOptions?: number[];
}
type PaginationSlotProps = PaginationCommonProps & ({
    mode: 'offset';
    page: number;
    total: number;
    onPageChange: (page: number) => void;
} | {
    mode: 'cursor';
    hasNext: boolean;
    hasPrevious: boolean;
    isFirst: boolean;
    onNext: () => void;
    onPrevious: () => void;
    onFirst: () => void;
});
/** @internal The list shell's props over any string key: frame's own untyped view (`ListShellPropsOf<string>`). Not a root export. */
interface ListShellPropsOf<K extends string> {
    resource: K;
    /** Per-field overrides on the columns. Optional: with a manifest the columns are its `list-column` set. */
    columns?: FrameColumn<RowOf<K>>[];
    onOpen?: (record: OpenedOf<K>) => void;
    slots?: Partial<ListSlots>;
    /**
     * The resource's ContextManifest. When present, `list-column` participation folds
     * into the columns (sort/label) AND `row-cell`-participating fields with no host
     * `cell` override become editable-in-place (FC-23). When ABSENT the list is a pure
     * passthrough — exactly today's behavior (zero migration; not a gate).
     */
    manifest?: ContextManifest;
    /**
     * Per-field commit hook for the editable `row-cell` runtime. Called with
     * (record, field, value) when an in-cell edit commits; the host wires it to a
     * per-field save (e.g. `transport.save` / a narrow PATCH). Required only to make
     * row-cell cells actually persist; without it an edited cell commits to a no-op.
     */
    onCellCommit?: (record: RowOf<K>, field: FieldOf<RowOf<K>>, value: unknown) => void;
    /**
     * Where the pagination bar (count · rows-per-page · prev/next) renders relative to
     * the table. Defaults to `'both'` — a bar above and below. Swap the `Pagination`
     * slot to fully customize the bar; set `'bottom'`/`'top'`/`'none'` to place it.
     */
    paginationPlacement?: 'top' | 'bottom' | 'both' | 'none';
}
interface FormBodySlotProps {
    schema: SchemaNode;
    formData: Row;
    intentBus: FormIntentBus;
    readOnly: boolean;
    /**
     * The form mode. The schema arrives as served, never stripped: under `bare` a body draws no declared widget
     * name below the root (seam's `SchemaForm` does it with `plainData`; a body that reads `x-widget` itself must
     * ignore it).
     */
    form: FormMode;
    onChange: (data: Row) => void;
    onSubmit: (data: Row) => void;
    /** Register this body's validated submission path; null keeps the shell Save unavailable. */
    registerSubmit: (handler: (() => void) | null) => void;
}
interface EditSlots {
    FormBody: ComponentType<FormBodySlotProps>;
    Toggle: ComponentType<{
        value: FormMode;
        onChange: (m: FormMode) => void;
    }>;
    SaveBar: ComponentType<SaveBarSlotProps>;
    Container: ComponentType<any>;
}
interface SaveBarSlotProps {
    saving: boolean;
    canSubmit: boolean;
    readOnly: boolean;
    onSave: () => void;
    onCancel?: () => void;
}
/**
 * The widget route shell (ED-04): a `mounts: 'widget'` route mounts one
 * heavyweight widget full-surface. `widget` is the registered widget name the
 * route entry carries (`RouteContextEntry.widget`).
 */
/** @internal The widget shell's props over any string key: frame's own untyped view. Not a root export. */
interface WidgetShellPropsOf<K extends string> {
    resource: K;
    id: string | null;
    widget: string;
    readOnly?: boolean;
    onSaved?: (record: RowOf<K> | CreateResultOf<K>) => void;
}
/** @internal The edit shell's props over any string key: frame's own untyped view. Not a root export. */
interface EditShellPropsOf<K extends string> {
    resource: K;
    id: string | null;
    readOnly?: boolean;
    /** Explicit projection opt-in; defaults to write, including legacy disabled editors. Create always uses write. */
    schemaPurpose?: SchemaPurpose;
    /**
     * The resource's ContextManifest, for the record ACTIONS a detail page draws (ADR-0005). Absent,
     * the shell asks the injection's `manifestFor`; with neither, no action renders.
     */
    manifest?: ContextManifest;
    /**
     * Where a `navigate`-result action goes: called with `{ id }` of the resulting record. Absent, a
     * navigate action refreshes this record instead.
     */
    onNavigate?: (record: Row) => void;
    /**
     * The surface this shell renders INTO.
     *
     *  - `'panel'` (default) — frame supplies the overlay: `editSlots.Container`, else the
     *    `SidePanel` primitive.
     *  - `'page'` — a full surface, never an overlay. See {@link EditShell}'s `PageContainer`.
     *  - `'bare'` — frame supplies NOTHING and the shell renders its children directly. For the
     *    case the census found four times verbatim at the flagship (plus a fifth on a settings
     *    surface): the page has ALREADY opened its own `<Sheet>`/`<Dialog>` and is mounting the
     *    shell inside it, so frame's own `SidePanel` would be a second overlay nested in the
     *    first. Every one of those five sites paid the identical
     *    `Container: ({ children }) => <>{children}</>` tax to undo a default it never wanted.
     *
     * ⚠️ This is a per-RENDER prop and deliberately not a resource declaration. The same resource
     * legitimately takes different containers in different places — `context-scopes` renders
     * `'bare'` inside ScopesPage's Sheet AND `'page'` when the `mounts` dispatcher drives it — so
     * a resource-level slot would have to pick one and be wrong at the other.
     *
     * Precedence is unchanged: a page's own `slots.Container` still outranks all three values,
     * and `editSlots.Container` still sits BELOW the prop.
     */
    container?: 'panel' | 'page' | 'bare';
    /**
     * The form mode. Default `enriched`: the form draws each declared widget. `bare` is the
     * plain-data mode, for a resource that declares it.
     */
    form?: FormMode;
    /**
     * Show the splicewire/raw mode toggle — a dev/debug affordance for previewing a
     * field with host widgets stripped. Off by default: a resource already declares
     * its `form` mode, so the runtime switch is noise in the product UX. Opt in
     * (e.g. behind `import.meta.env.DEV`) to expose it.
     */
    showModeToggle?: boolean;
    onSaved?: (record: RowOf<K> | CreateResultOf<K>) => void;
    onCancel?: () => void;
    slots?: Partial<EditSlots>;
}
/**
 * What `ListShell`'s `onOpen` receives: a typed row, or `{ id: null }` when the shell opens a new record. For an
 * untyped key (nothing registered, or a key the map does not type) it is a plain `Row`, exactly as before the map.
 */
type OpenedOf<K extends string> = Row extends RowOf<K> ? Row : RowOf<K> | {
    id: null;
};
/** `ListShell`'s props, typed by the resource key (ruling 03). Registered, an unknown key is refused here. */
interface ListShellProps<K extends ResourceKey = ResourceKey> extends ListShellPropsOf<K> {
}
/** `EditShell`'s props, typed by the resource key (ruling 03). */
interface EditShellProps<K extends ResourceKey = ResourceKey> extends EditShellPropsOf<K> {
}
/** `WidgetShell`'s props, typed by the resource key (ruling 03). */
interface WidgetShellProps<K extends ResourceKey = ResourceKey> extends WidgetShellPropsOf<K> {
}

export { type EditOf as $, type FramePrimitives as A, type EditSlots as B, type CardLinkRenderer as C, type DashboardRow as D, type ErrorSlotProps as E, type FrameColumn as F, type FrameCan as G, type FormResolver as H, type IconResolver as I, type FrameHooks as J, type KitContexts as K, type ListSlots as L, type ManifestLookup as M, type NodeParticipation as N, type OpenedOf as O, type PaginationSlotProps as P, type ListShellProps as Q, type ResourceKey as R, type SaveBarSlotProps as S, type ToolbarSlotProps as T, type EditShellProps as U, type ActionKeyOf as V, type WelcomePayload as W, type ActionInputOf as X, type ActionResult as Y, type SchemaPurpose as Z, type CreateResultOf as _, type RowOf as a, type ResolveColumns as a0, type FormBodySlotProps as a1, type RowActionsSlotProps as a2, type RouteContextEntry as a3, type ListShellPropsOf as a4, type ResourcePage as a5, type ActionLock as a6, type AdminResourceDefinition as a7, type CardsSlotProps as a8, type CursorPaginated as a9, type FrameAction as aa, type FrameContextDefinition as ab, type FrameContextEntry as ac, type FrameContextGrain as ad, type FrameContextRegistry as ae, FrameLayout as af, type FrameLayoutProps as ag, type FrameResourceEntry as ah, type FrameResourceMap as ai, KNOWN_CONTEXTS as aj, type KnownFrameContext as ak, type Paginated as al, type RouteMounts as am, type SubmittedContext as an, type SubmittedHandler as ao, createFrameHooks as ap, type ContextManifest as b, type FieldOf as c, type ResourceCollectionAddress as d, type FrameNotice as e, type FrameContext as f, type FrameContextLookup as g, type Row as h, type FrameManifest as i, type FrameTransport as j, type ResourceActionDefinition as k, type FrameContextLender as l, INHERITS as m, type RealmDefinition as n, lenderFor as o, type FormMode as p, type CellSlotProps as q, type CardWidgetProps as r, type SummaryPayload as s, type NavTilePayload as t, type CardWidgetOptions as u, type SummaryFigure as v, type OverviewPayload as w, type WelcomeAction as x, type WidgetShellProps as y, type FrameInjection as z };
