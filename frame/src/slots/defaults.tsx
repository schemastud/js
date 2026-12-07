import { useFrameMessages } from '../messages';
import { SchemaForm } from '@schemastud/seam';
import { useEffect, useId, useRef, type ComponentType, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { useFrameInjection } from '../context';
import { dashboardRowRenders } from '../cards';
import { useRowRemove } from '../data';
import { getPath } from '../getPath';
import type {
    CardsSlotProps,
    CellSlotProps,
    ErrorSlotProps,
    FormBodySlotProps,
    FormMode,
    FrameColumn,
    PaginationSlotProps,
    Row,
    RowActionsSlotProps,
    SaveBarSlotProps,
    ToolbarSlotProps,
} from '../types';

// -----------------------------------------------------------------------------
// List slot defaults — every one is a working frame default; the host overrides a
// single slot via `slots?` only to deviate.
// -----------------------------------------------------------------------------

export function DefaultToolbar({
    resource,
    onNew,
    canCreate,
    framesCreate,
    singularLabel,
}: ToolbarSlotProps) {
    const { t } = useFrameMessages();
    const { primitives } = useFrameInjection();
    const { Button } = primitives;
    // `framesCreate === false` is the resource saying the create affordance is not frame's to
    // emit — it is not creatable at all, or the host's own chrome owns it. Nine surfaces at the
    // flagship were passing `Toolbar: () => null` to say this by hand.
    if (!canCreate || !framesCreate) return null;
    return (
        <div data-frame-slot="Toolbar" style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="button" onClick={onNew} data-frame-action="new">{t("schemastud-frame::messages.new_resource", { resource: createNoun(resource, singularLabel) })}</Button>
        </div>
    );
}

/**
 * The noun a "New …" affordance says. The resolved singular when the manifest carried one,
 * else the raw resource key — which is the pre-manifest behaviour, kept so a fixture or an
 * older server renders exactly as before rather than losing its label.
 *
 * Lower-cased because it sits mid-sentence after "New"; the declaration spells it as a display
 * label ("Scaffold packs" → "Scaffold pack") and "New Scaffold pack" reads as a typo.
 */
export function createNoun(resource: string, singularLabel?: string): string {
    return singularLabel ? singularLabel.toLocaleLowerCase() : resource;
}

/**
 * Frame's own row-actions column, rendered from the resource's `#[RowActions]` declaration.
 *
 * Three flagship surfaces had copy-pasted this component verbatim — same `useRemoveResource`,
 * same `window.confirm`, same trash icon — differing only in the noun, which the declaration
 * was already carrying two fields away (`singularLabel`).
 *
 * ⚠️ Two gates, and they are not the same question. `actions` is what the RESOURCE declared
 * (a presentation fact, resolved from the manifest); `can('delete', resource)` is what THIS
 * ACTOR may do. Neither substitutes for the other, and folding them would be the estate's
 * recurring defect — a presentation default silently revoking, or silently re-opening, a
 * capability someone else declared.
 *
 * Styling is inline + primitives only, never class names: a host's Tailwind does not scan
 * `node_modules`, so a `className` here renders correct markup with no styles behind an
 * HTTP 200. The inline rules also out-specify whatever the host's Button primitive brings,
 * which is what keeps this a quiet ghost icon rather than a solid primary button per row.
 */
export function DefaultRowActions({
    record,
    resource,
    actions,
    singularLabel,
}: RowActionsSlotProps) {
    const { t } = useFrameMessages();
    const { primitives, can } = useFrameInjection();
    const { Button } = primitives;
    const remove = useRowRemove(resource);

    if (!actions.includes('delete') || !can('delete', resource)) return null;

    const noun = createNoun(resource, singularLabel);
    const id = String(record.id ?? '');

    return (
        <div
            data-frame-slot="RowActions"
            style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}
        >
            <Button
                type="button"
                data-frame-action="delete"
                aria-label={t("schemastud-frame::messages.delete_noun", { noun: noun })}
                title={t("schemastud-frame::messages.delete_noun", { noun: noun })}
                disabled={remove.isPending || id === ''}
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '1.75rem',
                    height: '1.75rem',
                    padding: 0,
                    background: 'transparent',
                    border: 'none',
                    boxShadow: 'none',
                    cursor: 'pointer',
                    color: 'var(--destructive, #dc2626)',
                    opacity: remove.isPending ? 0.5 : 1,
                }}
                onClick={(event: { stopPropagation: () => void }) => {
                    // The row itself is the open affordance; without this the confirm fires
                    // AND the record opens behind it.
                    event.stopPropagation();
                    if (window.confirm(t("schemastud-frame::messages.delete_noun_value", { noun: noun, value: recordName(record) }))) {
                        remove.mutate(id);
                    }
                }}
            >
                <Trash2 aria-hidden style={{ width: '1rem', height: '1rem' }} />
            </Button>
        </div>
    );
}

/**
 * What to call this row in the confirm sentence. `name` / `title` / `label` in that order —
 * the three the estate's records actually carry — then the id, then nothing rather than the
 * literal string "undefined".
 */
function recordName(record: Row): string {
    for (const field of ['name', 'title', 'label'] as const) {
        const value = record[field];
        if (typeof value === 'string' && value !== '') return value;
    }
    return String(record.id ?? '');
}

export function DefaultCell({ column, record }: CellSlotProps) {
    if (column.cell) return <>{column.cell(record)}</>;
    // Dotted-pointer aware: a column may name a node inside a folded sub-projection
    // (`commerce.plan`), which a flat index would miss.
    const value = getPath(record, column.field);
    if (value === null || value === undefined) return <></>;
    // An enum value shows by its label (frame-foundation 76); a value outside the map shows raw.
    const raw = String(value);
    const label = column.enumLabels && Object.hasOwn(column.enumLabels, raw) ? column.enumLabels[raw] : undefined;
    if (label !== undefined) return <>{label}</>;

    if (typeof value === 'object' && !Array.isArray(value) && Object.hasOwn(value, 'name')) {
        const { name } = value as { name: unknown };
        if (typeof name === 'string' || typeof name === 'number' || typeof name === 'boolean') {
            return <>{String(name)}</>;
        }
    }

    return <>{raw}</>;
}

export function DefaultEmpty() {
    const { t } = useFrameMessages();
    return (
        <div data-frame-slot="Empty" style={{ padding: '2rem', textAlign: 'center', opacity: 0.6 }}>{t("schemastud-frame::messages.no_records")}</div>
    );
}

/**
 * The list read FAILED (api-surface-coherence 107) — say so, and offer the retry.
 *
 * Deliberately shows the message the transport carried rather than a fixed string: the
 * defect this slot exists for was a 500 whose body named the exact missing table, hidden
 * behind "No records." for a day.
 */
export function DefaultErrorState({ error, retry }: ErrorSlotProps) {
    const { t } = useFrameMessages();
    const message =
        error instanceof Error ? error.message : typeof error === 'string' ? error : null;

    return (
        <div
            data-frame-slot="ErrorState"
            role="alert"
            style={{ padding: '2rem', textAlign: 'center' }}
        >
            <div>{t("schemastud-frame::messages.could_not_load_this_list")}</div>
            {message ? (
                <div style={{ marginTop: '0.5rem', opacity: 0.7, fontSize: '0.875em' }}>
                    {message}
                </div>
            ) : null}
            <button type="button" onClick={retry} style={{ marginTop: '0.75rem' }}>{t("schemastud-frame::messages.retry")}</button>
        </div>
    );
}

/**
 * A record read answered 404 — a DISTINCT terminal state from a failed read (api-surface-coherence /
 * C17). "Not found" is final: retrying a 404 just 404s again, so unlike `DefaultErrorState` it offers
 * no retry. The host detail sheet imports this so a 404 there renders the SAME not-found state.
 */
export function DefaultNotFound({ message }: { message?: string }) {
    const { t } = useFrameMessages();
    return (
        <div
            data-frame-slot="NotFound"
            role="alert"
            style={{ padding: '2rem', textAlign: 'center', opacity: 0.7 }}
        >
            {message ?? t("schemastud-frame::messages.this_record_was_not_found")}
        </div>
    );
}

export function DefaultLoading() {
    const { primitives } = useFrameInjection();
    const { Skeleton } = primitives;
    return (
        // Sized and busy: an unsized Skeleton has no height, so a loading list looked EMPTY, and nothing
        // told a waiting reader (or a settle-before-capture helper) that it was still loading.
        <div data-frame-slot="Loading" aria-busy="true">
            <Skeleton className="h-24 w-full" />
        </div>
    );
}

export function DefaultPagination(props: PaginationSlotProps) {
    const { t } = useFrameMessages();
    const {
        primitives: { Button },
    } = useFrameInjection();
    const lastPage =
        props.mode === 'offset' ? Math.max(1, Math.ceil(props.total / props.perPage)) : 1;
    return (
        <div
            data-frame-slot="Pagination"
            style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
        >
            {props.mode === 'cursor' && (
                <Button
                    type="button"
                    disabled={props.disabled || props.isFirst}
                    onClick={props.onFirst}
                >{t("schemastud-frame::messages.first")}</Button>
            )}
            <Button
                type="button"
                disabled={
                    props.disabled ||
                    (props.mode === 'offset' ? props.page <= 1 : !props.hasPrevious)
                }
                onClick={() =>
                    props.mode === 'offset'
                        ? props.onPageChange(props.page - 1)
                        : props.onPrevious()
                }
            >{t("schemastud-frame::messages.pagination.prev_compact")}</Button>
            {props.mode === 'offset' && (
                <span data-frame-page>
                    {props.page} / {lastPage}
                </span>
            )}
            <Button
                type="button"
                disabled={
                    props.disabled ||
                    (props.mode === 'offset' ? props.page >= lastPage : !props.hasNext)
                }
                onClick={() =>
                    props.mode === 'offset' ? props.onPageChange(props.page + 1) : props.onNext()
                }
            >{t("schemastud-frame::messages.pagination.next_compact")}</Button>
        </div>
    );
}

/**
 * Frame's generalized DataTable default — a resource-blind table rendered from the
 * resolved columns + the Cell/RowActions slots. Table atoms stay plain HTML so the
 * default works with no host chrome; a host swaps the whole Table slot to use its
 * own design-system table.
 */
export function DefaultTable(props: {
    columns: FrameColumn[];
    rows: Row[];
    onOpen?: (record: Row) => void;
    Cell: ComponentType<CellSlotProps>;
    RowActions?: ComponentType<{ record: Row }>;
}) {
    const { columns, rows, onOpen, Cell, RowActions } = props;
    // Row rhythm rides the `[data-density]` cascade: vertical padding reads
    // `--density-row-py` off the deployment root (comfortable | compact), so a root
    // override re-treats the whole collection with zero JS — the structural twin of
    // `canvas-surface` (component-seams ticket 36/38). Horizontal padding is fixed
    // (density governs vertical rhythm only). The fallback preserves the pre-token
    // 0.5rem render where no `[data-density]` is in scope (e.g. plain prod mounts).
    const cellStyle = {
        paddingBlock: 'var(--density-row-py, 0.5rem)',
        paddingInline: '0.5rem',
    };
    return (
        <table data-frame-slot="Table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
                <tr>
                    {columns.map((c) => (
                        <th key={c.field} style={{ textAlign: 'left', ...cellStyle }}>
                            {c.header ?? c.field}
                        </th>
                    ))}
                    {RowActions ? <th /> : null}
                </tr>
            </thead>
            <tbody>
                {rows.map((row, i) => (
                    <tr
                        key={(row.id as string) ?? i}
                        data-frame-row
                        onClick={() => onOpen?.(row)}
                        style={{ cursor: onOpen ? 'pointer' : undefined }}
                    >
                        {columns.map((c) => (
                            <td key={c.field} style={cellStyle}>
                                <Cell column={c} record={row} />
                            </td>
                        ))}
                        {RowActions ? (
                            <td onClick={(e) => e.stopPropagation()}>
                                <RowActions record={row} />
                            </td>
                        ) : null}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

/**
 * Frame's cards-path default (realm-dashboards ticket 03): an auto-fill grid of the resolved
 * per-row `Card`. Inline styles like every other default here — a host's Tailwind does not
 * scan `node_modules` — and the gap rides the `--density-gap` token so `[data-density]` at
 * the deployment root re-treats the grid with zero JS, exactly as the table's row rhythm does.
 * The cell, not the card, carries `onOpen`: a card body is the resource's own `list-item`
 * rendering and knows nothing about being clickable.
 *
 * ⚠️ A row that will draw NOTHING takes its cell with it. A dashboard row naming a resource
 * this host does not mount drops (`dashboard-card`'s no-throw contract) — and a cell kept for
 * it is an empty grid track the viewer reads as a card that failed to load, which is exactly
 * the impression the drop exists to avoid. The question is asked once, here, by the same
 * resolver the card will use.
 */
export function DefaultCards({ rows, onOpen, Card }: CardsSlotProps) {
    const { manifestFor, registry, contexts } = useFrameInjection();
    const visible = rows.filter((row) => dashboardRowRenders(row, manifestFor, registry, contexts));

    return (
        <div
            data-frame-slot="Cards"
            style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(18rem, 1fr))',
                gap: 'var(--density-gap, 1rem)',
            }}
        >
            {visible.map((row, i) => (
                <div
                    key={(row.id as string) ?? i}
                    data-frame-card-cell
                    onClick={onOpen ? () => onOpen(row) : undefined}
                    style={{
                        minWidth: 0,
                        cursor: onOpen ? 'pointer' : undefined,
                        // A dashboard's welcome panel is its only row and reads as a page, not a card:
                        // it spans every track instead of sitting in one 18rem cell.
                        gridColumn: row.context === 'welcome' ? '1 / -1' : undefined,
                    }}
                >
                    <Card record={row} />
                </div>
            ))}
        </div>
    );
}

// -----------------------------------------------------------------------------
// Edit slot defaults
// -----------------------------------------------------------------------------

/**
 * Default form body — seam's SchemaForm. Both form modes render through the same SchemaForm:
 * `enriched` draws each declared widget, `bare` (`plainData`) draws inferred controls. The
 * enrich/refine affordance rides a FormIntentBus on formContext (not props).
 */
export function DefaultFormBody(props: FormBodySlotProps) {
    const { schema, readOnly } = props;
    const { formResolver } = useFrameInjection();

    // Canonical form resolution (order: root x-widget > form-by-kind > generic). A form registered
    // for the object's schema kind renders in place of the generic SchemaForm; an explicit root
    // x-widget (heavyweight editor) and any unregistered schema fall through unchanged.
    const CanonicalForm = formResolver?.resolveFormForSchema(schema).form ?? null;
    if (CanonicalForm) {
        return (
            <div data-frame-slot="FormBody" data-frame-readonly={readOnly ? '' : undefined}>
                <CanonicalForm {...props} />
            </div>
        );
    }

    return <SchemaFormBody {...props} />;
}

function SchemaFormBody({
    schema,
    formData,
    intentBus,
    readOnly,
    form,
    onChange,
    onSubmit,
    registerSubmit,
}: FormBodySlotProps) {
    const { schemaFetcher, registry } = useFrameInjection();
    const idPrefix = useId();
    const root = useRef<HTMLDivElement>(null);
    useEffect(() => {
        registerSubmit(() => root.current?.querySelector('form')?.requestSubmit());
        return () => registerSubmit(null);
    }, [registerSubmit]);

    return (
        <div ref={root} data-frame-slot="FormBody" data-frame-readonly={readOnly ? '' : undefined}>
            <SchemaForm
                idPrefix={idPrefix}
                schema={schema}
                formData={formData}
                registry={registry}
                schemaFetcher={schemaFetcher}
                // `bare` is the plain-data mode, acting in the form's resolver after references resolve.
                plainData={form === 'bare'}
                // RJSF's own lock reaches every widget as `readonly`; `disabled` stays, so nothing changes on screen.
                readonly={readOnly}
                disabled={readOnly}
                formContext={{ intentBus, readOnly }}
                // The frame's SaveBar is the one save control; suppress RJSF's own
                // default submit button so the edit surface doesn't show both a
                // "Submit" and a "Save". The form's onSubmit still fires (Enter key,
                // programmatic submit) and drives the same save path.
                uiSchema={{ 'ui:submitButtonOptions': { norender: true } }}
                onChange={(e: { formData?: unknown }) => onChange((e.formData ?? {}) as Row)}
                onSubmit={(e: { formData?: unknown }) => onSubmit((e.formData ?? {}) as Row)}
            />
        </div>
    );
}

export function DefaultToggle({
    value,
    onChange,
}: {
    value: FormMode;
    onChange: (m: FormMode) => void;
}) {
    const { t } = useFrameMessages();
    return (
        <div data-frame-slot="Toggle" role="radiogroup" aria-label={t("schemastud-frame::messages.form_mode")}>
            {(['enriched', 'bare'] as FormMode[]).map((mode) => (
                <label key={mode} style={{ marginRight: '0.5rem' }}>
                    <input
                        type="radio"
                        name="frame-form-mode"
                        checked={value === mode}
                        onChange={() => onChange(mode)}
                    />
                    {t(mode === "enriched" ? "schemastud-frame::messages.enriched" : "schemastud-frame::messages.bare")}
                </label>
            ))}
        </div>
    );
}

// B1 faces (owner-review 18): the inline base that keeps one label visible without motion.css.
const FACES = { display: 'inline-grid' } as const;
const FACE_ON = { gridArea: '1 / 1' } as const;
const FACE_OFF = { gridArea: '1 / 1', opacity: 0, pointerEvents: 'none' } as const;


export function DefaultSaveBar({
    saving,
    canSubmit,
    readOnly,
    onSave,
    onCancel,
}: SaveBarSlotProps) {
    const { t } = useFrameMessages();
    const { primitives } = useFrameInjection();
    const { Button } = primitives;
    return (
        <div
            data-frame-slot="SaveBar"
            data-frame-sticky="save"
            style={{
                // C17 create-chrome: the Save control sticks to the bottom of the scroll area so it
                // stays reachable on a long form; EditShell pairs this with a bottom spacer so the
                // sticky bar cannot cover the last field (UX13/UX14).
                position: 'sticky',
                bottom: 0,
                display: 'flex',
                gap: '0.5rem',
                background: 'var(--background, #fff)',
                borderTop: '1px solid var(--border, rgba(0,0,0,0.1))',
                paddingTop: '0.75rem',
                marginTop: '0.5rem',
            }}
        >
            {onCancel ? (
                <Button type="button" onClick={onCancel} data-frame-action="cancel">{t("schemastud-frame::messages.cancel")}</Button>
            ) : null}
            {!readOnly ? (
                <Button
                    type="button"
                    disabled={saving || !canSubmit}
                    onClick={onSave}
                    data-frame-action="save"
                >
                    {/* B1: both labels in one cell, so Save holds its width while saving. Stacking and hiding
                        are inline (a host without motion.css still shows one label); motion.css adds the fade. */}
                    <span className="motion-faces" style={FACES}>
                        <span
                            className="motion-face"
                            style={saving ? FACE_OFF : FACE_ON}
                            data-face="idle"
                            data-on={!saving}
                            aria-hidden={saving || undefined}
                        >{t("schemastud-frame::messages.save")}</span>
                        <span
                            className="motion-face"
                            style={saving ? FACE_ON : FACE_OFF}
                            data-face="saving"
                            data-on={saving}
                            aria-hidden={!saving || undefined}
                        >{t("schemastud-frame::messages.saving")}</span>
                    </span>
                </Button>
            ) : null}
        </div>
    );
}

export function DefaultContainer({ children }: { children: ReactNode }) {
    const { primitives } = useFrameInjection();
    const { SidePanel } = primitives;
    return <SidePanel data-frame-slot="Container">{children}</SidePanel>;
}
