import {
  createMemoryUrlState,
  navigateTarget,
  resolveActions
} from "./chunk-WLVVD2UI.js";
import {
  FrameActionError
} from "./chunk-X75EBNAR.js";

// src/contexts.ts
var KNOWN_CONTEXTS = [
  "edit",
  "detail",
  "list-column",
  "list-item",
  "row-cell",
  "summary",
  "overview"
];
var INHERITS = {
  "row-cell": "edit",
  overview: "summary"
};

// src/contextRegistry.ts
import { Key, OnKeyDuplicate, createRegistry } from "@schemastud/registry";
var FRAME_CONTEXT_REGISTRANT = "@schemastud/frame";
var FRAME_CONTEXTS_ROOT = "frame.contexts";
var GRAINS = ["property", "record", "collection"];
var SEVEN_GRAINS = {
  edit: "property",
  detail: "property",
  "list-column": "property",
  "row-cell": "property",
  "list-item": "record",
  summary: "collection",
  overview: "collection"
};
function isOneSegment(name) {
  return typeof name === "string" && Key.tryParse(name)?.segments.length === 1;
}
var describeName = (name) => typeof name === "string" ? `"${name}"` : String(name);
function createFrameContextRegistry() {
  const kernel = createRegistry({
    root: FRAME_CONTEXTS_ROOT,
    onKeyDuplicate: OnKeyDuplicate.Supersede,
    description: "frame's render contexts: frame's seven, then a host's (frame-foundation 86, 91)"
  });
  const get = (name) => {
    if (!isOneSegment(name)) return void 0;
    return kernel.has(name) ? kernel.resolve(name) : void 0;
  };
  const registry = {
    register(name, definition = {}, by) {
      if (!isOneSegment(name)) {
        throw new Error(
          `[frame] context ${describeName(name)} is not one registry key segment: lowercase alphanumeric groups joined by "-", "_" or ":", with no dot (it is the last segment of "${FRAME_CONTEXTS_ROOT}.<name>").`
        );
      }
      const fallback = [...definition.fallback ?? []];
      const reserved = [...definition.reserved ?? []];
      if (name === "edit" && fallback.length > 0) {
        throw new Error(`[frame] context "edit" takes no fallback: the form context never cascades (given ${fallback.map(describeName).join(", ")}).`);
      }
      for (const target of fallback) {
        if (!isOneSegment(target)) {
          throw new Error(`[frame] context "${name}" falls back to ${describeName(target)}, which is not one registry key segment.`);
        }
        if (target === name) {
          throw new Error(`[frame] context "${name}" falls back to itself.`);
        }
      }
      if (definition.grain !== void 0 && !GRAINS.includes(definition.grain)) {
        throw new Error(
          `[frame] context "${name}" names grain ${describeName(definition.grain)}; a grain is one of ${GRAINS.map((g) => `"${g}"`).join(", ")}.`
        );
      }
      const displaced = kernel.has(name) ? kernel.resolve(name).grain : void 0;
      if (displaced !== void 0 && definition.grain !== void 0 && definition.grain !== displaced) {
        throw new Error(`[frame] context "${name}" is ${displaced}-grain; a supersession may not make it ${definition.grain}-grain.`);
      }
      const grain = definition.grain ?? displaced;
      kernel.register(
        name,
        Object.freeze({
          name,
          fallback: Object.freeze(fallback),
          reserved: Object.freeze(reserved),
          ...grain ? { grain } : {}
        }),
        typeof by === "string" ? by : null
      );
    },
    assertFallbacks() {
      const names = kernel.names();
      for (const entry of names.map((n) => kernel.resolve(n))) {
        for (const target of entry.fallback) {
          if (!kernel.has(target)) {
            throw new Error(
              `[frame] context "${entry.name}" falls back to "${target}", which is not registered (registered: ${names.join(", ")}).`
            );
          }
          const targetGrain = kernel.resolve(target).grain;
          if (entry.grain !== void 0 && targetGrain !== void 0 && entry.grain !== targetGrain) {
            throw new Error(
              `[frame] context "${entry.name}" is ${entry.grain}-grain but falls back to "${target}", which is ${targetGrain}-grain.`
            );
          }
        }
      }
    },
    has: (name) => get(name) !== void 0,
    get,
    names: () => kernel.names(),
    edges() {
      const out = {};
      for (const name of kernel.names()) {
        const { fallback } = kernel.resolve(name);
        if (fallback.length > 0) out[name] = [...fallback];
      }
      return out;
    },
    registrant: (name) => isOneSegment(name) ? kernel.registrantOf(name) : null,
    superseded: (name) => isOneSegment(name) ? kernel.superseded(name).map(({ entry, by, supersededBy }) => ({ entry, by, supersededBy })) : []
  };
  for (const name of KNOWN_CONTEXTS) {
    const parent = INHERITS[name];
    registry.register(
      name,
      {
        fallback: parent ? [parent] : [],
        reserved: name === "list-column" ? ["row-actions"] : [],
        grain: SEVEN_GRAINS[name]
      },
      FRAME_CONTEXT_REGISTRANT
    );
  }
  return registry;
}
function createFrameContexts(contexts) {
  const registry = createFrameContextRegistry();
  contexts?.(registry);
  registry.assertFallbacks();
  return registry;
}
function asLookup(registry) {
  const { has, get, names, edges, registrant, superseded } = registry;
  return Object.freeze({ has, get, names, edges, registrant, superseded });
}
var frameOnly;
function frameContexts() {
  return frameOnly ??= asLookup(createFrameContexts());
}
function lenderFor(byCtx, ctx, contexts = frameContexts()) {
  for (const context of contexts.get(ctx)?.fallback ?? []) {
    const entry = byCtx?.[context];
    if (entry?.participates) return { context, entry };
  }
  return void 0;
}

// src/resolveWidgetFor.ts
import { mergeUiSchema } from "@schemastud/seam";
var FRAME_CONTEXT_KEYWORD = "x-frame-context";
function mergeOptions(a, b) {
  if (!a) return b;
  if (!b) return a;
  return mergeUiSchema(a, b);
}
var isWidgetComponent = (widget) => widget !== void 0 && typeof widget !== "string";
function resolveWidgetFor(node, ctx, cm, parent, registry, contexts = frameContexts()) {
  if (!cm?.participates) return { widget: void 0, participates: false };
  const lender = parent?.participates ? parent : void 0;
  const cascades = ctx !== "edit" && cm.inheritsBinding !== false && (contexts.get(ctx)?.fallback.length ?? 0) > 0;
  const suppressed = ctx === "row-cell" && cascades && lender?.heavyweight === true;
  const name = cm.widget ?? (cascades && !suppressed ? lender?.widget : void 0);
  const folded = cascades && !suppressed ? mergeOptions(lender?.options, cm.options) : cm.options;
  const schema = {
    ...node,
    ...name ? { "x-widget": name } : {},
    "x-widget-options": folded,
    [FRAME_CONTEXT_KEYWORD]: ctx
  };
  const resolved = registry.resolveEntry(schema, ctx);
  const declared = node["x-widget-options"];
  const options = mergeOptions(
    mergeOptions(
      resolved.config,
      declared && typeof declared === "object" && !Array.isArray(declared) ? declared : void 0
    ),
    folded
  );
  const { options: _, ...rest } = resolved;
  return { ...rest, ...options !== void 0 ? { options } : {}, participates: true };
}

// src/columnKinds.tsx
import { useMessageLocale } from "@schemastud/messages/react";

// src/messages.ts
import { useMessages } from "@schemastud/messages/react";

// messages.default.json
var messages_default_default = {
  version: 1,
  package: "@schemastud/frame",
  sourceLocale: "en",
  namespace: "schemastud-frame",
  sharesWith: null,
  messages: {
    "schemastud-frame::messages.loading": "Loading\u2026",
    "schemastud-frame::messages.this_value_was_not_found": "This :value was not found.",
    "schemastud-frame::messages.retry": "Retry",
    "schemastud-frame::messages.could_not_save_changes": "Could not save changes.",
    "schemastud-frame::messages.save": "Save",
    "schemastud-frame::messages.rich": "Rich",
    "schemastud-frame::messages.source": "Source",
    "schemastud-frame::messages.editor_panels": "Editor panels",
    "schemastud-frame::messages.close_block_palette": "Close block palette",
    "schemastud-frame::messages.open_block_palette": "Open block palette",
    "schemastud-frame::messages.close_inspector": "Close inspector",
    "schemastud-frame::messages.open_inspector": "Open inspector",
    "schemastud-frame::messages.select_a_block_to_edit": "Select a block to edit",
    "schemastud-frame::messages.collection": "Collection",
    "schemastud-frame::messages.missing_missing_category": "Missing: :missing :category",
    "schemastud-frame::messages.add": "+ Add",
    "schemastud-frame::messages.nothing_insertable_here": "Nothing insertable here",
    "schemastud-frame::messages.could_not_load_this_form": "Could not load this form.",
    "schemastud-frame::messages.label_this_cannot_be_undone": ":label? This cannot be undone.",
    "schemastud-frame::messages.cancel": "Cancel",
    "schemastud-frame::messages.working": "Working\u2026",
    "schemastud-frame::messages.dismiss": "Dismiss",
    "schemastud-frame::messages.resource_search_needs_a_frameprovider": "Resource search needs a FrameProvider",
    "schemastud-frame::messages.source_json": "Source JSON",
    "schemastud-frame::messages.complete": "complete",
    "schemastud-frame::messages.incomplete": "incomplete",
    "schemastud-frame::messages.no_widget_registry": "No widget registry.",
    "schemastud-frame::messages.widget_widget_is_not_mounted_no_registry_match": "Widget \u201C:widget\u201D is not mounted (no registry match).",
    "schemastud-frame::messages.no_figures": "No figures.",
    "schemastud-frame::messages.nothing_recent": "Nothing recent.",
    "schemastud-frame::messages.no_periods": "No periods.",
    "schemastud-frame::messages.no_plottable_periods": "No plottable periods.",
    "schemastud-frame::messages.actual": "Actual",
    "schemastud-frame::messages.forecast": "Forecast",
    "schemastud-frame::messages.period": "Period",
    "schemastud-frame::messages.value": "Value",
    "schemastud-frame::messages.basis": "Basis",
    "schemastud-frame::messages.view_all": "View all \u2192",
    "schemastud-frame::messages.panel": "Panel",
    "schemastud-frame::messages.dialog": "Dialog",
    "schemastud-frame::messages.no_resources_match_query": "No resources match \u201C:query\u201D.",
    "schemastud-frame::messages.no_resources_are_available_here": "No resources are available here.",
    "schemastud-frame::messages.search_resources": "Search resources",
    "schemastud-frame::messages.choose_a_resource": "Choose a resource\u2026",
    "schemastud-frame::messages.label_sections": ":label sections",
    "schemastud-frame::messages.choose_a_resource_from_this_section": "Choose a resource from this section.",
    "schemastud-frame::messages.choose_a_section_then_a_resource": "Choose a section, then a resource",
    "schemastud-frame::messages.filter_resources": "Filter resources",
    "schemastud-frame::messages.deselect_all_resources_on_this_page": "Deselect all :resources on this page",
    "schemastud-frame::messages.select_all_resources_on_this_page": "Select all :resources on this page",
    "schemastud-frame::messages.couldn_t_load_resources_your_selection_is_kept": "Couldn\u2019t load :resources. Your selection is kept.",
    "schemastud-frame::messages.try_again": "Try again",
    "schemastud-frame::messages.dynamic": "Dynamic",
    "schemastud-frame::messages.all_matching": "All matching",
    "schemastud-frame::messages.all_resources": "All :resources",
    "schemastud-frame::messages.selection_cleared": "Selection cleared.",
    "schemastud-frame::messages.undo": "Undo",
    "schemastud-frame::messages.select_all_value_matching": "Select all :value matching",
    "schemastud-frame::messages.clear": "Clear",
    "schemastud-frame::messages.excluded_resources": "Excluded :resources",
    "schemastud-frame::messages.picked_resources": "Picked :resources",
    "schemastud-frame::messages.excluded": "Excluded:",
    "schemastud-frame::messages.picked": "Picked:",
    "schemastud-frame::messages.include_name_again": "Include :name again",
    "schemastud-frame::messages.remove_name": "Remove :name",
    "schemastud-frame::messages.picker.search_aria": "Search :resources",
    "schemastud-frame::messages.search_failed": "Search failed.",
    "schemastud-frame::messages.no_resources_match_dq_try_fewer_words_or_browse_with_filters": "No :resources match \u201C:dq\u201D. Try fewer words, or browse with filters.",
    "schemastud-frame::messages.no_resources_yet": "No :resources yet.",
    "schemastud-frame::messages.picker.choose_title": "Choose a :resource",
    "schemastud-frame::messages.choose_resources": "Choose :resources",
    "schemastud-frame::messages.filter_and_sort_with_the_resources_list_s_own_columns_and_facets": "Filter and sort with the :resources list\u2019s own columns and facets.",
    "schemastud-frame::messages.define_a_set_of_resources": "Define a set of :resources\u2026",
    "schemastud-frame::messages.picker.choose_placeholder": "Choose a :resource\u2026",
    "schemastud-frame::messages.add_resources": "Add :resources\u2026",
    "schemastud-frame::messages.picker.add_title": "Add :resources",
    "schemastud-frame::messages.search_resources_or_browse_all_with_filters": "Search :resources, or browse all with filters.",
    "schemastud-frame::messages.picks_are_kept_across_pages_filters_and_sorts": "Picks are kept across pages, filters and sorts.",
    "schemastud-frame::messages.form_mode": "Form mode",
    "schemastud-frame::messages.saving": "Saving\u2026",
    "schemastud-frame::messages.enriching": "Enriching\u2026",
    "schemastud-frame::messages.enrich_with_splicewire": "\u2728 Enrich with Splicewire",
    "schemastud-frame::messages.open": "Open",
    "schemastud-frame::messages.click_to_sort_shift_click_to_add_a_secondary_sort": "Click to sort; shift-click to add a secondary sort",
    "schemastud-frame::messages.yes": "Yes",
    "schemastud-frame::messages.no": "No",
    "schemastud-frame::messages.no_records": "No records.",
    "schemastud-frame::messages.could_not_load_this_list": "Could not load this list.",
    "schemastud-frame::messages.new_resource": "New :resource",
    "schemastud-frame::messages.rows": "Rows",
    "schemastud-frame::messages.rows_per_page": "Rows per page",
    "schemastud-frame::messages.first": "First",
    "schemastud-frame::messages.prev": "\u2039 Prev",
    "schemastud-frame::messages.next": "Next \u203A",
    "schemastud-frame::messages.delete_noun": "Delete :noun",
    "schemastud-frame::messages.delete_noun_value": 'Delete :noun ":value"?',
    "schemastud-frame::messages.this_record_was_not_found": "This record was not found.",
    "schemastud-frame::messages.pagination.prev_compact": "Prev",
    "schemastud-frame::messages.pagination.next_compact": "Next",
    "schemastud-frame::messages.action_done": ":label done.",
    "schemastud-frame::messages.action_failed": ":label failed.",
    "schemastud-frame::messages.action_unlock_failed": "Could not unlock :label.",
    "schemastud-frame::messages.host_cannot_send_actions": "This host cannot send actions.",
    "schemastud-frame::messages.could_not_load_this_record": "Could not load this record.",
    "schemastud-frame::messages.saved": "Saved",
    "schemastud-frame::messages.unsaved": "Unsaved",
    "schemastud-frame::messages.other": "Other",
    "schemastud-frame::messages.resource": "Resource",
    "schemastud-frame::messages.enriched": "enriched",
    "schemastud-frame::messages.bare": "bare",
    "schemastud-frame::messages.deselect_name": "Deselect :name",
    "schemastud-frame::messages.select_name": "Select :name",
    "schemastud-frame::messages.save_dynamic_set": "Save dynamic set",
    "schemastud-frame::messages.use_all_matching": "Use all matching :resources",
    "schemastud-frame::messages.use_count_matching": "{1} Use :shown :one (all matching)|[0,*] Use :shown :many (all matching)",
    "schemastud-frame::messages.use_count": "{0} Use none|{1} Use :shown :one|[2,*] Use :shown :many",
    "schemastud-frame::messages.picker.name_header": "Name",
    "schemastud-frame::messages.picker.every": "Every :resource",
    "schemastud-frame::messages.picker.every_filtered": "Every :resource matching these filters",
    "schemastud-frame::messages.picker.every_except": "{1} Every :resource except :excluded|[0,*] Every :resource except :excluded",
    "schemastud-frame::messages.picker.every_filtered_except": "{1} Every :resource matching these filters except :excluded|[0,*] Every :resource matching these filters except :excluded",
    "schemastud-frame::messages.picker.today": "{1} \xB7 :shownCount today|[0,*] \xB7 :shownCount today",
    "schemastud-frame::messages.picker.today_limit": "{1} \xB7 up to :shownCount today|[0,*] \xB7 up to :shownCount today",
    "schemastud-frame::messages.picker.dynamic_description": ":filter \u2014 new matches join when it runs.",
    "schemastud-frame::messages.picker.matching_description": ":filter \u2014 counted again when the action runs.",
    "schemastud-frame::messages.picker.selected": "{1} :shownCount :one selected|[0,*] :shownCount :many selected",
    "schemastud-frame::messages.picker.selected_matching": "{1} :shownCount :one selected \xB7 :total matching|[0,*] :shownCount :many selected \xB7 :total matching",
    "schemastud-frame::messages.picker.matches_single": "{1} :shownCount :one match. Choose one.|[0,*] :shownCount :many match. Choose one.",
    "schemastud-frame::messages.picker.matches_multi": "{1} :shownCount :one match. Tick rows, or take the whole result.|[0,*] :shownCount :many match. Tick rows, or take the whole result.",
    "schemastud-frame::messages.picker.matches_unknown_single": ":many match. Choose one.",
    "schemastud-frame::messages.picker.matches_unknown_multi": ":many match. Tick rows, or take the whole result.",
    "schemastud-frame::messages.picker.more": "{1} +:shownCount more|[0,*] +:shownCount more",
    "schemastud-frame::messages.picker.search_count": "{1} Search :shownCount :resources\u2026|[0,*] Search :shownCount :resources\u2026",
    "schemastud-frame::messages.picker.search": "Search :resources\u2026",
    "schemastud-frame::messages.picker.results_unknown_shown": "{1} :shownCount shown shown|[0,*] :shownCount shown shown",
    "schemastud-frame::messages.picker.results_unknown_matching": "{1} :shownCount shown matching|[0,*] :shownCount shown matching",
    "schemastud-frame::messages.picker.results_partial_shown": "{1} :shownCount of :total shown|[0,*] :shownCount of :total shown",
    "schemastud-frame::messages.picker.results_partial_matching": "{1} :shownCount of :total matching|[0,*] :shownCount of :total matching",
    "schemastud-frame::messages.picker.results_shown": "{1} :shownCount shown|[0,*] :shownCount shown",
    "schemastud-frame::messages.picker.results_matching": "{1} :shownCount matching|[0,*] :shownCount matching",
    "schemastud-frame::messages.picker.browse": "Browse all with filters",
    "schemastud-frame::messages.picker.browse_count": "{1} Browse all :shownCount with filters|[0,*] Browse all :shownCount with filters",
    "schemastud-frame::messages.picker.set_summary": "Every :resource by filter",
    "schemastud-frame::messages.picker.set_summary_except": "{1} Every :resource by filter, except :excluded|[0,*] Every :resource by filter, except :excluded",
    "schemastud-frame::messages.picker.summary_count": "{1} :shownCount :one|[0,*] :shownCount :many",
    "schemastud-frame::messages.kind.count": "{1} :shownCount resource|[0,*] :shownCount resources",
    "schemastud-frame::messages.kind.total": "{1} :total resource|[0,*] :total resources",
    "schemastud-frame::messages.kind.picked_total": "{1} :shownCount of :total picked|[0,*] :shownCount of :total picked",
    "schemastud-frame::messages.kind.summary": ":label: :names",
    "schemastud-frame::messages.kind.summary_empty": ":label: none chosen",
    "schemastud-frame::messages.kind.section": "{1} :label, :shownCount resource|[0,*] :label, :shownCount resources",
    "schemastud-frame::messages.kind.section_picked": "{1} :label, :shownCount resource, has a pick|[0,*] :label, :shownCount resources, has a pick",
    "schemastud-frame::messages.actions.confirm": ":label?",
    "schemastud-frame::messages.region.open": "Open :name",
    "schemastud-frame::messages.region.close": "Close :name",
    "schemastud-frame::messages.status.nodes": "{1} :shownCount node|[0,*] :shownCount nodes",
    "schemastud-frame::messages.status.required_progress": "{1} :total required (:filled of :total)|[0,*] :total required (:filled of :total)",
    "schemastud-frame::messages.status.grammar_valid": "grammar \u2713 valid",
    "schemastud-frame::messages.status.grammar_invalid": "grammar \u2717",
    "schemastud-frame::messages.pagination.summary": "{1} Page :page of :lastPage \xB7 :total total|[0,*] Page :page of :lastPage \xB7 :total total",
    "schemastud-frame::messages.column.more": "{1} +:shownCount more|[0,*] +:shownCount more",
    "schemastud-frame::messages.trend.empty": ":label: no periods.",
    "schemastud-frame::messages.trend.one": "{1} :label: :shownCount period, :period: :value.|[0,*] :label: :shownCount periods, :period: :value.",
    "schemastud-frame::messages.trend.one_forecast": "{1} :label: :shownCount period, :period: :value (forecast).|[0,*] :label: :shownCount periods, :period: :value (forecast).",
    "schemastud-frame::messages.trend.span": "{1} :label: :shownCount period, :first to :last.|[0,*] :label: :shownCount periods, :first to :last.",
    "schemastud-frame::messages.trend.span_forecast": "{1} :label: :shownCount period, :first to :last; :forecast forecast from :forecastFrom.|[0,*] :label: :shownCount periods, :first to :last; :forecast forecast from :forecastFrom."
  },
  notes: {
    "schemastud-frame::messages.region.open": `Button that opens an editor panel. :name is the host's own, already-translated name for the panel, as it reads mid-sentence (e.g. "media library"). Use :Name where your word order puts it first.`,
    "schemastud-frame::messages.region.close": `Button that closes an editor panel. :name is the host's own, already-translated name for the panel, as it reads mid-sentence (e.g. "media library"). Use :Name where your word order puts it first.`
  }
};

// src/messages.ts
var useFrameMessages = () => useMessages(messages_default_default.messages);

// src/columnKinds.tsx
import { useId as useId10, useMemo as useMemo7 } from "react";

// src/context.tsx
import { createContext as createContext2, useContext as useContext4, useMemo as useMemo6 } from "react";
import { QueryClientContext as QueryClientContext2 } from "@tanstack/react-query";
import { FacetsProvider } from "@schemastud/facets";
import { WidgetRegistryContext as WidgetRegistryContext3, defaultRegistry } from "@schemastud/seam";

// src/ResourceRefWidget.tsx
import { useMemo as useMemo5 } from "react";
import { widgetFormContext } from "@schemastud/seam";

// src/resource-picker/RecordPicker.tsx
import {
  Fragment as Fragment7,
  createContext,
  useCallback as useCallback4,
  useContext as useContext3,
  useEffect as useEffect4,
  useId as useId9,
  useMemo as useMemo4,
  useRef as useRef6,
  useState as useState5
} from "react";
import { QueryClient, QueryClientContext, QueryClientProvider } from "@tanstack/react-query";
import "@schemastud/facets";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  cn,
  useIsMobile as useIsMobile2
} from "@schemastud/ui";
import { Check, ChevronsUpDown as ChevronsUpDown2, ListFilter, Loader2, Search, X } from "lucide-react";

// src/ListShell.tsx
import { useLayoutEffect, useRef as useRef4, useState as useState3 } from "react";
import { ListFilters } from "@schemastud/facets";

// src/listItemRendersCards.ts
function listItemRendersCards(manifest, schema, registry) {
  const cm = manifest.byNode[""]?.["list-item"];
  if (!cm?.participates) return false;
  const resolved = resolveWidgetFor(schema, "list-item", cm, void 0, registry);
  return cm.widget !== void 0 && resolved.bound === false || isWidgetComponent(resolved.widget);
}

// src/useListShell.tsx
import { useCallback as useCallback2, useEffect as useEffect2, useMemo as useMemo3, useRef as useRef3 } from "react";
import { useListFilters } from "@schemastud/facets";

// src/getPath.ts
function getPath(record, field) {
  if (!field.includes(".")) {
    return record?.[field];
  }
  let cursor = record;
  for (const segment of field.split(".")) {
    if (cursor === null || cursor === void 0 || typeof cursor !== "object") {
      return void 0;
    }
    cursor = cursor[segment];
  }
  return cursor;
}

// src/EditableCell.tsx
import { useContext, useId, useState } from "react";
import { asNumber, getSchemaType } from "@rjsf/utils";
import {
  UnboundWidget,
  WidgetRegistryContext,
  asWidget,
  isCompositeNode,
  useRjsfRegistry,
  widgetProps
} from "@schemastud/seam";
import { jsx } from "react/jsx-runtime";
function scalar(value) {
  if (value === null || value === void 0) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
var CELL_FORM_CONTEXT = {};
var TRAILING_WITH_PREFIX = /\.([0-9]*0)*$/;
var TRAILING = /[0.]0*$/;
function atCommit(next, schema) {
  const type = getSchemaType(schema);
  const types = Array.isArray(type) ? type : [type];
  if (!types.some((t) => t === "number" || t === "integer") || typeof next !== "string") return next;
  const normalized = next.startsWith(".") ? `0${next}` : next;
  return TRAILING_WITH_PREFIX.test(normalized) ? asNumber(normalized.replace(TRAILING, "")) : asNumber(normalized);
}
function ReadProjection({ value }) {
  return /* @__PURE__ */ jsx("span", { "data-frame-cell-value": true, children: scalar(value) });
}
function EditableCell({
  node,
  rootSchema,
  rowCell,
  byCtx,
  value,
  onCommit,
  registry: registryProp,
  contexts: contextsProp
}) {
  const ctxRegistry = useContext(WidgetRegistryContext);
  const registry = registryProp ?? ctxRegistry;
  const injection = useOptionalFrameInjection();
  const contexts = contextsProp ?? injection?.contexts ?? frameContexts();
  if (!registry) {
    throw new Error("[frame] EditableCell requires a WidgetRegistry (prop or WidgetRegistryContext).");
  }
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const rjsfRegistry = useRjsfRegistry(rootSchema, CELL_FORM_CONTEXT);
  const id = useId();
  const lender = lenderFor(byCtx, "row-cell", contexts);
  const resolved = resolveWidgetFor(node, "row-cell", rowCell, lender?.entry, registry, contexts);
  const component = resolved.participates ? asWidget(resolved.widget) : void 0;
  const formsField = !rowCell?.widget && isCompositeNode(node, rootSchema);
  if (resolved.participates && resolved.bound === false && resolved.name !== void 0 && !formsField) {
    return /* @__PURE__ */ jsx(UnboundWidget, { context: "row-cell", name: resolved.name });
  }
  const Widget = formsField ? void 0 : component;
  if (!Widget) {
    return /* @__PURE__ */ jsx("div", { "data-frame-cell": "readonly", children: /* @__PURE__ */ jsx(ReadProjection, { value }) });
  }
  const activate = () => {
    setDraft(value);
    setEditing(true);
  };
  const commit = (next) => {
    setEditing(false);
    const committed = atCommit(next, rjsfRegistry.schemaUtils.retrieveSchema(node, next));
    if (committed !== value) onCommit(committed);
  };
  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };
  if (!editing) {
    return /* @__PURE__ */ jsx(
      "div",
      {
        "data-frame-cell": "editable",
        role: "button",
        tabIndex: 0,
        onClick: activate,
        onFocus: activate,
        children: /* @__PURE__ */ jsx(ReadProjection, { value })
      }
    );
  }
  return /* @__PURE__ */ jsx(
    "div",
    {
      "data-frame-cell": "editing",
      onBlur: () => commit(draft),
      onKeyDown: (e) => {
        if (e.key === "Escape") cancel();
      },
      children: /* @__PURE__ */ jsx(
        Widget,
        {
          ...widgetProps({
            registry: rjsfRegistry,
            schema: node,
            value: draft,
            name: "",
            id,
            readonly: false,
            disabled: false,
            autofocus: true,
            options: resolved.options,
            onChange: (next) => setDraft(next)
          })
        }
      )
    }
  );
}

// src/SchemaView.tsx
import { useContext as useContext2, useId as useId2 } from "react";
import {
  UnboundWidget as UnboundWidget2,
  WidgetRegistryContext as WidgetRegistryContext2,
  asWidget as asWidget2,
  isCompositeNode as isCompositeNode2,
  useRjsfRegistry as useRjsfRegistry2,
  widgetProps as widgetProps2
} from "@schemastud/seam";
import { jsx as jsx2, jsxs } from "react/jsx-runtime";
function labelize(key, cm) {
  if (cm?.label) return cm.label;
  return key.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^\w/, (c) => c.toUpperCase());
}
function scalar2(value) {
  if (value === null || value === void 0) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
var READ_FORM_CONTEXT = {};
function FallbackValue({ value, node }) {
  const { t } = useFrameMessages();
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return /* @__PURE__ */ jsx2("span", { "data-frame-view-value": true, children: scalar2(value) });
  }
  const properties = node?.properties ?? {};
  const declaredOr = (key) => {
    const title = properties[key]?.title;
    return typeof title === "string" && title.trim() ? title : labelize(key);
  };
  const entries = Object.entries(value);
  return /* @__PURE__ */ jsxs("div", { "data-frame-view-structured": true, children: [
    /* @__PURE__ */ jsx2("dl", { children: entries.map(([key, entry]) => /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx2("dt", { "data-frame-view-label": true, children: declaredOr(key) }),
      /* @__PURE__ */ jsx2("dd", { "data-frame-view-value": true, children: scalar2(entry) })
    ] }, key)) }),
    /* @__PURE__ */ jsxs("details", { children: [
      /* @__PURE__ */ jsx2("summary", { children: t("schemastud-frame::messages.source_json") }),
      /* @__PURE__ */ jsx2("pre", { "data-frame-view-json": true, children: JSON.stringify(value, null, 2) })
    ] })
  ] });
}
function ViewNode({
  node,
  name,
  ctx,
  cm,
  label,
  value,
  registry,
  rjsfRegistry,
  rootSchema,
  lender,
  contexts
}) {
  const id = useId2();
  const resolved = resolveWidgetFor(node, ctx, cm, lender, registry, contexts);
  const formsField = ctx === "detail" && !cm?.widget && isCompositeNode2(node, rootSchema);
  if (resolved.participates && resolved.bound === false && resolved.name !== void 0 && !formsField) {
    return /* @__PURE__ */ jsx2(UnboundWidget2, { context: ctx, name: resolved.name, label, pointer: `/${name}`.replace(/^\/$/, "") });
  }
  const component = resolved.participates ? asWidget2(resolved.widget) : void 0;
  const Widget = formsField ? void 0 : component;
  return /* @__PURE__ */ jsxs("div", { "data-frame-view": "field", children: [
    /* @__PURE__ */ jsx2("span", { "data-frame-view-label": true, children: label }),
    Widget ? /* @__PURE__ */ jsx2(
      Widget,
      {
        ...widgetProps2({
          registry: rjsfRegistry,
          schema: node,
          value,
          name,
          id,
          label,
          readonly: true,
          disabled: true,
          options: resolved.options
        })
      }
    ) : /* @__PURE__ */ jsx2(FallbackValue, { value, node })
  ] });
}
function SchemaView({ schema, record, manifest, context, registry: registryProp, contexts: contextsProp }) {
  const ctxRegistry = useContext2(WidgetRegistryContext2);
  const registry = registryProp ?? ctxRegistry;
  const injection = useOptionalFrameInjection();
  const contexts = contextsProp ?? injection?.contexts ?? frameContexts();
  const rjsfRegistry = useRjsfRegistry2(schema, READ_FORM_CONTEXT);
  if (!registry) {
    throw new Error("[frame] SchemaView requires a WidgetRegistry (prop or WidgetRegistryContext).");
  }
  if (contexts.get(context)?.grain === "record") {
    const rootNode = schema;
    const byCtx = manifest.byNode[""];
    const cm = byCtx?.[context];
    const lender = lenderFor(byCtx, context, contexts)?.entry;
    return /* @__PURE__ */ jsx2("div", { "data-frame-view": context, children: /* @__PURE__ */ jsx2(
      ViewNode,
      {
        node: rootNode,
        name: "",
        rjsfRegistry,
        rootSchema: schema,
        ctx: context,
        cm,
        label: labelize("", cm),
        value: record,
        registry,
        lender,
        contexts
      }
    ) });
  }
  const properties = schema.properties ?? {};
  return /* @__PURE__ */ jsx2("div", { "data-frame-view": "detail", children: Object.keys(properties).map((key) => {
    const cm = manifest.byNode[key]?.detail;
    if (cm?.participates === false) return null;
    return /* @__PURE__ */ jsx2(
      ViewNode,
      {
        node: properties[key],
        name: key,
        rjsfRegistry,
        rootSchema: schema,
        ctx: "detail",
        cm,
        label: labelize(key, cm),
        value: record[key],
        registry
      },
      key
    );
  }) });
}

// src/slots/defaults.tsx
import { SchemaForm } from "@schemastud/seam";
import { useEffect, useId as useId6, useRef } from "react";
import { Trash2 } from "lucide-react";

// src/cards/StatRow.tsx
import { StatTile } from "@schemastud/ui";

// src/cards/chrome.tsx
import { Card, CardContent, CardDescription, CardHeader } from "@schemastud/ui";
import { Fragment, jsx as jsx3, jsxs as jsxs2 } from "react/jsx-runtime";
var ROOT_NODE = { type: "object" };
function CardLink({
  href,
  className,
  children,
  ariaLabel,
  marker,
  options
}) {
  const render = options?.renderLink;
  if (render) {
    return render({ href, className, children, ...ariaLabel ? { "aria-label": ariaLabel } : {} });
  }
  return /* @__PURE__ */ jsx3("a", { href, className, "aria-label": ariaLabel, ...marker ?? {}, children });
}
function CardHeading({
  label,
  href,
  Icon,
  options
}) {
  const body = /* @__PURE__ */ jsxs2(Fragment, { children: [
    Icon ? /* @__PURE__ */ jsx3(Icon, { className: "size-3.5" }) : null,
    /* @__PURE__ */ jsx3("span", { className: "truncate", children: label })
  ] });
  const className = "flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground";
  if (!href) {
    return /* @__PURE__ */ jsx3("h3", { "data-frame-card-heading": true, className, children: body });
  }
  return /* @__PURE__ */ jsx3(
    CardLink,
    {
      href,
      className: `${className} hover:text-foreground`,
      marker: { "data-frame-card-heading": "" },
      options,
      children: body
    }
  );
}
function ViewAllLink({ href, options }) {
  const { t } = useFrameMessages();
  if (!href) return null;
  return /* @__PURE__ */ jsx3(
    CardLink,
    {
      href,
      className: "inline-flex items-center gap-1 text-sm text-primary hover:underline",
      marker: { "data-frame-card-link": "" },
      options,
      children: t("schemastud-frame::messages.view_all")
    }
  );
}
function EmptyState({ children }) {
  return /* @__PURE__ */ jsx3(
    "div",
    {
      "data-frame-card-empty": true,
      className: "rounded-md border border-dashed px-3 py-6 text-center text-sm text-muted-foreground",
      children
    }
  );
}
function OverviewFrame({
  card,
  label,
  Icon,
  href,
  period,
  note,
  headline,
  fallback,
  options,
  children
}) {
  return /* @__PURE__ */ jsxs2(Card, { "data-frame-card": card, children: [
    /* @__PURE__ */ jsxs2(CardHeader, { className: "p-4 pb-2", children: [
      /* @__PURE__ */ jsx3(CardHeading, { label, href, Icon, options }),
      period ? /* @__PURE__ */ jsx3(CardDescription, { children: period }) : null
    ] }),
    /* @__PURE__ */ jsxs2(CardContent, { className: "space-y-4 p-4 pt-0", children: [
      headline ? /* @__PURE__ */ jsxs2("div", { children: [
        /* @__PURE__ */ jsx3("div", { className: "text-3xl font-semibold tabular-nums", "data-frame-figure": headline.key, children: headline.value }),
        /* @__PURE__ */ jsx3("div", { className: "text-xs text-muted-foreground", children: headline.label })
      ] }) : fallback ?? null,
      children,
      note ? /* @__PURE__ */ jsx3("p", { "data-frame-card-note": true, className: "text-xs text-muted-foreground", children: note }) : null,
      /* @__PURE__ */ jsx3(ViewAllLink, { href, options })
    ] })
  ] });
}

// src/cards/StatRow.tsx
import { displayLabel } from "@schemastud/seam";
import { jsx as jsx4, jsxs as jsxs3 } from "react/jsx-runtime";
function StatRow({ value, options, row }) {
  const { t } = useFrameMessages();
  const figures = value?.figures ?? [];
  const label = displayLabel({ title: value?.label ?? row?.label }, value?.key);
  const Icon = options?.iconFor?.(value?.icon ?? row?.icon);
  return /* @__PURE__ */ jsxs3("section", { "data-frame-card": "stat-row", className: "space-y-2", children: [
    /* @__PURE__ */ jsx4(CardHeading, { label, href: row?.href, Icon, options }),
    figures.length === 0 ? /* @__PURE__ */ jsx4(EmptyState, { children: t("schemastud-frame::messages.no_figures") }) : /* @__PURE__ */ jsx4(
      "div",
      {
        className: "grid gap-3",
        style: { gridTemplateColumns: "repeat(auto-fill, minmax(9rem, 1fr))" },
        children: figures.map((figure) => /* @__PURE__ */ jsx4(
          StatTile,
          {
            label: figure.label,
            value: figure.value,
            tone: figure.tone ?? "default"
          },
          figure.key
        ))
      }
    )
  ] });
}

// src/cards/FigureCard.tsx
import { displayLabel as displayLabel2 } from "@schemastud/seam";
import { jsx as jsx5, jsxs as jsxs4 } from "react/jsx-runtime";
function FigureCard({ value, options, row }) {
  const { t } = useFrameMessages();
  const figures = value?.figures ?? [];
  const headline = value?.overview?.headline ?? void 0;
  const lead = headline ?? figures[0];
  const rest = headline ? figures : figures.slice(1);
  return /* @__PURE__ */ jsx5(
    OverviewFrame,
    {
      card: "figure-card",
      label: displayLabel2({ title: value?.label ?? row?.label }, value?.key),
      Icon: options?.iconFor?.(value?.icon ?? row?.icon),
      href: row?.href,
      period: value?.overview?.period ?? row?.description ?? void 0,
      note: value?.overview?.note ?? void 0,
      headline: lead,
      fallback: /* @__PURE__ */ jsx5(EmptyState, { children: t("schemastud-frame::messages.no_figures") }),
      options,
      children: rest.length > 0 ? /* @__PURE__ */ jsx5(
        "div",
        {
          className: "grid gap-2 text-center",
          style: { gridTemplateColumns: `repeat(${Math.min(rest.length, 4)}, minmax(0, 1fr))` },
          children: rest.map((figure) => /* @__PURE__ */ jsxs4("div", { className: "rounded-md border p-2", "data-frame-figure": figure.key, children: [
            /* @__PURE__ */ jsx5("div", { className: "text-lg font-semibold tabular-nums", children: figure.value }),
            /* @__PURE__ */ jsx5("div", { className: "text-[11px] text-muted-foreground", children: figure.label })
          ] }, figure.key))
        }
      ) : null
    }
  );
}

// src/cards/RecentList.tsx
import { Card as Card2, CardContent as CardContent2, CardHeader as CardHeader2 } from "@schemastud/ui";
import { useId as useId3 } from "react";
import { UnboundWidget as UnboundWidget3, useRjsfRegistry as useRjsfRegistry3, widgetProps as widgetProps3 } from "@schemastud/seam";

// src/cards/RecordLine.tsx
import { Badge } from "@schemastud/ui";
import { jsx as jsx6, jsxs as jsxs5 } from "react/jsx-runtime";
function RecordLine({ value }) {
  const record = value ?? {};
  const text = firstString(record, TEXT_FIELDS) ?? String(record.id ?? "");
  const badge = firstString(record, BADGE_FIELDS);
  const time = firstString(record, TIME_FIELDS);
  const parsed = time ? new Date(time) : void 0;
  const parses = parsed !== void 0 && !Number.isNaN(parsed.getTime());
  return /* @__PURE__ */ jsxs5("div", { "data-frame-record-line": true, className: "flex items-center gap-2 text-sm", children: [
    /* @__PURE__ */ jsx6("span", { "data-frame-record-line-text": true, className: "min-w-0 flex-1 truncate", children: text }),
    badge ? /* @__PURE__ */ jsx6(Badge, { variant: "secondary", "data-frame-record-line-badge": true, className: "shrink-0 font-normal", children: badge }) : null,
    time ? /* @__PURE__ */ jsx6(
      "time",
      {
        "data-frame-record-line-time": true,
        dateTime: time,
        title: parses ? parsed.toLocaleString() : void 0,
        className: "shrink-0 text-xs tabular-nums text-muted-foreground",
        children: formatRecordTime(time)
      }
    ) : null
  ] });
}
var TEXT_FIELDS = ["title", "label", "name", "description", "summary"];
var BADGE_FIELDS = ["event", "status"];
var TIME_FIELDS = ["created_at", "createdAt", "occurred_at", "occurredAt", "updated_at", "updatedAt"];
function firstString(record, fields) {
  for (const field of fields) {
    const value = record[field];
    if (typeof value === "string" && value.trim() !== "") return value;
  }
  return void 0;
}
var MINUTE = 6e4;
var HOUR = 60 * MINUTE;
var DAY = 24 * HOUR;
var WEEK = 7 * DAY;
function formatRecordTime(raw, now = Date.now()) {
  const parsed = new Date(raw);
  const at = parsed.getTime();
  if (Number.isNaN(at)) return raw;
  const delta = at - now;
  const distance = Math.abs(delta);
  if (distance >= WEEK) return parsed.toLocaleDateString();
  const relative = new Intl.RelativeTimeFormat(void 0, { numeric: "auto", style: "narrow" });
  if (distance < MINUTE) return relative.format(0, "second");
  if (distance < HOUR) return relative.format(Math.trunc(delta / MINUTE), "minute");
  if (distance < DAY) return relative.format(Math.trunc(delta / HOUR), "hour");
  return relative.format(Math.trunc(delta / DAY), "day");
}

// src/cards/RecentList.tsx
import { jsx as jsx7, jsxs as jsxs6 } from "react/jsx-runtime";
var LINE_FORM_CONTEXT = {};
function RecentList({ value, options, row }) {
  const { t } = useFrameMessages();
  const { manifestFor, registry } = useFrameWiring();
  const rjsfRegistry = useRjsfRegistry3(ROOT_NODE, LINE_FORM_CONTEXT);
  const lineId = useId3();
  const resource = row?.resource ?? value?.key;
  const items = value?.overview?.items ?? [];
  const label = value?.label ?? row?.label ?? resource ?? "";
  const Icon = options?.iconFor?.(value?.icon ?? row?.icon);
  const target = resource ? manifestFor?.(resource) : void 0;
  const entry = target?.byNode[""]?.["list-item"];
  const resolved = target && entry?.participates ? resolveWidgetFor(ROOT_NODE, "list-item", entry, void 0, registry) : void 0;
  const unboundName = resolved?.bound === false ? resolved.name : void 0;
  const bound = target && unboundName === void 0 ? listItemRendersCards(target, ROOT_NODE, registry) : false;
  const line = recordLineFor(registry);
  return /* @__PURE__ */ jsxs6(Card2, { "data-frame-card": "recent-list", children: [
    /* @__PURE__ */ jsx7(CardHeader2, { className: "p-4 pb-2", children: /* @__PURE__ */ jsx7(CardHeading, { label, href: row?.href, Icon, options }) }),
    /* @__PURE__ */ jsxs6(CardContent2, { className: "space-y-3 p-4 pt-0", children: [
      items.length === 0 ? /* @__PURE__ */ jsx7(EmptyState, { children: t("schemastud-frame::messages.nothing_recent") }) : unboundName !== void 0 ? /* @__PURE__ */ jsx7(UnboundWidget3, { context: "list-item", name: unboundName, label, resource }) : /* @__PURE__ */ jsx7("ol", { "data-frame-recent-items": true, className: "divide-y rounded-md border", children: items.map((item, i) => /* @__PURE__ */ jsx7("li", { className: "px-3 py-2 text-sm", children: bound && target ? /* @__PURE__ */ jsx7(
        SchemaView,
        {
          schema: ROOT_NODE,
          record: item,
          manifest: target,
          context: "list-item",
          registry
        }
      ) : /* @__PURE__ */ jsx7(
        line.Line,
        {
          ...widgetProps3({
            registry: rjsfRegistry,
            schema: ROOT_NODE,
            value: item,
            name: "",
            id: `${lineId}-${i}`,
            label,
            readonly: true,
            disabled: true,
            options: line.options
          })
        }
      ) }, item.id ?? i)) }),
      /* @__PURE__ */ jsx7(ViewAllLink, { href: row?.href, options })
    ] })
  ] });
}
function recordLineFor(registry) {
  const { widget, options } = registry.resolveEntry({ "x-widget": "record-line" });
  return isWidgetComponent(widget) ? { Line: widget, options } : { Line: RecordLine };
}

// src/cards/NavTile.tsx
import { jsx as jsx8, jsxs as jsxs7 } from "react/jsx-runtime";
function NavTile({ value, options }) {
  if (!value?.href) return null;
  const Icon = options?.iconFor?.(value.icon);
  return /* @__PURE__ */ jsxs7(
    CardLink,
    {
      href: value.href,
      className: "group flex items-center gap-3 rounded-md border bg-card p-3 text-card-foreground transition-colors hover:border-primary/40 hover:bg-muted/40",
      marker: { "data-frame-card": "nav-tile" },
      options,
      children: [
        /* @__PURE__ */ jsx8(
          "span",
          {
            "aria-hidden": true,
            className: "grid size-8 flex-none place-items-center rounded-md bg-muted/60 text-muted-foreground group-hover:text-foreground",
            children: Icon ? /* @__PURE__ */ jsx8(Icon, { className: "size-4" }) : /* @__PURE__ */ jsx8("span", { className: "text-xs font-semibold uppercase", children: value.label.slice(0, 1) })
          }
        ),
        /* @__PURE__ */ jsxs7("span", { className: "min-w-0", children: [
          /* @__PURE__ */ jsx8("span", { className: "block truncate text-sm font-medium", children: value.label }),
          value.description ? /* @__PURE__ */ jsx8("span", { className: "block truncate text-[11px] text-muted-foreground", children: value.description }) : null
        ] })
      ]
    }
  );
}

// src/cards/DashboardCard.tsx
import { useId as useId4 } from "react";
import { UnboundWidget as UnboundWidget4, asWidget as asWidget3, useRjsfRegistry as useRjsfRegistry4, widgetProps as widgetProps4 } from "@schemastud/seam";

// src/cards/WelcomePanel.tsx
import { Inbox, UsersRound } from "lucide-react";
import { Card as Card3, CardContent as CardContent3, buttonVariants } from "@schemastud/ui";
import { jsx as jsx9, jsxs as jsxs8 } from "react/jsx-runtime";
function WelcomePanel({ value, options }) {
  const Icon = value.state === "first-run" ? UsersRound : Inbox;
  return /* @__PURE__ */ jsx9(Card3, { "data-frame-card": "welcome", "data-frame-welcome-state": value.state, className: "py-0", children: /* @__PURE__ */ jsxs8(CardContent3, { className: "flex flex-col items-start gap-4 p-6 sm:flex-row sm:gap-5 sm:p-8", children: [
    /* @__PURE__ */ jsx9(
      "span",
      {
        "aria-hidden": true,
        className: "grid size-10 flex-none place-items-center rounded-full bg-muted text-muted-foreground",
        children: /* @__PURE__ */ jsx9(Icon, { className: "size-5" })
      }
    ),
    /* @__PURE__ */ jsxs8("div", { className: "flex min-w-0 flex-col gap-4", children: [
      /* @__PURE__ */ jsxs8("div", { className: "flex flex-col gap-1.5", children: [
        /* @__PURE__ */ jsx9("h2", { className: "text-lg font-semibold leading-tight text-foreground", children: value.heading }),
        /* @__PURE__ */ jsx9("p", { className: "max-w-prose text-sm text-muted-foreground", children: value.body })
      ] }),
      value.actions.length > 0 ? /* @__PURE__ */ jsx9("div", { className: "flex flex-wrap items-center gap-2", "data-frame-welcome-actions": true, children: value.actions.map((action, i) => /* @__PURE__ */ jsx9(
        CardLink,
        {
          href: action.href,
          className: buttonVariants({ variant: i === 0 ? "default" : "outline", size: "sm" }),
          marker: { "data-frame-welcome-action": action.key },
          options,
          children: action.label
        },
        action.key
      )) }) : null,
      value.hint ? /* @__PURE__ */ jsx9("p", { className: "text-sm text-muted-foreground", children: value.hint }) : null
    ] })
  ] }) });
}

// src/cards/DashboardCard.tsx
import { jsx as jsx10 } from "react/jsx-runtime";
function bindingOf(root, ctx) {
  if (!ctx) return void 0;
  const cm = root[ctx];
  return cm?.participates ? cm : void 0;
}
function resolveDashboardCard(row, manifest, registry, contexts = frameContexts()) {
  const root = manifest.byNode[""] ?? {};
  const own = row.context === "overview" ? "overview" : "summary";
  const chain = [own, ...contexts.get(own)?.fallback ?? []];
  for (const ctx of chain) {
    const cm = bindingOf(root, ctx);
    if (!cm) continue;
    const lender = lenderFor(root, ctx, contexts);
    const resolved = resolveWidgetFor(ROOT_NODE, ctx, cm, lender?.entry, registry, contexts);
    const inherited = cm.widget === void 0 && cm.inheritsBinding !== false ? lender?.entry.widget : void 0;
    if (resolved.bound === false || isWidgetComponent(resolved.widget)) {
      return { ...resolved, tier: inherited !== void 0 && lender ? lender.context : ctx };
    }
  }
  return {
    ...resolveWidgetFor(ROOT_NODE, own, { participates: true }, void 0, registry, contexts),
    tier: "default"
  };
}
function dashboardRowRenders(record, manifestFor, registry, contexts = frameContexts()) {
  const row = record;
  if (row.context === "welcome") return typeof row.welcome === "object" && row.welcome !== null;
  if (typeof row.context !== "string" || typeof row.resource !== "string") return true;
  if (row.context === "nav") return true;
  const manifest = manifestFor?.(row.resource);
  if (!manifest) return false;
  const resolved = resolveDashboardCard(row, manifest, registry, contexts);
  return resolved.bound === false || isWidgetComponent(resolved.widget);
}
var CARD_FORM_CONTEXT = {};
function DashboardCard({ value, options }) {
  const { manifestFor, registry, contexts } = useFrameWiring();
  const rjsfRegistry = useRjsfRegistry4(ROOT_NODE, CARD_FORM_CONTEXT);
  const id = useId4();
  const row = value;
  if (!row || typeof row !== "object") return null;
  if (row.context === "nav") {
    return /* @__PURE__ */ jsx10(
      NavTile,
      {
        value: { label: row.label, icon: row.icon, href: row.href, description: row.description },
        options
      }
    );
  }
  if (row.context === "welcome") {
    return row.welcome ? /* @__PURE__ */ jsx10(WelcomePanel, { value: row.welcome, options }) : null;
  }
  const resource = row.resource;
  const manifest = resource ? manifestFor?.(resource) : void 0;
  if (!manifest || !resource) return null;
  const resolved = resolveDashboardCard(row, manifest, registry, contexts);
  const cell = (body2) => /* @__PURE__ */ jsx10("div", { "data-frame-card": "dashboard-card", "data-frame-card-resource": resource, "data-frame-card-context": row.context, children: body2 });
  if (resolved.bound === false && resolved.name !== void 0) {
    const context = row.context === "overview" ? "overview" : "summary";
    return cell(/* @__PURE__ */ jsx10(UnboundWidget4, { context, name: resolved.name, label: row.label, resource }));
  }
  const Widget = asWidget3(resolved.widget);
  if (!Widget) return null;
  const payload = row.summary ?? {
    key: resource,
    label: row.label,
    icon: row.icon,
    figures: []
  };
  const merged = { ...options ?? {}, ...resolved.options ?? {} };
  const body = /* @__PURE__ */ jsx10(
    Widget,
    {
      ...widgetProps4({
        registry: rjsfRegistry,
        schema: ROOT_NODE,
        value: payload,
        name: "",
        id,
        label: row.label,
        readonly: true,
        disabled: true,
        options: merged
      }),
      row
    }
  );
  if (row.context !== "overview" || resolved.tier === "overview" || resolved.tier === "default") return cell(body);
  return cell(
    /* @__PURE__ */ jsx10(
      OverviewFrame,
      {
        card: "overview-frame",
        label: payload.label ?? row.label,
        Icon: merged.iconFor?.(payload.icon ?? row.icon),
        href: row.href,
        period: payload.overview?.period ?? void 0,
        note: payload.overview?.note ?? void 0,
        headline: payload.overview?.headline ?? void 0,
        options: merged,
        children: body
      }
    )
  );
}

// src/cards/TrendCard.tsx
import { createMessages } from "@schemastud/messages";
import { useId as useId5 } from "react";
import { displayLabel as displayLabel3 } from "@schemastud/seam";
import { Fragment as Fragment2, jsx as jsx11, jsxs as jsxs9 } from "react/jsx-runtime";
var PLAIN_NUMBER = /^-?\d+(?:\.\d+)?$/;
function plotValue(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && PLAIN_NUMBER.test(value.trim())) return Number(value.trim());
  return null;
}
function trendSeries(figures) {
  return figures.map((figure, index) => ({
    key: figure.key,
    label: figure.label,
    value: plotValue(figure.value),
    display: figure.value,
    forecast: figure.forecast === true,
    index
  }));
}
function trendSegments(points) {
  const segments = [];
  let previous = null;
  for (const point of points) {
    if (point.value === null) {
      previous = null;
      continue;
    }
    if (previous === null) {
      segments.push({ forecast: point.forecast, points: [point] });
      previous = point;
      continue;
    }
    const forecast = previous.forecast || point.forecast;
    const current = segments[segments.length - 1];
    if (current.points.length === 1) {
      current.forecast = forecast;
      current.points.push(point);
    } else if (current.forecast === forecast) {
      current.points.push(point);
    } else {
      segments.push({ forecast, points: [previous, point] });
    }
    previous = point;
  }
  return segments;
}
function forecastBoundary(points) {
  const first = points.findIndex((point) => point.forecast);
  if (first <= 0) return null;
  for (let i = first - 1; i >= 0; i--) {
    if (points[i].value !== null) return points[i];
  }
  return null;
}
var trendDefaults = { ...createMessages(messages_default_default.messages), number: (count) => String(count) };
function describeTrend(label, points) {
  return describeTrendWithMessages(label, points, trendDefaults);
}
function describeTrendWithMessages(label, points, messages) {
  const { t, choice, number: fmt } = messages;
  if (points.length === 0) return t("schemastud-frame::messages.trend.empty", { label });
  const first = points[0];
  const last = points[points.length - 1];
  if (points.length === 1) return choice(first.forecast ? "schemastud-frame::messages.trend.one_forecast" : "schemastud-frame::messages.trend.one", 1, { label, shownCount: fmt(1), period: first.label, value: first.display });
  const forecast = points.filter((point) => point.forecast);
  return choice(forecast.length ? "schemastud-frame::messages.trend.span_forecast" : "schemastud-frame::messages.trend.span", points.length, {
    label,
    shownCount: fmt(points.length),
    first: first.label,
    last: last.label,
    forecast: fmt(forecast.length),
    forecastFrom: forecast[0]?.label ?? ""
  });
}
var WIDTH = 320;
var HEIGHT = 96;
var PAD = 6;
function scale(points) {
  const values = points.map((point) => point.value).filter((value) => value !== null);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const n = points.length;
  const x = (point) => n === 1 ? WIDTH / 2 : PAD + point.index * (WIDTH - 2 * PAD) / (n - 1);
  const y = (point) => max === min ? HEIGHT / 2 : PAD + (max - point.value) * (HEIGHT - 2 * PAD) / (max - min);
  return { x, y };
}
var STROKE = {
  actual: "text-primary",
  forecast: "text-muted-foreground"
};
function TrendCard({ value, options, row }) {
  const messages = useFrameMessages();
  const { t } = messages;
  const titleId = useId5();
  const figures = value?.figures ?? [];
  const label = displayLabel3({ title: value?.label ?? row?.label }, value?.key);
  const Icon = options?.iconFor?.(value?.icon ?? row?.icon);
  const points = trendSeries(figures);
  const plotted = points.filter((point) => point.value !== null);
  const hasForecast = points.some((point) => point.forecast);
  const framedHeadline = row?.context === "overview" && value?.overview?.headline;
  const lead = framedHeadline ? void 0 : [...points].reverse().find((point) => !point.forecast);
  return /* @__PURE__ */ jsxs9("section", { "data-frame-card": "trend-card", className: "space-y-2", children: [
    /* @__PURE__ */ jsx11(CardHeading, { label, href: row?.href, Icon, options }),
    points.length === 0 ? /* @__PURE__ */ jsx11(EmptyState, { children: t("schemastud-frame::messages.no_periods") }) : /* @__PURE__ */ jsxs9(Fragment2, { children: [
      lead ? /* @__PURE__ */ jsxs9("div", { "data-frame-trend-lead": lead.key, children: [
        /* @__PURE__ */ jsx11("div", { className: "text-2xl font-semibold tabular-nums", children: lead.display }),
        /* @__PURE__ */ jsx11("div", { className: "text-xs text-muted-foreground", children: lead.label })
      ] }) : null,
      plotted.length > 0 ? /* @__PURE__ */ jsx11(TrendChart, { points, titleId, title: describeTrendWithMessages(label, points, messages) }) : /* @__PURE__ */ jsx11(EmptyState, { children: t("schemastud-frame::messages.no_plottable_periods") }),
      /* @__PURE__ */ jsxs9(
        "div",
        {
          "aria-hidden": "true",
          className: "flex justify-between gap-2 text-[11px] text-muted-foreground",
          "data-frame-trend-axis": true,
          children: [
            /* @__PURE__ */ jsx11("span", { className: "truncate", children: points[0].label }),
            points.length > 1 ? /* @__PURE__ */ jsx11("span", { className: "truncate", children: points[points.length - 1].label }) : null
          ]
        }
      ),
      hasForecast ? /* @__PURE__ */ jsxs9("div", { "aria-hidden": "true", className: "flex gap-3 text-[11px] text-muted-foreground", "data-frame-trend-legend": true, children: [
        /* @__PURE__ */ jsxs9("span", { className: "inline-flex items-center gap-1", children: [
          /* @__PURE__ */ jsx11("svg", { viewBox: "0 0 16 4", className: `h-1 w-4 ${STROKE.actual}`, children: /* @__PURE__ */ jsx11("line", { x1: "0", y1: "2", x2: "16", y2: "2", stroke: "currentColor", strokeWidth: "2" }) }),
          t("schemastud-frame::messages.actual")
        ] }),
        /* @__PURE__ */ jsxs9("span", { className: "inline-flex items-center gap-1", children: [
          /* @__PURE__ */ jsx11("svg", { viewBox: "0 0 16 4", className: `h-1 w-4 ${STROKE.forecast}`, children: /* @__PURE__ */ jsx11("line", { x1: "0", y1: "2", x2: "16", y2: "2", stroke: "currentColor", strokeWidth: "2", strokeDasharray: "4 3" }) }),
          t("schemastud-frame::messages.forecast")
        ] })
      ] }) : null,
      /* @__PURE__ */ jsxs9("table", { className: "sr-only", "data-frame-trend-table": true, children: [
        /* @__PURE__ */ jsx11("caption", { children: label }),
        /* @__PURE__ */ jsx11("thead", { children: /* @__PURE__ */ jsxs9("tr", { children: [
          /* @__PURE__ */ jsx11("th", { scope: "col", children: t("schemastud-frame::messages.period") }),
          /* @__PURE__ */ jsx11("th", { scope: "col", children: t("schemastud-frame::messages.value") }),
          /* @__PURE__ */ jsx11("th", { scope: "col", children: t("schemastud-frame::messages.basis") })
        ] }) }),
        /* @__PURE__ */ jsx11("tbody", { children: points.map((point) => /* @__PURE__ */ jsxs9("tr", { "data-frame-trend-period": point.key, children: [
          /* @__PURE__ */ jsx11("th", { scope: "row", children: point.label }),
          /* @__PURE__ */ jsx11("td", { children: point.display }),
          /* @__PURE__ */ jsx11("td", { children: point.forecast ? t("schemastud-frame::messages.forecast") : t("schemastud-frame::messages.actual") })
        ] }, point.key)) })
      ] })
    ] })
  ] });
}
function TrendChart({ points, titleId, title }) {
  const { x, y } = scale(points);
  const segments = trendSegments(points);
  const boundary = forecastBoundary(points);
  const lastPlotted = [...points].reverse().find((point) => point.value !== null);
  return /* @__PURE__ */ jsxs9(
    "svg",
    {
      viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
      role: "img",
      "aria-labelledby": titleId,
      className: "h-auto w-full overflow-visible",
      "data-frame-trend-chart": true,
      children: [
        /* @__PURE__ */ jsx11("title", { id: titleId, children: title }),
        boundary ? /* @__PURE__ */ jsx11(
          "line",
          {
            x1: x(boundary),
            x2: x(boundary),
            y1: 0,
            y2: HEIGHT,
            stroke: "currentColor",
            strokeWidth: 1,
            strokeDasharray: "2 3",
            vectorEffect: "non-scaling-stroke",
            className: "text-border",
            "data-frame-trend-boundary": boundary.key
          }
        ) : null,
        segments.map(
          (segment) => segment.points.length === 1 ? null : /* @__PURE__ */ jsx11(
            "polyline",
            {
              points: segment.points.map((point) => `${x(point)},${y(point)}`).join(" "),
              fill: "none",
              stroke: "currentColor",
              strokeWidth: 2,
              strokeLinejoin: "round",
              strokeLinecap: "round",
              strokeDasharray: segment.forecast ? "5 4" : void 0,
              vectorEffect: "non-scaling-stroke",
              className: segment.forecast ? STROKE.forecast : STROKE.actual,
              "data-frame-trend-segment": segment.forecast ? "forecast" : "actual"
            },
            `${segment.points[0].key}-${segment.forecast ? "f" : "a"}`
          )
        ),
        points.map((point) => {
          if (point.value === null) return null;
          const isolated = segments.some((s) => s.points.length === 1 && s.points[0] === point);
          if (!isolated && point !== lastPlotted) return null;
          return /* @__PURE__ */ jsx11(
            "circle",
            {
              cx: x(point),
              cy: y(point),
              r: 3,
              stroke: "currentColor",
              strokeWidth: 2,
              vectorEffect: "non-scaling-stroke",
              className: `${point.forecast ? `${STROKE.forecast} fill-background` : `${STROKE.actual} fill-current`}`,
              "data-frame-trend-point": point.key
            },
            point.key
          );
        })
      ]
    }
  );
}

// src/cards/index.ts
var CARD_WIDGETS = {
  "stat-row": StatRow,
  "figure-card": FigureCard,
  "recent-list": RecentList,
  "record-line": RecordLine,
  "nav-tile": NavTile,
  "dashboard-card": DashboardCard,
  "trend-card": TrendCard
};
var installed = /* @__PURE__ */ new WeakSet();
function registerCardWidgets(registry, options = {}) {
  if (installed.has(registry)) return;
  const config = { iconFor: options.iconFor, renderLink: options.renderLink };
  registry.registerWidget(
    (s) => s[FRAME_CONTEXT_KEYWORD] === "summary" && !s["x-widget"],
    StatRow,
    config
  );
  registry.registerWidget(
    (s) => s[FRAME_CONTEXT_KEYWORD] === "overview" && !s["x-widget"],
    FigureCard,
    config
  );
  for (const [name, widget] of Object.entries(CARD_WIDGETS)) {
    registry.registerWidget(name, widget, config);
  }
  installed.add(registry);
}

// src/data.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { transportScope } from "@schemastud/facets";
function resourceQueryKey(transport, resource, ...parts) {
  return ["frame", resource, ...parts, transportScope(transport)];
}
function useResourceQuery(transport, resource, options) {
  const client = useQueryClient();
  const effective = client.defaultQueryOptions(options);
  const placeholder = effective.placeholderData;
  const scope = transportScope(transport);
  return useQuery({
    ...effective,
    // Preserve host pagination placeholders only within the same authority
    // and resource, including defaults installed on the shared QueryClient.
    placeholderData: (previous, previousQuery) => {
      if (previousQuery && (previousQuery.queryKey[0] !== "frame" || previousQuery.queryKey[1] !== resource || previousQuery.queryKey.at(-1) !== scope)) {
        return void 0;
      }
      return typeof placeholder === "function" ? placeholder(previous, previousQuery) : placeholder;
    }
  });
}
function useSelectedCollection() {
  const { useUrlState } = useFrameWiring();
  const [params] = useUrlState();
  return params.get("collection") ?? void 0;
}
function useRowList(resource, params, options) {
  const { transport } = useFrameWiring();
  return useResourceQuery(transport, resource, {
    queryKey: resourceQueryKey(transport, resource, "list", params),
    queryFn: () => transport.list(resource, params),
    ...options
  });
}
function useRowRecord(resource, id, options) {
  const { transport } = useFrameWiring();
  const collection = useSelectedCollection();
  return useResourceQuery(transport, resource, {
    queryKey: resourceQueryKey(transport, resource, "record", id, collection ?? null),
    queryFn: () => collection ? transport.get(resource, id, { collection }) : transport.get(resource, id),
    enabled: id !== null,
    ...options
  });
}
function useFormSchema(resource, form, purpose = "write") {
  const { transport } = useFrameWiring();
  const collection = useSelectedCollection();
  return useQuery({
    queryKey: resourceQueryKey(transport, resource, "form-schema", form, purpose, collection ?? null),
    placeholderData: void 0,
    queryFn: () => collection ? transport.getFormSchema(resource, form, purpose, { collection }) : transport.getFormSchema(resource, form, purpose),
    staleTime: 5 * 60 * 1e3
  });
}
function useRowSave(resource) {
  const { transport } = useFrameWiring();
  const collection = useSelectedCollection();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: resourceQueryKey(transport, resource, "save", collection ?? null),
    mutationFn: ({ id, data }) => id === null ? collection ? transport.create(resource, data, { collection }) : transport.create(resource, data) : collection ? transport.save(resource, id, data, { collection }) : transport.save(resource, id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["frame", resource],
        predicate: (query) => query.queryKey.at(-1) === transportScope(transport)
      });
    }
  });
}
function useRowRemove(resource) {
  const { transport } = useFrameWiring();
  const collection = useSelectedCollection();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: resourceQueryKey(transport, resource, "remove", collection ?? null),
    mutationFn: (id) => collection ? transport.remove(resource, id, { collection }) : transport.remove(resource, id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["frame", resource],
        predicate: (query) => query.queryKey.at(-1) === transportScope(transport)
      });
    }
  });
}
function useResourceList(resource, params, options) {
  return useRowList(resource, params, options);
}
function useResourceRecord(resource, id, options) {
  return useRowRecord(resource, id, options);
}
function useSaveResource(resource) {
  return useRowSave(resource);
}
function useRemoveResource(resource) {
  return useRowRemove(resource);
}

// src/slots/defaults.tsx
import { Fragment as Fragment3, jsx as jsx12, jsxs as jsxs10 } from "react/jsx-runtime";
function DefaultToolbar({
  resource,
  onNew,
  canCreate,
  framesCreate,
  singularLabel
}) {
  const { t } = useFrameMessages();
  const { primitives } = useFrameInjection();
  const { Button: Button2 } = primitives;
  if (!canCreate || !framesCreate) return null;
  return /* @__PURE__ */ jsx12("div", { "data-frame-slot": "Toolbar", style: { display: "flex", justifyContent: "flex-end" }, children: /* @__PURE__ */ jsx12(Button2, { type: "button", onClick: onNew, "data-frame-action": "new", children: t("schemastud-frame::messages.new_resource", { resource: createNoun(resource, singularLabel) }) }) });
}
function createNoun(resource, singularLabel) {
  return singularLabel ? singularLabel.toLocaleLowerCase() : resource;
}
function DefaultRowActions({
  record,
  resource,
  actions,
  singularLabel
}) {
  const { t } = useFrameMessages();
  const { primitives, can } = useFrameInjection();
  const { Button: Button2 } = primitives;
  const remove = useRowRemove(resource);
  if (!actions.includes("delete") || !can("delete", resource)) return null;
  const noun = createNoun(resource, singularLabel);
  const id = String(record.id ?? "");
  return /* @__PURE__ */ jsx12(
    "div",
    {
      "data-frame-slot": "RowActions",
      style: { display: "flex", gap: "0.25rem", justifyContent: "flex-end" },
      children: /* @__PURE__ */ jsx12(
        Button2,
        {
          type: "button",
          "data-frame-action": "delete",
          "aria-label": t("schemastud-frame::messages.delete_noun", { noun }),
          title: t("schemastud-frame::messages.delete_noun", { noun }),
          disabled: remove.isPending || id === "",
          style: {
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "1.75rem",
            height: "1.75rem",
            padding: 0,
            background: "transparent",
            border: "none",
            boxShadow: "none",
            cursor: "pointer",
            color: "var(--destructive, #dc2626)",
            opacity: remove.isPending ? 0.5 : 1
          },
          onClick: (event) => {
            event.stopPropagation();
            if (window.confirm(t("schemastud-frame::messages.delete_noun_value", { noun, value: recordName(record) }))) {
              remove.mutate(id);
            }
          },
          children: /* @__PURE__ */ jsx12(Trash2, { "aria-hidden": true, style: { width: "1rem", height: "1rem" } })
        }
      )
    }
  );
}
function recordName(record) {
  for (const field of ["name", "title", "label"]) {
    const value = record[field];
    if (typeof value === "string" && value !== "") return value;
  }
  return String(record.id ?? "");
}
function DefaultCell({ column, record }) {
  if (column.cell) return /* @__PURE__ */ jsx12(Fragment3, { children: column.cell(record) });
  const value = getPath(record, column.field);
  if (value === null || value === void 0) return /* @__PURE__ */ jsx12(Fragment3, {});
  const raw = String(value);
  const label = column.enumLabels && Object.hasOwn(column.enumLabels, raw) ? column.enumLabels[raw] : void 0;
  if (label !== void 0) return /* @__PURE__ */ jsx12(Fragment3, { children: label });
  if (typeof value === "object" && !Array.isArray(value) && Object.hasOwn(value, "name")) {
    const { name } = value;
    if (typeof name === "string" || typeof name === "number" || typeof name === "boolean") {
      return /* @__PURE__ */ jsx12(Fragment3, { children: String(name) });
    }
  }
  return /* @__PURE__ */ jsx12(Fragment3, { children: raw });
}
function DefaultEmpty() {
  const { t } = useFrameMessages();
  return /* @__PURE__ */ jsx12("div", { "data-frame-slot": "Empty", style: { padding: "2rem", textAlign: "center", opacity: 0.6 }, children: t("schemastud-frame::messages.no_records") });
}
function DefaultErrorState({ error, retry }) {
  const { t } = useFrameMessages();
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : null;
  return /* @__PURE__ */ jsxs10(
    "div",
    {
      "data-frame-slot": "ErrorState",
      role: "alert",
      style: { padding: "2rem", textAlign: "center" },
      children: [
        /* @__PURE__ */ jsx12("div", { children: t("schemastud-frame::messages.could_not_load_this_list") }),
        message ? /* @__PURE__ */ jsx12("div", { style: { marginTop: "0.5rem", opacity: 0.7, fontSize: "0.875em" }, children: message }) : null,
        /* @__PURE__ */ jsx12("button", { type: "button", onClick: retry, style: { marginTop: "0.75rem" }, children: t("schemastud-frame::messages.retry") })
      ]
    }
  );
}
function DefaultNotFound({ message }) {
  const { t } = useFrameMessages();
  return /* @__PURE__ */ jsx12(
    "div",
    {
      "data-frame-slot": "NotFound",
      role: "alert",
      style: { padding: "2rem", textAlign: "center", opacity: 0.7 },
      children: message ?? t("schemastud-frame::messages.this_record_was_not_found")
    }
  );
}
function DefaultLoading() {
  const { primitives } = useFrameInjection();
  const { Skeleton } = primitives;
  return (
    // Sized and busy: an unsized Skeleton has no height, so a loading list looked EMPTY, and nothing
    // told a waiting reader (or a settle-before-capture helper) that it was still loading.
    /* @__PURE__ */ jsx12("div", { "data-frame-slot": "Loading", "aria-busy": "true", children: /* @__PURE__ */ jsx12(Skeleton, { className: "h-24 w-full" }) })
  );
}
function DefaultPagination(props) {
  const { t } = useFrameMessages();
  const {
    primitives: { Button: Button2 }
  } = useFrameInjection();
  const lastPage = props.mode === "offset" ? Math.max(1, Math.ceil(props.total / props.perPage)) : 1;
  return /* @__PURE__ */ jsxs10(
    "div",
    {
      "data-frame-slot": "Pagination",
      style: { display: "flex", gap: "0.5rem", alignItems: "center" },
      children: [
        props.mode === "cursor" && /* @__PURE__ */ jsx12(
          Button2,
          {
            type: "button",
            disabled: props.disabled || props.isFirst,
            onClick: props.onFirst,
            children: t("schemastud-frame::messages.first")
          }
        ),
        /* @__PURE__ */ jsx12(
          Button2,
          {
            type: "button",
            disabled: props.disabled || (props.mode === "offset" ? props.page <= 1 : !props.hasPrevious),
            onClick: () => props.mode === "offset" ? props.onPageChange(props.page - 1) : props.onPrevious(),
            children: t("schemastud-frame::messages.pagination.prev_compact")
          }
        ),
        props.mode === "offset" && /* @__PURE__ */ jsxs10("span", { "data-frame-page": true, children: [
          props.page,
          " / ",
          lastPage
        ] }),
        /* @__PURE__ */ jsx12(
          Button2,
          {
            type: "button",
            disabled: props.disabled || (props.mode === "offset" ? props.page >= lastPage : !props.hasNext),
            onClick: () => props.mode === "offset" ? props.onPageChange(props.page + 1) : props.onNext(),
            children: t("schemastud-frame::messages.pagination.next_compact")
          }
        )
      ]
    }
  );
}
function DefaultTable(props) {
  const { columns, rows, onOpen, Cell, RowActions } = props;
  const cellStyle = {
    paddingBlock: "var(--density-row-py, 0.5rem)",
    paddingInline: "0.5rem"
  };
  return /* @__PURE__ */ jsxs10("table", { "data-frame-slot": "Table", style: { width: "100%", borderCollapse: "collapse" }, children: [
    /* @__PURE__ */ jsx12("thead", { children: /* @__PURE__ */ jsxs10("tr", { children: [
      columns.map((c) => /* @__PURE__ */ jsx12("th", { style: { textAlign: "left", ...cellStyle }, children: c.header ?? c.field }, c.field)),
      RowActions ? /* @__PURE__ */ jsx12("th", {}) : null
    ] }) }),
    /* @__PURE__ */ jsx12("tbody", { children: rows.map((row, i) => /* @__PURE__ */ jsxs10(
      "tr",
      {
        "data-frame-row": true,
        onClick: () => onOpen?.(row),
        style: { cursor: onOpen ? "pointer" : void 0 },
        children: [
          columns.map((c) => /* @__PURE__ */ jsx12("td", { style: cellStyle, children: /* @__PURE__ */ jsx12(Cell, { column: c, record: row }) }, c.field)),
          RowActions ? /* @__PURE__ */ jsx12("td", { onClick: (e) => e.stopPropagation(), children: /* @__PURE__ */ jsx12(RowActions, { record: row }) }) : null
        ]
      },
      row.id ?? i
    )) })
  ] });
}
function DefaultCards({ rows, onOpen, Card: Card4 }) {
  const { manifestFor, registry, contexts } = useFrameInjection();
  const visible = rows.filter((row) => dashboardRowRenders(row, manifestFor, registry, contexts));
  return /* @__PURE__ */ jsx12(
    "div",
    {
      "data-frame-slot": "Cards",
      style: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(18rem, 1fr))",
        gap: "var(--density-gap, 1rem)"
      },
      children: visible.map((row, i) => /* @__PURE__ */ jsx12(
        "div",
        {
          "data-frame-card-cell": true,
          onClick: onOpen ? () => onOpen(row) : void 0,
          style: {
            minWidth: 0,
            cursor: onOpen ? "pointer" : void 0,
            // A dashboard's welcome panel is its only row and reads as a page, not a card:
            // it spans every track instead of sitting in one 18rem cell.
            gridColumn: row.context === "welcome" ? "1 / -1" : void 0
          },
          children: /* @__PURE__ */ jsx12(Card4, { record: row })
        },
        row.id ?? i
      ))
    }
  );
}
function DefaultFormBody(props) {
  const { schema, readOnly } = props;
  const { formResolver } = useFrameInjection();
  const CanonicalForm = formResolver?.resolveFormForSchema(schema).form ?? null;
  if (CanonicalForm) {
    return /* @__PURE__ */ jsx12("div", { "data-frame-slot": "FormBody", "data-frame-readonly": readOnly ? "" : void 0, children: /* @__PURE__ */ jsx12(CanonicalForm, { ...props }) });
  }
  return /* @__PURE__ */ jsx12(SchemaFormBody, { ...props });
}
function SchemaFormBody({
  schema,
  formData,
  intentBus,
  readOnly,
  form,
  onChange,
  onSubmit,
  registerSubmit
}) {
  const { schemaFetcher, registry } = useFrameInjection();
  const idPrefix = useId6();
  const root = useRef(null);
  useEffect(() => {
    registerSubmit(() => root.current?.querySelector("form")?.requestSubmit());
    return () => registerSubmit(null);
  }, [registerSubmit]);
  return /* @__PURE__ */ jsx12("div", { ref: root, "data-frame-slot": "FormBody", "data-frame-readonly": readOnly ? "" : void 0, children: /* @__PURE__ */ jsx12(
    SchemaForm,
    {
      idPrefix,
      schema,
      formData,
      registry,
      schemaFetcher,
      plainData: form === "bare",
      readonly: readOnly,
      disabled: readOnly,
      formContext: { intentBus, readOnly },
      uiSchema: { "ui:submitButtonOptions": { norender: true } },
      onChange: (e) => onChange(e.formData ?? {}),
      onSubmit: (e) => onSubmit(e.formData ?? {})
    }
  ) });
}
function DefaultToggle({
  value,
  onChange
}) {
  const { t } = useFrameMessages();
  return /* @__PURE__ */ jsx12("div", { "data-frame-slot": "Toggle", role: "radiogroup", "aria-label": t("schemastud-frame::messages.form_mode"), children: ["enriched", "bare"].map((mode) => /* @__PURE__ */ jsxs10("label", { style: { marginRight: "0.5rem" }, children: [
    /* @__PURE__ */ jsx12(
      "input",
      {
        type: "radio",
        name: "frame-form-mode",
        checked: value === mode,
        onChange: () => onChange(mode)
      }
    ),
    t(mode === "enriched" ? "schemastud-frame::messages.enriched" : "schemastud-frame::messages.bare")
  ] }, mode)) });
}
var FACES = { display: "inline-grid" };
var FACE_ON = { gridArea: "1 / 1" };
var FACE_OFF = { gridArea: "1 / 1", opacity: 0, pointerEvents: "none" };
function DefaultSaveBar({
  saving,
  canSubmit,
  readOnly,
  onSave,
  onCancel
}) {
  const { t } = useFrameMessages();
  const { primitives } = useFrameInjection();
  const { Button: Button2 } = primitives;
  return /* @__PURE__ */ jsxs10(
    "div",
    {
      "data-frame-slot": "SaveBar",
      "data-frame-sticky": "save",
      style: {
        // C17 create-chrome: the Save control sticks to the bottom of the scroll area so it
        // stays reachable on a long form; EditShell pairs this with a bottom spacer so the
        // sticky bar cannot cover the last field (UX13/UX14).
        position: "sticky",
        bottom: 0,
        display: "flex",
        gap: "0.5rem",
        background: "var(--background, #fff)",
        borderTop: "1px solid var(--border, rgba(0,0,0,0.1))",
        paddingTop: "0.75rem",
        marginTop: "0.5rem"
      },
      children: [
        onCancel ? /* @__PURE__ */ jsx12(Button2, { type: "button", onClick: onCancel, "data-frame-action": "cancel", children: t("schemastud-frame::messages.cancel") }) : null,
        !readOnly ? /* @__PURE__ */ jsx12(
          Button2,
          {
            type: "button",
            disabled: saving || !canSubmit,
            onClick: onSave,
            "data-frame-action": "save",
            children: /* @__PURE__ */ jsxs10("span", { className: "motion-faces", style: FACES, children: [
              /* @__PURE__ */ jsx12(
                "span",
                {
                  className: "motion-face",
                  style: saving ? FACE_OFF : FACE_ON,
                  "data-face": "idle",
                  "data-on": !saving,
                  "aria-hidden": saving || void 0,
                  children: t("schemastud-frame::messages.save")
                }
              ),
              /* @__PURE__ */ jsx12(
                "span",
                {
                  className: "motion-face",
                  style: saving ? FACE_ON : FACE_OFF,
                  "data-face": "saving",
                  "data-on": saving,
                  "aria-hidden": !saving || void 0,
                  children: t("schemastud-frame::messages.saving")
                }
              )
            ] })
          }
        ) : null
      ]
    }
  );
}
function DefaultContainer({ children }) {
  const { primitives } = useFrameInjection();
  const { SidePanel } = primitives;
  return /* @__PURE__ */ jsx12(SidePanel, { "data-frame-slot": "Container", children });
}

// src/rowActions.ts
var KNOWN_ROW_ACTIONS = ["delete"];
function resolveRowActions(manifest) {
  const root = manifest?.byNode?.[""]?.["list-column"];
  if (!root?.participates || root.widget !== "row-actions") return [];
  const declared = root.options?.actions;
  if (!Array.isArray(declared)) return [];
  return KNOWN_ROW_ACTIONS.filter((known) => declared.includes(known));
}

// src/ResourceActions.tsx
import { createFormIntentBus } from "@schemastud/seam";
import { useMutation as useMutation2, useQuery as useQuery2, useQueryClient as useQueryClient2 } from "@tanstack/react-query";
import { transportScope as transportScope2 } from "@schemastud/facets";
import { useCallback, useId as useId7, useMemo, useRef as useRef2, useState as useState2 } from "react";
import { flushSync } from "react-dom";
import { Fragment as Fragment4, jsx as jsx13, jsxs as jsxs11 } from "react/jsx-runtime";
function ResourceActionBar({
  resource,
  manifest,
  ...handlers
}) {
  const { transport } = useFrameWiring();
  const actions = resolveActions(manifest, resource, "resource", transport);
  if (actions.length === 0) return null;
  return /* @__PURE__ */ jsx13(
    "div",
    {
      "data-frame-slot": "ResourceActions",
      style: { display: "flex", gap: "0.5rem", justifyContent: "flex-end", flexShrink: 0 },
      children: actions.map((action) => /* @__PURE__ */ jsx13(ActionButton, { resource, action, ...handlers }, action.key))
    }
  );
}
function RecordActionButtons({
  resource,
  manifest,
  record,
  compact = false,
  ...handlers
}) {
  const { transport } = useFrameWiring();
  const actions = resolveActions(manifest, resource, "record", transport);
  if (actions.length === 0 || record.id == null || record.id === "") return null;
  return /* @__PURE__ */ jsx13(
    "div",
    {
      "data-frame-slot": "RecordActions",
      style: { display: "flex", gap: compact ? "0.25rem" : "0.5rem", justifyContent: "flex-end" },
      children: actions.map((action) => /* @__PURE__ */ jsx13(
        ActionButton,
        {
          resource,
          action,
          record,
          compact,
          ...handlers
        },
        action.key
      ))
    }
  );
}
function ActionButton({
  resource,
  action,
  record,
  compact = false,
  onNavigate,
  onNotice
}) {
  const { primitives, transport, notify, actionLock } = useFrameWiring();
  const { Button: Button2 } = primitives;
  const { t } = useFrameMessages();
  const queryClient = useQueryClient2();
  const [open, setOpen] = useState2(false);
  let lock = null;
  if (actionLock && action.requires !== void 0 && action.requires.length > 0) {
    try {
      lock = actionLock(resource, action, record);
    } catch {
      lock = null;
    }
  }
  const lockLabelId = useId7();
  const [unlockPending, setUnlockPending] = useState2(false);
  const unlockInFlight = useRef2(false);
  const trigger = useRef2(null);
  const close = useCallback(() => {
    setOpen(false);
    queueMicrotask(() => trigger.current?.focus());
  }, []);
  const notice = useCallback(
    (n) => notify ? notify(n) : onNotice?.(n),
    [notify, onNotice]
  );
  const invoke = useMutation2({
    mutationKey: resourceQueryKey(transport, resource, "action", action.key),
    mutationFn: (data) => {
      if (!transport.invoke) throw new Error(t("schemastud-frame::messages.host_cannot_send_actions"));
      return transport.invoke(action, {
        id: record?.id == null ? null : String(record.id),
        data
      });
    },
    onSuccess: (result) => {
      close();
      notice({ tone: "success", message: result.message || t("schemastud-frame::messages.action_done", { label: action.label }) });
      const target = action.result === "navigate" ? navigateTarget(result, record) : null;
      if (target !== null && onNavigate) {
        onNavigate({ id: target });
        return;
      }
      void queryClient.invalidateQueries({
        queryKey: ["frame", resource],
        predicate: (query) => query.queryKey.at(-1) === transportScope2(transport)
      });
    },
    onError: (error) => {
      if (!(error instanceof FrameActionError && error.status === 422 && action.input !== null)) {
        notice({ tone: "error", message: error.message || t("schemastud-frame::messages.action_failed", { label: action.label }) });
      }
    }
  });
  return /* @__PURE__ */ jsxs11(Fragment4, { children: [
    /* @__PURE__ */ jsx13(
      Button2,
      {
        type: "button",
        "data-frame-action": action.key,
        "data-frame-action-scope": action.scope,
        disabled: invoke.isPending,
        ...lock !== null ? {
          "aria-describedby": lockLabelId,
          "data-frame-action-locked": "",
          ...unlockPending ? { "aria-disabled": "true" } : {}
        } : {},
        variant: compact ? "outline" : action.destructive ? "destructive" : void 0,
        size: compact ? "sm" : void 0,
        style: compact && action.destructive ? { color: "var(--destructive, #dc2626)" } : void 0,
        onClick: (event) => {
          event?.stopPropagation?.();
          trigger.current = event.currentTarget ?? null;
          if (lock === null) {
            invoke.reset();
            setOpen(true);
            return;
          }
          if (unlockInFlight.current) return;
          unlockInFlight.current = true;
          setUnlockPending(true);
          let unlocked;
          try {
            unlocked = Promise.resolve(lock.unlock());
          } catch (error) {
            unlocked = Promise.reject(error);
          }
          unlocked.then((unlocked2) => {
            if (unlocked2 === true) {
              invoke.reset();
              setOpen(true);
            }
          }).catch(
            (error) => notice({
              tone: "error",
              message: error instanceof Error && error.message !== "" ? error.message : t("schemastud-frame::messages.action_unlock_failed", { label: action.label })
            })
          ).finally(() => {
            unlockInFlight.current = false;
            setUnlockPending(false);
          });
        },
        children: lock !== null ? /* @__PURE__ */ jsxs11(Fragment4, { children: [
          /* @__PURE__ */ jsx13(LockGlyph, {}),
          action.label
        ] }) : action.label
      }
    ),
    lock !== null ? /* @__PURE__ */ jsx13("span", { id: lockLabelId, style: VISUALLY_HIDDEN, children: lock.label }) : null,
    open ? /* @__PURE__ */ jsx13(
      ActionDialog,
      {
        resource,
        action,
        pending: invoke.isPending,
        error: invoke.error,
        onCancel: close,
        onSubmit: (data) => invoke.mutate(data)
      }
    ) : null
  ] });
}
var VISUALLY_HIDDEN = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0
};
function LockGlyph() {
  return /* @__PURE__ */ jsx13(
    "svg",
    {
      "aria-hidden": "true",
      focusable: "false",
      width: "12",
      height: "12",
      viewBox: "0 0 16 16",
      style: { marginInlineEnd: "0.375rem", verticalAlign: "-1px" },
      children: /* @__PURE__ */ jsx13(
        "path",
        {
          fill: "currentColor",
          d: "M4 7V5a4 4 0 1 1 8 0v2h.5A1.5 1.5 0 0 1 14 8.5v5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 13.5v-5A1.5 1.5 0 0 1 3.5 7H4Zm2 0h4V5a2 2 0 1 0-4 0v2Z"
        }
      )
    }
  );
}
function ActionDialog({
  resource,
  action,
  pending,
  error,
  onCancel,
  onSubmit
}) {
  const { t } = useFrameMessages();
  const { primitives, editSlots } = useFrameWiring();
  const { Button: Button2 } = primitives;
  const Dialog = primitives.Dialog;
  const FormBody = editSlots?.FormBody ?? DefaultFormBody;
  const [formData, setFormData] = useState2({});
  const submitHandler = useRef2(null);
  const [canSubmit, setCanSubmit] = useState2(false);
  const registerSubmit = useCallback((handler) => {
    submitHandler.current = handler;
    setCanSubmit(handler !== null);
  }, []);
  const intentBus = useMemo(() => createFormIntentBus(), []);
  const schemaQuery = useActionSchema(resource, action);
  const fieldErrors = error instanceof FrameActionError && error.status === 422 ? error.errors : {};
  const fieldErrorLines = Object.entries(fieldErrors).flatMap(([, messages]) => messages);
  const formSchema = useMemo(() => {
    if (!schemaQuery.data) return void 0;
    const { title: _title, ...rest } = schemaQuery.data;
    return rest;
  }, [schemaQuery.data]);
  const hasForm = action.input !== null;
  const ready = !hasForm || schemaQuery.data !== void 0;
  const body = /* @__PURE__ */ jsxs11(
    "div",
    {
      "data-frame-action-dialog": action.key,
      role: Dialog ? void 0 : "dialog",
      "aria-label": action.label,
      style: { display: "flex", flexDirection: "column", gap: "0.75rem" },
      children: [
        Dialog ? null : /* @__PURE__ */ jsx13("strong", { children: action.label }),
        hasForm ? schemaQuery.isError ? /* @__PURE__ */ jsx13("div", { role: "alert", children: t("schemastud-frame::messages.could_not_load_this_form") }) : schemaQuery.data === void 0 ? /* @__PURE__ */ jsx13("div", { "data-frame-shell": "action-loading", children: t("schemastud-frame::messages.loading") }) : /* @__PURE__ */ jsx13(
          FormBody,
          {
            schema: formSchema ?? schemaQuery.data,
            formData,
            intentBus,
            readOnly: pending,
            form: "enriched",
            onChange: setFormData,
            onSubmit: (data) => onSubmit(data),
            registerSubmit
          }
        ) : /* @__PURE__ */ jsx13("p", { style: { margin: 0 }, children: action.destructive ? t("schemastud-frame::messages.label_this_cannot_be_undone", { label: action.label }) : t("schemastud-frame::messages.actions.confirm", { label: action.label }) }),
        error ? /* @__PURE__ */ jsx13("div", { role: "alert", "data-frame-action-error": "", children: fieldErrorLines.length > 0 ? fieldErrorLines.join(" ") : error.message }) : null,
        /* @__PURE__ */ jsxs11("div", { style: { display: "flex", gap: "0.5rem", justifyContent: "flex-end" }, children: [
          /* @__PURE__ */ jsx13(Button2, { type: "button", variant: "outline", onClick: onCancel, "data-frame-action": "cancel", children: t("schemastud-frame::messages.cancel") }),
          /* @__PURE__ */ jsx13(
            Button2,
            {
              type: "button",
              "data-frame-action": "confirm",
              variant: action.destructive ? "destructive" : void 0,
              disabled: pending || !ready || hasForm && !canSubmit,
              onClick: () => {
                if (!hasForm) {
                  onSubmit(void 0);
                  return;
                }
                flushSync(() => intentBus.flushCommits());
                submitHandler.current?.();
              },
              children: pending ? t("schemastud-frame::messages.working") : action.label
            }
          )
        ] })
      ]
    }
  );
  if (Dialog) {
    return /* @__PURE__ */ jsx13(
      Dialog,
      {
        open: true,
        title: action.label,
        onOpenChange: (next) => {
          if (!next) onCancel();
        },
        children: body
      }
    );
  }
  return body;
}
function useActionSchema(resource, action) {
  const { transport } = useFrameWiring();
  return useQuery2({
    queryKey: resourceQueryKey(transport, resource, "action-schema", action.key),
    enabled: action.input !== null && typeof transport.getActionSchema === "function",
    placeholderData: void 0,
    queryFn: () => transport.getActionSchema(resource, action.key),
    staleTime: 5 * 60 * 1e3
  });
}
function useInlineNotice() {
  const { t } = useFrameMessages();
  const { notify } = useFrameWiring();
  const [notice, setNotice] = useState2(null);
  return {
    onNotice: notify ? void 0 : setNotice,
    element: !notify && notice ? /* @__PURE__ */ jsxs11(
      "div",
      {
        role: notice.tone === "error" ? "alert" : "status",
        "data-frame-notice": notice.tone,
        style: {
          display: "flex",
          justifyContent: "space-between",
          gap: "0.5rem",
          padding: "0.5rem 0.75rem",
          marginBottom: "0.75rem",
          borderRadius: "0.375rem",
          border: "1px solid currentColor",
          color: notice.tone === "error" ? "var(--destructive, #dc2626)" : "inherit"
        },
        children: [
          /* @__PURE__ */ jsx13("span", { children: notice.message }),
          /* @__PURE__ */ jsx13(
            "button",
            {
              type: "button",
              "aria-label": t("schemastud-frame::messages.dismiss"),
              onClick: () => setNotice(null),
              style: { background: "none", border: "none", cursor: "pointer", color: "inherit" },
              children: "\xD7"
            }
          )
        ]
      }
    ) : null
  };
}

// src/useListPagination.ts
import { useMemo as useMemo2 } from "react";
function useListPagination(resource, data, pending) {
  const { transport, useUrlState } = useFrameInjection();
  const [params, setParams] = useUrlState();
  const query = new URLSearchParams(params);
  query.delete("page");
  query.delete("cursor");
  query.sort();
  const fingerprint = query.toString();
  const predecessors = useMemo2(
    () => /* @__PURE__ */ new Map(),
    [transport, resource, fingerprint]
  );
  const cursor = params.get("cursor");
  const navigate = (next) => setParams(
    (previous) => {
      previous.delete("page");
      if (next === null) previous.delete("cursor");
      else previous.set("cursor", next);
      return previous;
    },
    { replace: false }
  );
  const onPerPageChange = (size) => setParams((previous) => {
    previous.delete("page");
    previous.delete("cursor");
    previous.set("per_page", String(size));
    return previous;
  });
  if (!data) return { props: void 0, visible: false };
  const common = { perPage: data.perPage, disabled: pending, onPerPageChange };
  if ("nextCursor" in data) {
    const next = data.nextCursor;
    return {
      visible: cursor !== null || next !== null,
      props: {
        ...common,
        mode: "cursor",
        isFirst: cursor === null,
        hasNext: next !== null && next !== cursor,
        hasPrevious: cursor !== null && predecessors.has(cursor),
        onNext: () => {
          if (pending || next === null || next === cursor) return;
          predecessors.set(next, cursor);
          navigate(next);
        },
        onPrevious: () => {
          if (pending || cursor === null || !predecessors.has(cursor)) return;
          navigate(predecessors.get(cursor) ?? null);
        },
        onFirst: () => {
          if (!pending) navigate(null);
        }
      }
    };
  }
  return {
    visible: data.page > 1 || data.total > data.perPage,
    props: {
      ...common,
      mode: "offset",
      page: data.page,
      total: data.total,
      onPageChange: (page) => {
        if (pending) return;
        setParams(
          (previous) => {
            previous.delete("cursor");
            previous.set("page", String(page));
            return previous;
          },
          { replace: false }
        );
      }
    }
  };
}

// src/useListShell.tsx
import { jsx as jsx14, jsxs as jsxs12 } from "react/jsx-runtime";
var NO_COLUMNS = [];
function useListShell(options) {
  return useListShellOf(options);
}
function useListShellOf(options) {
  const {
    resource,
    columns = NO_COLUMNS,
    manifest: manifestOption,
    onOpen,
    onCellCommit,
    slots
  } = options;
  const { can, registry, listSlots, transport, useUrlState, manifestFor, notify } = useFrameInjection();
  const manifest = manifestOption ?? manifestFor?.(resource);
  const [searchParams, setSearchParams] = useUrlState();
  const collections = manifest?.collections ?? [];
  const requestedCollection = searchParams.get("collection");
  const selectedCollection = collections.find((choice) => choice.stem === requestedCollection)?.stem ?? collections[0]?.stem;
  const filters = useListFilters(
    resource,
    selectedCollection
  );
  const requestParams = selectedCollection ? { ...filters.requestParams, collection: selectedCollection } : filters.requestParams;
  useEffect2(() => {
    if (!selectedCollection || requestedCollection === selectedCollection) return;
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("collection", selectedCollection);
      next.delete("page");
      next.delete("cursor");
      return next;
    });
  }, [requestedCollection, selectedCollection, setSearchParams]);
  const selectCollection = (stem) => setSearchParams((previous) => {
    const next = new URLSearchParams(previous);
    next.set("collection", stem);
    for (const key of [...next.keys()]) {
      if (key === "page" || key === "cursor" || key === "sort" || key === "filterVariant" || key.startsWith("filter[")) {
        next.delete(key);
      }
    }
    return next;
  });
  const query = useRowList(resource, requestParams);
  const rootSchema = useMemo3(
    () => filters.schema ?? { type: "object" },
    [filters.schema]
  );
  const resolvedColumns = withEditableCells(
    resolveColumns(resource, filters.schema, columns, manifest, registry),
    manifest,
    rootSchema,
    registry,
    onCellCommit
  );
  const canCreate = can("create", resource);
  const framesCreate = (manifest?.createAffordance ?? "frame") === "frame";
  const resolvedSlots = {
    Toolbar: slots?.Toolbar ?? listSlots?.Toolbar ?? DefaultToolbar,
    // Absent here means facets' own bar, which the renderer draws INLINE (see ListShell).
    Filters: slots?.Filters ?? listSlots?.Filters,
    // The Table slot contract is `ComponentType<any>` (ListSlots.Table), so the shell can thread
    // sort state to slots that render sortable headers (the plain default simply ignores it).
    Table: slots?.Table ?? listSlots?.Table ?? DefaultTable,
    Cards: slots?.Cards ?? listSlots?.Cards ?? DefaultCards,
    Cell: slots?.Cell ?? listSlots?.Cell ?? DefaultCell,
    Empty: slots?.Empty ?? listSlots?.Empty ?? DefaultEmpty,
    ErrorState: slots?.ErrorState ?? listSlots?.ErrorState ?? DefaultErrorState,
    Loading: slots?.Loading ?? listSlots?.Loading ?? DefaultLoading,
    Pagination: slots?.Pagination ?? listSlots?.Pagination ?? DefaultPagination
  };
  const cardsPath = manifest ? listItemRendersCards(manifest, rootSchema, registry) : false;
  const BoundCard = useMemo3(
    () => manifest ? ({ record }) => /* @__PURE__ */ jsx14(
      SchemaView,
      {
        schema: rootSchema,
        record,
        manifest,
        context: "list-item",
        registry
      }
    ) : () => null,
    [manifest, rootSchema, registry]
  );
  const declaredRowActions = resolveRowActions(manifest);
  const RowActions = slots?.RowActions ?? listSlots?.RowActions ?? (declaredRowActions.length > 0 ? DefaultRowActions : void 0);
  resolvedSlots.RowActions = RowActions;
  const recordActions = resolveActions(manifest, resource, "record", transport);
  const inline = useInlineNotice();
  const onNotice = useCallback2(
    (n) => notify ? notify(n) : inline.onNotice?.(n),
    [notify, inline.onNotice]
  );
  const notice = { element: inline.element, onNotice };
  const manifestRef = useRef3(manifest);
  manifestRef.current = manifest;
  const navigate = onOpen ? (record) => onOpen(record) : void 0;
  const BoundRowActions = useMemo3(
    () => RowActions && recordActions.length === 0 ? ({ record }) => (
      // Byte-identical to the pre-action row for a resource that declares none.
      /* @__PURE__ */ jsx14(
        RowActions,
        {
          record,
          resource,
          actions: declaredRowActions,
          singularLabel: manifest?.singularLabel || void 0
        }
      )
    ) : recordActions.length > 0 ? ({ record }) => /* @__PURE__ */ jsxs12("div", { style: { display: "flex", gap: "0.25rem", justifyContent: "flex-end" }, children: [
      recordActions.length > 0 ? /* @__PURE__ */ jsx14(
        RecordActionButtons,
        {
          resource,
          manifest: manifestRef.current,
          record,
          compact: true,
          onNavigate: navigate,
          onNotice: notice.onNotice
        }
      ) : null,
      RowActions ? /* @__PURE__ */ jsx14(
        RowActions,
        {
          record,
          resource,
          actions: declaredRowActions,
          singularLabel: manifest?.singularLabel || void 0
        }
      ) : null
    ] }) : void 0,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      RowActions,
      resource,
      declaredRowActions.join(","),
      manifest?.singularLabel,
      recordActions.map((a) => a.key).join(","),
      onNotice,
      onOpen
    ]
  );
  const resourceActionKeys = resolveActions(manifest, resource, "resource", transport).map((a) => a.key).join(",");
  const BoundResourceActions = useMemo3(
    () => resourceActionKeys === "" ? void 0 : () => /* @__PURE__ */ jsx14(ResourceActionBar, { resource, manifest: manifestRef.current, onNavigate: navigate, onNotice }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resourceActionKeys, resource, onOpen, onNotice]
  );
  const rows = query.data?.data ?? [];
  const pagination = useListPagination(resource, query.data, query.isFetching || query.isPlaceholderData);
  const status = query.isLoading ? "loading" : query.isError ? "error" : rows.length === 0 ? "empty" : "ready";
  return {
    resource,
    manifest,
    filters,
    collection: { choices: collections, selected: selectedCollection, select: selectCollection },
    status,
    rows,
    error: query.error,
    retry: () => void query.refetch(),
    total: query.data && !("nextCursor" in query.data) && typeof query.data.total === "number" ? query.data.total : null,
    pending: query.isFetching || query.isPlaceholderData,
    placeholder: query.isPlaceholderData,
    requestParams,
    pagination: { visible: pagination.visible, props: pagination.props ?? null },
    columns: resolvedColumns,
    view: cardsPath && manifest ? "cards" : "table",
    rootSchema,
    Card: BoundCard,
    RowActions: BoundRowActions,
    ResourceActions: BoundResourceActions,
    create: {
      canCreate,
      framesCreate,
      singularLabel: manifest?.singularLabel || void 0,
      onNew: onOpen ? () => onOpen({ id: null }) : void 0
    },
    notice,
    navigate,
    slots: resolvedSlots
  };
}
function withEditableCells(resolved, manifest, rootSchema, registry, onCellCommit) {
  if (!manifest) return resolved;
  const properties = rootSchema.properties ?? {};
  return resolved.map((col) => {
    if (col.cell && col.cellSource !== "declared") return col;
    const byCtx = manifest.byNode[col.field];
    const rowCell = byCtx?.["row-cell"];
    if (!rowCell?.participates) return col;
    const node = properties[col.field] ?? { type: "string" };
    return {
      ...col,
      cell: (record) => /* @__PURE__ */ jsx14(
        EditableCell,
        {
          node,
          rootSchema,
          rowCell,
          byCtx,
          value: getPath(record, col.field),
          registry,
          onCommit: (value) => onCellCommit?.(record, col.field, value)
        }
      )
    };
  });
}

// src/ListShell.tsx
import { Fragment as Fragment5, jsx as jsx15, jsxs as jsxs13 } from "react/jsx-runtime";
function ListShell(props) {
  const { t } = useFrameMessages();
  const { paginationPlacement = "both", ...options } = props;
  const list = useListShellOf(options);
  const { manifest, filters, collection, rows, pagination, slots, create, notice, ResourceActions } = list;
  const { SimpleSelect } = useFrameInjection().primitives;
  const { Toolbar, Filters: FiltersSlot, Table, Cards, Cell, Empty, ErrorState, Loading, Pagination } = slots;
  const onOpen = options.onOpen;
  const controlsRef = useRef4(null);
  const [controlsShown, setControlsShown] = useState3(true);
  useLayoutEffect(() => {
    const el = controlsRef.current;
    if (!el) return;
    const measure = () => setControlsShown(el.offsetHeight > 0);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const showTopPagination = pagination.visible && (paginationPlacement === "top" || paginationPlacement === "both");
  const showBottomPagination = pagination.visible && (paginationPlacement === "bottom" || paginationPlacement === "both");
  const paginationBar = pagination.props ? /* @__PURE__ */ jsx15(Pagination, { ...pagination.props }) : null;
  return /* @__PURE__ */ jsxs13("div", { "data-frame-shell": "list", children: [
    /* @__PURE__ */ jsxs13(
      "div",
      {
        ref: controlsRef,
        "data-frame-list-controls": "",
        style: {
          display: "flex",
          alignItems: "flex-start",
          gap: "1rem",
          marginBottom: controlsShown ? "0.75rem" : 0
        },
        children: [
          collection.choices.length > 1 && SimpleSelect && /* @__PURE__ */ jsx15(
            SimpleSelect,
            {
              "aria-label": t("schemastud-frame::messages.collection"),
              value: collection.selected,
              options: collection.choices.map(({ stem, label }) => ({ value: stem, label })),
              onValueChange: collection.select
            }
          ),
          /* @__PURE__ */ jsx15("div", { style: { flex: 1, minWidth: 0 }, children: FiltersSlot ? /* @__PURE__ */ jsx15(FiltersSlot, {}) : /* @__PURE__ */ jsx15(ListFilters, { ...filters }) }),
          ResourceActions ? /* @__PURE__ */ jsx15(ResourceActions, {}) : null,
          /* @__PURE__ */ jsx15(
            Toolbar,
            {
              resource: props.resource,
              canCreate: create.canCreate,
              framesCreate: create.framesCreate,
              singularLabel: create.singularLabel,
              onNew: create.onNew
            }
          )
        ]
      }
    ),
    notice.element,
    list.status === "loading" ? /* @__PURE__ */ jsx15(Loading, {}) : list.status === "error" ? /* @__PURE__ */ jsx15(ErrorState, { error: list.error, retry: list.retry }) : /* @__PURE__ */ jsxs13(Fragment5, { children: [
      (showTopPagination || rows.length === 0 && showBottomPagination) && /* @__PURE__ */ jsx15("div", { className: "mb-3", children: paginationBar }),
      list.status === "empty" ? /* @__PURE__ */ jsx15(Empty, {}) : list.view === "cards" && manifest ? /* @__PURE__ */ jsx15(
        Cards,
        {
          resource: props.resource,
          rows,
          manifest,
          schema: list.rootSchema,
          onOpen,
          Card: list.Card
        }
      ) : /* @__PURE__ */ jsx15(
        Table,
        {
          columns: list.columns,
          rows,
          onOpen,
          Cell,
          RowActions: list.RowActions,
          sort: {
            // Column headers and the facets-bar Sort control share ONE
            // `sort` param — the shadcn Table slot renders click-to-sort
            // headers for any column whose `sortField` the resource lists.
            sort: filters.sort,
            onSortChange: filters.onSortChange,
            sortableFields: filters.sortableFields
          }
        }
      ),
      showBottomPagination && rows.length > 0 && paginationBar
    ] })
  ] });
}

// src/shadcn/list-slots.tsx
import { useId as useId8 } from "react";
import { parseSort, serializeSort, sortStateFor, toggleSortKey } from "@schemastud/facets";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useIsMobile } from "@schemastud/ui";
import { Fragment as Fragment6, jsx as jsx16, jsxs as jsxs14 } from "react/jsx-runtime";
function ShadcnTable(props) {
  const { t } = useFrameMessages();
  const { columns, rows, onOpen, Cell, RowActions, sort, rowSelected } = props;
  const isMobile = useIsMobile();
  const uid = useId8();
  if (isMobile) {
    const [first, ...rest] = columns;
    const showOpen = Boolean(onOpen) && !rowSelected;
    return /* @__PURE__ */ jsx16("ul", { "data-frame-slot": "Table", "data-frame-stacked": true, className: "space-y-2", children: rows.map((row, i) => {
      const selected = rowSelected?.(row);
      return /* @__PURE__ */ jsxs14(
        "li",
        {
          "data-frame-row": true,
          ...selectedAttrs(selected, "card"),
          onClick: () => onOpen?.(row),
          className: `min-w-0 space-y-2.5 rounded-lg border p-3 text-sm ${selected ? SELECTED_CARD : "border-border bg-card"} ${onOpen ? "cursor-pointer hover:bg-muted/40" : ""}`,
          children: [
            first ? /* @__PURE__ */ jsx16("div", { id: `${uid}-row-${i}`, className: "min-w-0 font-medium text-foreground", children: /* @__PURE__ */ jsx16(Cell, { column: first, record: row }) }) : null,
            rest.length > 0 ? /* @__PURE__ */ jsx16("dl", { className: "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-[12.5px]", children: rest.map((c) => /* @__PURE__ */ jsxs14("div", { className: "contents", children: [
              /* @__PURE__ */ jsx16("dt", { className: "text-muted-foreground", children: c.header ?? c.field }),
              /* @__PURE__ */ jsx16("dd", { className: "min-w-0 text-foreground/90", children: /* @__PURE__ */ jsx16(Cell, { column: c, record: row }) })
            ] }, c.field)) }) : null,
            showOpen || RowActions ? /* @__PURE__ */ jsxs14("div", { className: "flex flex-wrap items-center justify-end gap-1.5 border-t border-border pt-2", children: [
              showOpen ? (
                // The record's own open control (review-r1 recheck): a native button named "Open
                // <heading>", a sibling of the row actions. A pointer may still open from anywhere.
                /* @__PURE__ */ jsx16(
                  "button",
                  {
                    type: "button",
                    id: `${uid}-open-${i}`,
                    "aria-labelledby": `${uid}-open-${i} ${uid}-row-${i}`,
                    className: "mr-auto rounded px-2 py-1 text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    onClick: (e) => {
                      e.stopPropagation();
                      onOpen?.(row);
                    },
                    children: t("schemastud-frame::messages.open")
                  }
                )
              ) : null,
              RowActions ? /* @__PURE__ */ jsx16("div", { className: "flex flex-wrap items-center gap-1.5", onClick: (e) => e.stopPropagation(), children: /* @__PURE__ */ jsx16(RowActions, { record: row }) }) : null
            ] }) : null
          ]
        },
        row.id ?? i
      );
    }) });
  }
  return /* @__PURE__ */ jsx16(
    "div",
    {
      "data-frame-slot": "Table",
      className: "overflow-x-auto rounded-lg border border-border bg-card",
      children: /* @__PURE__ */ jsxs14("table", { className: "w-full border-collapse text-left text-sm", children: [
        /* @__PURE__ */ jsx16("thead", { children: /* @__PURE__ */ jsxs14("tr", { className: "border-b border-border bg-muted/40 text-[11px] tracking-[0.12em] text-muted-foreground uppercase", children: [
          columns.map((c) => /* @__PURE__ */ jsx16(ShadcnHeaderCell, { column: c, sort }, c.field)),
          RowActions ? /* @__PURE__ */ jsx16("th", { className: "px-4 py-3" }) : null
        ] }) }),
        /* @__PURE__ */ jsx16("tbody", { children: rows.map((row, i) => {
          const selected = rowSelected?.(row);
          return /* @__PURE__ */ jsxs14(
            "tr",
            {
              "data-frame-row": true,
              ...selectedAttrs(selected),
              onClick: () => onOpen?.(row),
              className: `border-b border-border/60 last:border-0 ${selected ? SELECTED_ROW : ""} ${onOpen ? "cursor-pointer hover:bg-muted/40" : ""}`,
              children: [
                columns.map((c) => /* @__PURE__ */ jsx16(
                  "td",
                  {
                    className: "px-4 py-3 align-middle text-foreground/90",
                    children: /* @__PURE__ */ jsx16(Cell, { column: c, record: row })
                  },
                  c.field
                )),
                RowActions ? /* @__PURE__ */ jsx16(
                  "td",
                  {
                    className: "px-4 py-3 text-right",
                    onClick: (e) => e.stopPropagation(),
                    children: /* @__PURE__ */ jsx16(RowActions, { record: row })
                  }
                ) : null
              ]
            },
            row.id ?? i
          );
        }) })
      ] })
    }
  );
}
var SELECTED_ROW = "bg-primary/[0.07] hover:bg-primary/[0.1]";
var SELECTED_CARD = "border-primary/40 bg-primary/[0.07]";
function selectedAttrs(selected, element = "row") {
  if (selected === void 0) return {};
  return {
    ...element === "row" ? { "aria-selected": selected } : {},
    ...selected ? { "data-selected": "" } : {}
  };
}
function ShadcnHeaderCell(props) {
  const { t } = useFrameMessages();
  const { column, sort } = props;
  const label = column.header ?? column.field;
  const sortable = Boolean(sort) && Boolean(column.sortField) && sort.sortableFields.has(column.sortField);
  const control = column.headerControl?.();
  if (!sortable) {
    return /* @__PURE__ */ jsx16("th", { className: "px-4 py-3 font-medium", children: control ? /* @__PURE__ */ jsxs14("span", { className: "inline-flex items-center gap-3", children: [
      control,
      /* @__PURE__ */ jsx16("span", { children: label })
    ] }) : label });
  }
  const keys = parseSort(sort.sort);
  const state = sortStateFor(keys, column.sortField);
  const multi = keys.length > 1;
  const onClick = (event) => {
    sort.onSortChange(serializeSort(toggleSortKey(keys, column.sortField, event.shiftKey)));
  };
  return /* @__PURE__ */ jsxs14("th", { className: "px-4 py-3 font-medium", children: [
    control ? /* @__PURE__ */ jsx16("span", { className: "mr-3 inline-flex align-middle", children: control }) : null,
    /* @__PURE__ */ jsxs14(
      "button",
      {
        type: "button",
        onClick,
        "aria-sort": state.active ? state.desc ? "descending" : "ascending" : "none",
        title: t("schemastud-frame::messages.click_to_sort_shift_click_to_add_a_secondary_sort"),
        className: `group -mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 uppercase hover:bg-muted ${state.active ? "text-foreground" : ""}`,
        children: [
          /* @__PURE__ */ jsx16("span", { children: label }),
          state.active ? state.desc ? /* @__PURE__ */ jsx16(ArrowDown, { className: "size-3" }) : /* @__PURE__ */ jsx16(ArrowUp, { className: "size-3" }) : /* @__PURE__ */ jsx16(ChevronsUpDown, { className: "size-3 opacity-0 transition-opacity group-hover:opacity-60" }),
          state.active && multi ? /* @__PURE__ */ jsx16("span", { className: "rounded bg-muted px-1 text-[10px] leading-4 tabular-nums text-muted-foreground", children: state.index + 1 }) : null
        ]
      }
    )
  ] });
}
function ShadcnCell(props) {
  const { t } = useFrameMessages();
  if (props.column.cell) return /* @__PURE__ */ jsx16(Fragment6, { children: props.column.cell(props.record) });
  const value = getPath(props.record, props.column.field);
  const labels = props.column.enumLabels;
  if (labels && value !== null && value !== void 0 && Object.hasOwn(labels, String(value))) {
    return /* @__PURE__ */ jsx16(DefaultCell, { ...props });
  }
  if (value === null || value === void 0 || value === "") {
    return /* @__PURE__ */ jsx16("span", { className: "text-muted-foreground", children: "\u2014" });
  }
  if (typeof value === "boolean") {
    return /* @__PURE__ */ jsx16("span", { className: value ? "text-primary" : "text-muted-foreground", children: value ? t("schemastud-frame::messages.yes") : t("schemastud-frame::messages.no") });
  }
  return /* @__PURE__ */ jsx16(DefaultCell, { ...props });
}
function ShadcnEmpty() {
  const { t } = useFrameMessages();
  return /* @__PURE__ */ jsx16(
    "div",
    {
      "data-frame-slot": "Empty",
      className: "rounded-lg border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground",
      children: t("schemastud-frame::messages.no_records")
    }
  );
}
function ShadcnErrorState({ error, retry }) {
  const { t } = useFrameMessages();
  const { primitives } = useFrameInjection();
  const { Button: Button2 } = primitives;
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : null;
  return /* @__PURE__ */ jsxs14(
    "div",
    {
      "data-frame-slot": "ErrorState",
      role: "alert",
      className: "rounded-lg border border-destructive/40 bg-destructive/5 px-6 py-12 text-center text-sm",
      children: [
        /* @__PURE__ */ jsx16("div", { className: "font-medium text-destructive", children: t("schemastud-frame::messages.could_not_load_this_list") }),
        message ? /* @__PURE__ */ jsx16("div", { className: "mt-2 text-muted-foreground", children: message }) : null,
        /* @__PURE__ */ jsx16(Button2, { type: "button", size: "sm", variant: "outline", className: "mt-4", onClick: retry, children: t("schemastud-frame::messages.retry") })
      ]
    }
  );
}
function ShadcnToolbar({
  resource,
  onNew,
  canCreate,
  framesCreate,
  singularLabel
}) {
  const { t } = useFrameMessages();
  const { primitives } = useFrameInjection();
  const { Button: Button2 } = primitives;
  if (!canCreate || !framesCreate) return null;
  return /* @__PURE__ */ jsx16("div", { "data-frame-slot": "Toolbar", className: "flex justify-end", children: /* @__PURE__ */ jsx16(Button2, { type: "button", size: "sm", onClick: onNew, "data-frame-action": "new", children: t("schemastud-frame::messages.new_resource", { resource: createNoun(resource, singularLabel) }) }) });
}
function ShadcnPagination(props) {
  const { t, choice, number: fmt } = useFrameMessages();
  const {
    primitives: { Button: Button2, SimpleSelect }
  } = useFrameInjection();
  const lastPage = props.mode === "offset" ? Math.max(1, Math.ceil(props.total / props.perPage)) : 1;
  const options = props.perPageOptions ?? [10, 25, 50, 100];
  return /* @__PURE__ */ jsxs14(
    "div",
    {
      "data-frame-slot": "Pagination",
      className: "mt-3 flex flex-wrap items-center justify-between gap-2 text-sm",
      children: [
        /* @__PURE__ */ jsxs14("div", { className: "flex items-center gap-2 text-muted-foreground", children: [
          props.mode === "offset" && /* @__PURE__ */ jsx16("span", { children: choice("schemastud-frame::messages.pagination.summary", props.total, { page: fmt(props.page), lastPage: fmt(lastPage), total: fmt(props.total) }) }),
          props.onPerPageChange && SimpleSelect && /* @__PURE__ */ jsxs14("span", { className: "flex items-center gap-1.5", children: [
            props.mode === "offset" && /* @__PURE__ */ jsx16("span", { "aria-hidden": true, children: "\xB7" }),
            /* @__PURE__ */ jsx16("span", { children: t("schemastud-frame::messages.rows") }),
            /* @__PURE__ */ jsx16(
              SimpleSelect,
              {
                value: String(props.perPage),
                disabled: props.disabled,
                onValueChange: (value) => props.onPerPageChange?.(Number(value)),
                options: options.map((n) => ({
                  value: String(n),
                  label: String(n)
                })),
                "aria-label": t("schemastud-frame::messages.rows_per_page"),
                className: "h-7 w-[4.75rem]"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs14("div", { className: "flex gap-2", children: [
          props.mode === "cursor" && /* @__PURE__ */ jsx16(
            Button2,
            {
              type: "button",
              size: "sm",
              variant: "outline",
              disabled: props.disabled || props.isFirst,
              onClick: props.onFirst,
              children: t("schemastud-frame::messages.first")
            }
          ),
          /* @__PURE__ */ jsx16(
            Button2,
            {
              type: "button",
              size: "sm",
              variant: "outline",
              disabled: props.disabled || (props.mode === "offset" ? props.page <= 1 : !props.hasPrevious),
              onClick: () => props.mode === "offset" ? props.onPageChange(props.page - 1) : props.onPrevious(),
              children: t("schemastud-frame::messages.prev")
            }
          ),
          /* @__PURE__ */ jsx16(
            Button2,
            {
              type: "button",
              size: "sm",
              variant: "outline",
              disabled: props.disabled || (props.mode === "offset" ? props.page >= lastPage : !props.hasNext),
              onClick: () => props.mode === "offset" ? props.onPageChange(props.page + 1) : props.onNext(),
              children: t("schemastud-frame::messages.next")
            }
          )
        ] })
      ]
    }
  );
}
var shadcnListSlots = {
  Table: ShadcnTable,
  Cell: ShadcnCell,
  Empty: ShadcnEmpty,
  ErrorState: ShadcnErrorState,
  Toolbar: ShadcnToolbar,
  Pagination: ShadcnPagination
};

// src/resource-picker/placement.ts
var KIND_PLACEMENTS = {
  nav: { scope: "framed", density: "compact", select: "single", orientation: "horizontal" },
  field: { scope: "all", density: "compact", select: "single", orientation: "horizontal" },
  filters: { scope: "filterable", density: "compact", select: "single", orientation: "vertical" },
  seeder: { scope: "writable", density: "expanded", select: "multi", orientation: "vertical" },
  catalog: { scope: "all", density: "expanded", select: "single", orientation: "vertical" }
};
var RECORD_PLACEMENTS = {
  field: { density: "compact", select: "single" },
  attach: { density: "compact", select: "multi" },
  bulk: { density: "expanded", select: "multi" },
  dynamic: { density: "expanded", select: "set" }
};
var KIND_VARIANT_FOR = {
  expanded: "palette",
  compact: "rail"
};
function resolveKindPlacement(placement = "field", overrides = {}) {
  const preset = KIND_PLACEMENTS[placement] ?? KIND_PLACEMENTS.field;
  const density = overrides.density ?? preset.density;
  return {
    scope: overrides.scope ?? preset.scope,
    density,
    select: overrides.select ?? preset.select,
    orientation: overrides.orientation ?? preset.orientation,
    variant: overrides.variant ?? KIND_VARIANT_FOR[density]
  };
}
function resolveRecordPlacement(placement = "field", overrides = {}) {
  const preset = RECORD_PLACEMENTS[placement] ?? RECORD_PLACEMENTS.field;
  return { density: overrides.density ?? preset.density, select: overrides.select ?? preset.select };
}

// src/resource-picker/useListSelection.ts
import { useCallback as useCallback3, useEffect as useEffect3, useRef as useRef5, useState as useState4 } from "react";

// src/resource-picker/selection.ts
function addressOf(address = {}) {
  return {
    ...address.collection ? { collection: address.collection } : {},
    ...address.filterVariant ? { filterVariant: address.filterVariant } : {}
  };
}
var EMPTY_SELECTION = Object.freeze({ mode: "ids", ids: [] });
function selectAllMatching(filter, sort, address) {
  return { mode: "set", filter: { ...filter }, sort, exclude: [], ...addressOf(address) };
}
function isPicked(selection, id) {
  return selection.mode === "set" ? !selection.exclude.includes(id) : selection.ids.includes(id);
}
function togglePick(selection, id, select) {
  if (selection.mode === "set") {
    return {
      ...selection,
      exclude: selection.exclude.includes(id) ? selection.exclude.filter((x) => x !== id) : [...selection.exclude, id]
    };
  }
  if (select === "single") return { mode: "ids", ids: selection.ids[0] === id ? [] : [id] };
  return {
    mode: "ids",
    ids: selection.ids.includes(id) ? selection.ids.filter((x) => x !== id) : [...selection.ids, id]
  };
}
function pageState(selection, pageIds) {
  if (pageIds.length === 0) return "none";
  const on = pageIds.filter((id) => isPicked(selection, id)).length;
  return on === 0 ? "none" : on === pageIds.length ? "all" : "some";
}
function setPagePicked(selection, pageIds, picked) {
  const page = new Set(pageIds);
  if (selection.mode === "set") {
    const rest2 = selection.exclude.filter((id) => !page.has(id));
    return { ...selection, exclude: picked ? rest2 : [...rest2, ...pageIds] };
  }
  const rest = selection.ids.filter((id) => !page.has(id));
  return { mode: "ids", ids: picked ? [...rest, ...pageIds] : rest };
}
function followFilters(selection, filter, sort, address) {
  if (selection.mode !== "set") return selection;
  const next = addressOf(address);
  if (sameFilter(selection.filter, filter) && selection.sort === sort && (address === void 0 || selection.collection === next.collection && selection.filterVariant === next.filterVariant)) {
    return selection;
  }
  const { collection: _c, filterVariant: _v, ...rest } = selection;
  return { ...address === void 0 ? selection : rest, filter: { ...filter }, sort, ...address === void 0 ? {} : next };
}
function sameFilter(a, b) {
  const ka = Object.keys(a).filter((k) => a[k] !== "");
  const kb = Object.keys(b).filter((k) => b[k] !== "");
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
}
function isEmptySelection(selection) {
  return selection.mode === "ids" && selection.ids.length === 0;
}
function selectionCount(selection, total, liveExcluded = 0) {
  if (selection.mode === "ids") return { count: selection.ids.length, exact: true };
  if (total === null) return { count: null, exact: false };
  return {
    count: Math.max(0, total - liveExcluded),
    exact: liveExcluded >= selection.exclude.length
  };
}
function selectionToSearch(selection) {
  if (selection.mode !== "set") return "";
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(selection.filter)) {
    if (value !== "") params.set(`filter[${name}]`, value);
  }
  if (selection.sort) params.set("sort", selection.sort);
  if (selection.collection) params.set("collection", selection.collection);
  if (selection.filterVariant) params.set("filterVariant", selection.filterVariant);
  return params.toString();
}
function selectionFromValue(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const bag = value;
    if (bag.mode === "set") {
      return {
        mode: "set",
        filter: { ...bag.filter ?? {} },
        sort: bag.sort ?? null,
        exclude: Array.isArray(bag.exclude) ? bag.exclude.map(String) : [],
        ...addressOf({ collection: bag.collection, filterVariant: bag.filterVariant })
      };
    }
    if (bag.mode === "ids") return { mode: "ids", ids: Array.isArray(bag.ids) ? bag.ids.map(String) : [] };
  }
  if (Array.isArray(value)) return { mode: "ids", ids: value.map(String) };
  if (value === null || value === void 0 || value === "") return EMPTY_SELECTION;
  return { mode: "ids", ids: [String(value)] };
}
function selectionToValue(selection, select) {
  if (select === "set") return selection;
  if (selection.mode === "set") return selection;
  if (select === "single") return selection.ids[0];
  return selection.ids;
}

// src/resource-picker/useListSelection.ts
function useListSelection(list, options = {}) {
  return useListSelectionOf(list, options);
}
function useListSelectionOf(list, options = {}) {
  const { value: controlled, onChange, select = "multi", idField = "id" } = options;
  const [own, setOwn] = useState4(EMPTY_SELECTION);
  const value = controlled ?? own;
  const change = useCallback3(
    (next) => {
      if (controlled === void 0) setOwn(next);
      onChange?.(next);
    },
    [controlled, onChange]
  );
  const rows = list.rows;
  const idOf2 = (row) => String(row[idField] ?? row.id);
  const filterValues = list.filters.filterValues;
  const sort = list.filters.sort;
  const address = { collection: list.collection.selected ?? null, filterVariant: list.filters.filterVariant };
  const filterKey = `${filterKeyOf(filterValues)}|${address.collection ?? ""}|${address.filterVariant ?? ""}`;
  const seen = useRef5(/* @__PURE__ */ new Map());
  if (rows.length > 0 && !list.placeholder) {
    const bucket = seen.current.get(filterKey) ?? /* @__PURE__ */ new Set();
    rows.forEach((row) => bucket.add(idOf2(row)));
    seen.current.set(filterKey, bucket);
  }
  const liveExcluded = value.mode === "set" ? value.exclude.filter((id) => seen.current.get(filterKey)?.has(id)).length : 0;
  const counted = selectionCount(value, list.total, liveExcluded);
  const count = list.placeholder ? null : counted.count;
  const exact = count !== null && counted.exact;
  useEffect3(() => {
    const next = followFilters(value, filterValues, sort, address);
    if (next !== value) change(next);
  }, [filterKey, sort]);
  const pageIds = rows.map(idOf2);
  return {
    value,
    isPicked: (row) => isPicked(value, idOf2(row)),
    toggle: (row) => change(togglePick(value, idOf2(row), select)),
    page: pageState(value, pageIds),
    setPage: (picked) => {
      if (select !== "single") change(setPagePicked(value, pageIds, picked));
    },
    canSelectAllMatching: select !== "single" && value.mode !== "set" && list.total !== null && list.total > rows.length,
    selectAllMatching: () => {
      if (select !== "single") change(selectAllMatching(filterValues, sort, address));
    },
    clear: () => change(EMPTY_SELECTION),
    count,
    exact
  };
}
function filterKeyOf(filter) {
  return JSON.stringify(Object.entries(filter).filter(([, v]) => v !== "").sort());
}

// src/resource-picker/RecordPicker.tsx
import { Fragment as Fragment8, jsx as jsx17, jsxs as jsxs15 } from "react/jsx-runtime";
var UntypedListShell = ListShell;
function nounFor(props, manifest) {
  if (props.noun) return props.noun;
  const one = manifest?.singularLabel || props.resource.replace(/[-_]/g, " ").replace(/s$/, "");
  const many = props.resource.replace(/[-_]/g, " ");
  return [one.toLowerCase(), many.toLowerCase()];
}
function pickerManifest(manifest) {
  if (!manifest) return void 0;
  const byNode = {};
  for (const [key, byCtx] of Object.entries(manifest.byNode)) {
    const { "row-cell": _rowCell, "list-item": _listItem, ...rest } = byCtx;
    byNode[key] = rest;
  }
  return { ...manifest, byNode, actions: [], createAffordance: "host" };
}
function EnsureQueryClient({ children }) {
  const existing = useContext3(QueryClientContext);
  const [own] = useState5(
    () => existing ? null : new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
  );
  if (existing || !own) return /* @__PURE__ */ jsx17(Fragment8, { children });
  return /* @__PURE__ */ jsx17(QueryClientProvider, { client: own, children });
}
function PickerScope({ children, initialSearch, fixed }) {
  const outer = useFrameInjection();
  const [useUrlState] = useState5(() => createMemoryUrlState(initialSearch, fixed));
  const injection = useMemo4(
    () => ({
      ...outer,
      useUrlState,
      can: (action, resource, record) => (action === "viewAny" || action === "view") && outer.can(action, resource, record),
      listSlots: { ...shadcnListSlots, ...outer.listSlots, Table: PickTable, RowActions: void 0 }
    }),
    [outer, useUrlState]
  );
  return /* @__PURE__ */ jsx17(EnsureQueryClient, { children: /* @__PURE__ */ jsx17(FrameProvider, { value: injection, children }) });
}
var PickContext = createContext(null);
function usePick() {
  const ctx = useContext3(PickContext);
  if (!ctx) throw new Error("@schemastud/frame: a pick cell rendered outside a ResourcePicker.");
  return ctx;
}
var idOf = (row, valueField) => String(row[valueField] ?? row.id);
function PickTable(props) {
  const isMobile = useIsMobile2();
  const pick = usePick();
  const columns = isMobile ? props.columns.slice(0, 3) : props.columns;
  return /* @__PURE__ */ jsx17(
    ShadcnTable,
    {
      ...props,
      columns,
      RowActions: void 0,
      onOpen: pick.disabled ? void 0 : pick.onToggle,
      rowSelected: (row) => isPicked(pick.selection, idOf(row, pick.valueField))
    }
  );
}
function PickCell({ row, field }) {
  const { t } = useFrameMessages();
  const { select, selection, onToggle, valueField, labelField, disabled } = usePick();
  const id = idOf(row, valueField);
  const on = isPicked(selection, id);
  const name = String(row[labelField] ?? row[field] ?? id);
  return /* @__PURE__ */ jsxs15(
    "label",
    {
      className: "flex min-w-0 cursor-pointer items-center gap-3",
      onClick: (e) => e.stopPropagation(),
      children: [
        /* @__PURE__ */ jsx17(
          "input",
          {
            type: select === "single" ? "radio" : "checkbox",
            checked: on,
            disabled,
            onChange: () => onToggle(row),
            "aria-label": t(on ? "schemastud-frame::messages.deselect_name" : "schemastud-frame::messages.select_name", { name }),
            className: "size-5 shrink-0 accent-[var(--primary)] sm:size-4"
          }
        ),
        /* @__PURE__ */ jsx17("span", { className: cn("min-w-0 truncate", on ? "font-medium text-foreground" : "text-foreground"), children: String(row[field] ?? "\u2014") })
      ]
    }
  );
}
function PageCheckbox() {
  const { t } = useFrameMessages();
  const { selection, rows, valueField, onPage, disabled, noun } = usePick();
  const state = pageState(selection, rows.map((r) => idOf(r, valueField)));
  const ref = useRef6(null);
  useEffect4(() => {
    if (ref.current) ref.current.indeterminate = state === "some";
  }, [state]);
  return /* @__PURE__ */ jsx17(
    "input",
    {
      ref,
      type: "checkbox",
      checked: state === "all",
      disabled: disabled || rows.length === 0,
      onChange: () => onPage(rows, state !== "all"),
      "aria-checked": state === "some" ? "mixed" : state === "all",
      "aria-label": state === "all" ? t("schemastud-frame::messages.deselect_all_resources_on_this_page", { resources: noun[1] }) : t("schemastud-frame::messages.select_all_resources_on_this_page", { resources: noun[1] }),
      className: "size-4 shrink-0 accent-[var(--primary)]"
    }
  );
}
function pickColumns(manifest, labelField, select, host, nameHeader) {
  const listed = manifest ? Object.entries(manifest.byNode).filter(([key, byCtx]) => key !== "" && byCtx["list-column"]?.participates).sort(([, a], [, b]) => (a["list-column"]?.sort ?? Infinity) - (b["list-column"]?.sort ?? Infinity)).map(([key]) => key) : [labelField];
  const field = listed.includes(labelField) ? labelField : listed[0] ?? labelField;
  const others = (host ?? []).filter((c) => c.field !== field);
  const own = (host ?? []).find((c) => c.field === field);
  return [
    {
      ...own,
      field,
      ...manifest ? {} : { header: own?.header ?? nameHeader },
      cell: (row) => /* @__PURE__ */ jsx17(PickCell, { row, field }),
      ...select === "single" ? {} : { headerControl: () => /* @__PURE__ */ jsx17(PageCheckbox, {}) }
    },
    ...others
  ];
}
var EMPHASIZED_COUNT = "\uFFF0\uFFF1";
function emphasizeCount(sentence, count) {
  return sentence.split(EMPHASIZED_COUNT).map((part, index) => /* @__PURE__ */ jsxs15(Fragment7, { children: [
    index > 0 ? /* @__PURE__ */ jsx17("b", { className: "tabular-nums", children: count }) : null,
    part
  ] }, index));
}
function SelectionBar({
  select,
  selection,
  onChange,
  noun,
  total,
  count,
  exact,
  canSelectAllMatching,
  onSelectAllMatching,
  isLoading,
  isError,
  retry,
  describeFilter,
  disabled,
  allowSet
}) {
  const messages = useFrameMessages();
  const { t, number: fmt, choice } = messages;
  const [undo, setUndo] = useState5(null);
  const isSet = selection.mode === "set";
  const n = count ?? 0;
  if (isError) {
    return /* @__PURE__ */ jsxs15("div", { role: "alert", className: "flex flex-wrap items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm", children: [
      /* @__PURE__ */ jsx17("span", { className: "min-w-0 flex-1", children: t("schemastud-frame::messages.couldn_t_load_resources_your_selection_is_kept", { resources: noun[1] }) }),
      /* @__PURE__ */ jsx17(Button, { type: "button", variant: "outline", size: "sm", onClick: retry, children: t("schemastud-frame::messages.try_again") })
    ] });
  }
  const clear = () => {
    setUndo(selection);
    onChange(EMPTY_SELECTION);
  };
  const excluded = isSet ? selection.exclude.length : 0;
  return /* @__PURE__ */ jsxs15(
    "div",
    {
      role: "status",
      "aria-live": "polite",
      "data-picker-bar": true,
      className: cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2 text-sm",
        isSet || n > 0 ? "border-primary/30 bg-primary/[0.06]" : "border-border bg-card"
      ),
      children: [
        /* @__PURE__ */ jsx17("span", { className: "min-w-0 flex-1 basis-full sm:basis-auto", children: isSet ? /* @__PURE__ */ jsxs15(Fragment8, { children: [
          /* @__PURE__ */ jsx17("span", { className: "mr-1.5 inline-flex h-5 items-center rounded bg-primary px-1.5 align-[1px] text-xs font-medium text-primary-foreground", children: select === "set" ? t("schemastud-frame::messages.dynamic") : t("schemastud-frame::messages.all_matching") }),
          /* @__PURE__ */ jsx17("b", { children: excluded > 0 ? choice(describeFilter ? "schemastud-frame::messages.picker.every_filtered_except" : "schemastud-frame::messages.picker.every_except", excluded, { resource: noun[0], excluded: fmt(excluded) }) : t(describeFilter ? "schemastud-frame::messages.picker.every_filtered" : "schemastud-frame::messages.picker.every", { resource: noun[0] }) }),
          count !== null ? /* @__PURE__ */ jsxs15("span", { className: "text-muted-foreground tabular-nums", children: [
            " ",
            choice(exact ? "schemastud-frame::messages.picker.today" : "schemastud-frame::messages.picker.today_limit", n, { shownCount: fmt(n) })
          ] }) : null,
          /* @__PURE__ */ jsx17("span", { className: "block text-xs text-muted-foreground", children: t(select === "set" ? "schemastud-frame::messages.picker.dynamic_description" : "schemastud-frame::messages.picker.matching_description", { filter: describeFilter || t("schemastud-frame::messages.all_resources", { resources: noun[1] }) }) })
        ] }) : n > 0 ? /* @__PURE__ */ jsx17(Fragment8, { children: emphasizeCount(choice(total !== null ? "schemastud-frame::messages.picker.selected_matching" : "schemastud-frame::messages.picker.selected", n, { shownCount: EMPHASIZED_COUNT, one: noun[0], many: noun[1], total: total === null ? "" : fmt(total) }), fmt(n)) }) : undo ? /* @__PURE__ */ jsxs15("span", { children: [
          t("schemastud-frame::messages.selection_cleared"),
          " ",
          /* @__PURE__ */ jsx17(
            "button",
            {
              type: "button",
              disabled,
              className: "font-medium text-primary underline-offset-2 hover:underline",
              onClick: () => {
                if (disabled) return;
                onChange(undo);
                setUndo(null);
              },
              children: t("schemastud-frame::messages.undo")
            }
          )
        ] }) : /* @__PURE__ */ jsx17("span", { className: "text-muted-foreground", children: isLoading ? t("schemastud-frame::messages.loading") : total === null ? t(select === "single" ? "schemastud-frame::messages.picker.matches_unknown_single" : "schemastud-frame::messages.picker.matches_unknown_multi", { many: noun[1] }) : choice(select === "single" ? "schemastud-frame::messages.picker.matches_single" : "schemastud-frame::messages.picker.matches_multi", total, { shownCount: fmt(total), one: noun[0], many: noun[1] }) }) }),
        allowSet && canSelectAllMatching && total !== null ? /* @__PURE__ */ jsx17(
          Button,
          {
            type: "button",
            variant: "outline",
            size: "sm",
            disabled,
            onClick: () => {
              setUndo(null);
              onSelectAllMatching();
            },
            children: t("schemastud-frame::messages.select_all_value_matching", { value: fmt(total) })
          }
        ) : null,
        select !== "set" && (isSet || n > 0) ? /* @__PURE__ */ jsx17(Button, { type: "button", variant: "ghost", size: "sm", disabled, onClick: clear, children: t("schemastud-frame::messages.clear") }) : null
      ]
    }
  );
}
function Tray({
  selection,
  onChange,
  labels,
  select,
  noun,
  disabled
}) {
  const { t, choice, number: fmt } = useFrameMessages();
  const isMobile = useIsMobile2();
  const [expanded, setExpanded] = useState5(false);
  const ids = selection.mode === "set" ? selection.exclude : selection.ids;
  if (ids.length === 0 || select === "single") return null;
  const cap = expanded ? ids.length : isMobile ? 2 : 8;
  const isSet = selection.mode === "set";
  return /* @__PURE__ */ jsxs15("div", { className: "flex min-w-0 flex-wrap items-center gap-1.5 text-xs", "aria-label": isSet ? t("schemastud-frame::messages.excluded_resources", { resources: noun[1] }) : t("schemastud-frame::messages.picked_resources", { resources: noun[1] }), role: "group", children: [
    /* @__PURE__ */ jsx17("span", { className: "text-muted-foreground", children: isSet ? t("schemastud-frame::messages.excluded") : t("schemastud-frame::messages.picked") }),
    ids.slice(0, cap).map((id) => {
      const name = labels.get(id) ?? id;
      return /* @__PURE__ */ jsxs15(
        "span",
        {
          className: cn(
            "inline-flex h-6 max-w-56 min-w-0 items-center gap-1 rounded-md border border-border bg-card pr-0.5 pl-2",
            isSet && "line-through decoration-foreground/40"
          ),
          children: [
            /* @__PURE__ */ jsx17("span", { className: "truncate", children: name }),
            /* @__PURE__ */ jsx17(
              "button",
              {
                type: "button",
                disabled,
                "aria-label": isSet ? t("schemastud-frame::messages.include_name_again", { name }) : t("schemastud-frame::messages.remove_name", { name }),
                onClick: () => {
                  if (!disabled) onChange(togglePick(selection, id, "multi"));
                },
                className: "grid size-7 place-items-center rounded sm:size-5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                children: /* @__PURE__ */ jsx17(X, { className: "size-3" })
              }
            )
          ]
        },
        id
      );
    }),
    ids.length > cap ? /* @__PURE__ */ jsx17("button", { type: "button", className: "text-muted-foreground underline-offset-2 hover:underline", onClick: () => setExpanded(true), children: choice("schemastud-frame::messages.picker.more", ids.length - cap, { shownCount: fmt(ids.length - cap) }) }) : null
  ] });
}
function BrowseBody(body) {
  const { props, select, selection, onChange, labels, manifest, noun, valueField, labelField } = body;
  const { t } = useFrameMessages();
  const nameHeader = t("schemastud-frame::messages.picker.name_header");
  const columns = useMemo4(
    () => pickColumns(manifest, labelField, select, props.columns, nameHeader),
    [manifest, labelField, select, props.columns, nameHeader]
  );
  const shellManifest = useMemo4(() => pickerManifest(manifest), [manifest]);
  const list = useListShellOf({ resource: props.resource, manifest: shellManifest, columns });
  const pick = useListSelectionOf(list, { value: selection, onChange, select, idField: valueField });
  const rows = list.rows;
  rows.forEach((r) => labels.set(idOf(r, valueField), String(r[labelField] ?? idOf(r, valueField))));
  useEffect4(() => {
    body.onCount?.(pick.count);
  }, [pick.count]);
  const onToggle = useCallback4(
    (row) => {
      if (props.disabled) return;
      const id = idOf(row, valueField);
      labels.set(id, String(row[labelField] ?? id));
      pick.toggle(row);
    },
    [props.disabled, valueField, labelField, labels, pick]
  );
  const onPage = useCallback4(
    (_pageRows, picked) => {
      if (props.disabled) return;
      pick.setPage(picked);
    },
    [props.disabled, pick]
  );
  const describeFilter = describeFilters(list.filters.filterValues, list.filters.schema);
  const ctx = {
    select,
    selection,
    valueField,
    labelField,
    onToggle,
    onPage,
    rows,
    noun,
    disabled: props.disabled
  };
  return /* @__PURE__ */ jsx17(PickContext.Provider, { value: ctx, children: /* @__PURE__ */ jsxs15("div", { className: "min-w-0 space-y-3", "data-resource-picker-browse": "", children: [
    /* @__PURE__ */ jsx17(
      SelectionBar,
      {
        select,
        selection,
        onChange,
        noun,
        total: list.total,
        count: pick.count,
        exact: pick.exact,
        canSelectAllMatching: pick.canSelectAllMatching,
        onSelectAllMatching: pick.selectAllMatching,
        isLoading: list.status === "loading",
        isError: list.status === "error",
        retry: list.retry,
        describeFilter,
        disabled: props.disabled,
        allowSet: select === "set" || props.allowSet !== false
      }
    ),
    /* @__PURE__ */ jsx17(Tray, { selection, onChange, labels, select, noun, disabled: props.disabled }),
    /* @__PURE__ */ jsx17(UntypedListShell, { resource: props.resource, manifest: shellManifest, columns, paginationPlacement: "bottom" })
  ] }) });
}
function describeFilters(values, schema) {
  const props = Object.values(schema?.properties ?? {});
  return Object.entries(values).filter(([, v]) => v).map(([name, v]) => {
    const prop = props.find((p) => p["x-filter"]?.name === name);
    const title = prop?.title ?? name;
    const options = prop?.["x-filter"]?.options;
    const shown = options ? v.split(",").map((x) => options.find((o) => String(o.value) === x)?.label ?? x).join(", ") : `\u201C${v}\u201D`;
    return `${title}: ${shown}`;
  }).join(" \xB7 ");
}
function confirmText(selection, select, noun, count, messages, label) {
  if (label) return label;
  if (selection.mode === "set") {
    if (select === "set") return messages.t("schemastud-frame::messages.save_dynamic_set");
    return count === null ? messages.t("schemastud-frame::messages.use_all_matching", { resources: noun[1] }) : messages.choice("schemastud-frame::messages.use_count_matching", count, { shown: messages.number(count), one: noun[0], many: noun[1] });
  }
  const n = selection.ids.length;
  return messages.choice("schemastud-frame::messages.use_count", n, { shown: messages.number(n), one: noun[0], many: noun[1] });
}
function useDebounced(value, ms = 160) {
  const [v, setV] = useState5(value);
  useEffect4(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
function useTypeahead(resource, params) {
  const { transport } = useFrameWiring();
  const key = JSON.stringify(params);
  const [state, setState] = useState5(
    { rows: [], total: null, loading: true, error: false, key: "" }
  );
  const [attempt, setAttempt] = useState5(0);
  useEffect4(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: false }));
    transport.list(resource, params).then((page) => {
      if (cancelled) return;
      const rows = page?.data ?? [];
      setState({ rows, total: page && "total" in page ? page.total : null, loading: false, error: false, key });
    }).catch(() => {
      if (!cancelled) setState((s) => ({ ...s, loading: false, error: true }));
    });
    return () => {
      cancelled = true;
    };
  }, [transport, resource, key, attempt]);
  return { ...state, retry: () => setAttempt((a) => a + 1) };
}
function TypeaheadResults({
  body,
  onBrowse,
  onPicked,
  autoFocus
}) {
  const messages = useFrameMessages();
  const { t, number: fmt, choice } = messages;
  const { props, select, selection, onChange, labels, noun, valueField, labelField } = body;
  const [q, setQ] = useState5("");
  const dq = useDebounced(q.trim());
  const searchFacet = props.searchFacet ?? "keywords";
  const perPage = props.perPage ?? 8;
  const params = useMemo4(
    () => ({
      ...props.scope ?? {},
      ...dq ? { [`filter[${searchFacet}]`]: dq } : {},
      ...props.defaultSort ? { sort: props.defaultSort } : {},
      per_page: String(perPage)
    }),
    [dq, searchFacet, perPage, props.scope, props.defaultSort]
  );
  const res = useTypeahead(props.resource, params);
  const [active, setActive] = useState5(0);
  const listId = useId9();
  useEffect4(() => setActive(0), [dq]);
  res.rows.forEach((r) => labels.set(idOf(r, valueField), String(r[labelField] ?? idOf(r, valueField))));
  const choose = (row) => {
    if (props.disabled) return;
    const id = idOf(row, valueField);
    labels.set(id, String(row[labelField] ?? id));
    onChange(togglePick(selection, id, select));
    if (select === "single") onPicked();
  };
  const total = res.total;
  const optionId = (row) => `${listId}-${idOf(row, valueField).replace(/[^\w-]/g, "_")}`;
  return /* @__PURE__ */ jsxs15("div", { className: "flex min-h-0 flex-1 flex-col", children: [
    /* @__PURE__ */ jsxs15("div", { className: "flex items-center gap-2 border-b border-border px-3", children: [
      res.loading ? /* @__PURE__ */ jsx17(Loader2, { "aria-hidden": true, className: "size-4 shrink-0 animate-spin text-muted-foreground" }) : /* @__PURE__ */ jsx17(Search, { "aria-hidden": true, className: "size-4 shrink-0 text-muted-foreground" }),
      /* @__PURE__ */ jsx17(
        "input",
        {
          type: "search",
          autoFocus,
          value: q,
          onChange: (e) => setQ(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, res.rows.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && res.rows[active]) {
              e.preventDefault();
              choose(res.rows[active]);
            }
          },
          role: "combobox",
          "aria-label": t("schemastud-frame::messages.picker.search_aria", { resources: noun[1] }),
          "aria-expanded": true,
          "aria-controls": listId,
          "aria-autocomplete": "list",
          "aria-activedescendant": res.rows[active] ? optionId(res.rows[active]) : void 0,
          placeholder: total !== null && !dq ? choice("schemastud-frame::messages.picker.search_count", total, { shownCount: fmt(total), resources: noun[1] }) : t("schemastud-frame::messages.picker.search", { resources: noun[1] }),
          className: "h-10 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        }
      )
    ] }),
    /* @__PURE__ */ jsx17(
      "ul",
      {
        id: listId,
        role: "listbox",
        "aria-label": noun[1],
        "aria-multiselectable": select !== "single",
        "aria-busy": res.loading || void 0,
        className: "max-h-72 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1 max-sm:max-h-none",
        children: res.error ? /* @__PURE__ */ jsxs15("li", { role: "presentation", className: "flex items-center justify-between gap-2 px-2 py-4 text-sm", children: [
          t("schemastud-frame::messages.search_failed"),
          /* @__PURE__ */ jsx17(Button, { type: "button", variant: "outline", size: "sm", onClick: res.retry, children: t("schemastud-frame::messages.try_again") })
        ] }) : res.rows.length === 0 && !res.loading ? /* @__PURE__ */ jsx17("li", { role: "presentation", className: "px-2 py-6 text-center text-sm text-muted-foreground", children: dq ? t("schemastud-frame::messages.no_resources_match_dq_try_fewer_words_or_browse_with_filters", { resources: noun[1], dq }) : t("schemastud-frame::messages.no_resources_yet", { resources: noun[1] }) }) : res.rows.map((row, i) => {
          const id = idOf(row, valueField);
          const on = isPicked(selection, id);
          const second = props.describe?.(row);
          return /* @__PURE__ */ jsxs15(
            "li",
            {
              id: optionId(row),
              role: "option",
              "aria-selected": on,
              onMouseEnter: () => setActive(i),
              onClick: () => choose(row),
              className: cn(
                "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                i === active && "bg-muted",
                on && "font-medium"
              ),
              children: [
                /* @__PURE__ */ jsxs15("span", { className: "min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsx17("span", { className: "block truncate", children: String(row[labelField] ?? id) }),
                  second ? /* @__PURE__ */ jsx17("span", { className: "block truncate text-xs text-muted-foreground", children: second }) : null
                ] }),
                /* @__PURE__ */ jsx17(Check, { "aria-hidden": true, className: cn("size-4 shrink-0 text-primary", on ? "opacity-100" : "opacity-0") })
              ]
            },
            id
          );
        })
      }
    ),
    /* @__PURE__ */ jsxs15("div", { className: "flex flex-wrap items-center gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground", children: [
      /* @__PURE__ */ jsx17("span", { className: "tabular-nums", "aria-live": "polite", children: choice(
        total === null ? dq ? "schemastud-frame::messages.picker.results_unknown_matching" : "schemastud-frame::messages.picker.results_unknown_shown" : total > res.rows.length ? dq ? "schemastud-frame::messages.picker.results_partial_matching" : "schemastud-frame::messages.picker.results_partial_shown" : dq ? "schemastud-frame::messages.picker.results_matching" : "schemastud-frame::messages.picker.results_shown",
        total === null || total > res.rows.length ? res.rows.length : total,
        { shownCount: fmt(total === null || total > res.rows.length ? res.rows.length : total), total: total === null ? "" : fmt(total) }
      ) }),
      /* @__PURE__ */ jsxs15(Button, { type: "button", variant: "ghost", size: "sm", className: "ml-auto gap-1.5", onClick: onBrowse, children: [
        /* @__PURE__ */ jsx17(ListFilter, { "aria-hidden": true, className: "size-3.5" }),
        total === null ? t("schemastud-frame::messages.picker.browse") : choice("schemastud-frame::messages.picker.browse_count", total, { shownCount: fmt(total) })
      ] })
    ] })
  ] });
}
function BrowseSheet({ body, open, onOpenChange }) {
  const messages = useFrameMessages();
  const { t } = messages;
  const [draft, setDraft] = useState5(body.selection);
  useEffect4(() => {
    if (open) setDraft(body.selection);
  }, [open]);
  const contentRef = useRef6(null);
  const [count, setCount] = useState5(null);
  const { noun, select } = body;
  return /* @__PURE__ */ jsx17(Sheet, { open, onOpenChange, children: /* @__PURE__ */ jsxs15(
    SheetContent,
    {
      side: "right",
      className: "flex w-full flex-col gap-0 p-0 sm:max-w-3xl",
      onOpenAutoFocus: (e) => {
        e.preventDefault();
        const focus = () => contentRef.current?.querySelector("[data-resource-picker-browse] input")?.focus();
        setTimeout(focus, 120);
      },
      children: [
        /* @__PURE__ */ jsxs15(SheetHeader, { className: "border-b border-border px-4 py-3 sm:px-6", children: [
          /* @__PURE__ */ jsx17(SheetTitle, { children: select === "single" ? t("schemastud-frame::messages.picker.choose_title", { resource: noun[0] }) : t("schemastud-frame::messages.choose_resources", { resources: noun[1] }) }),
          /* @__PURE__ */ jsx17(SheetDescription, { children: t("schemastud-frame::messages.filter_and_sort_with_the_resources_list_s_own_columns_and_facets", { resources: noun[1] }) })
        ] }),
        /* @__PURE__ */ jsx17("div", { ref: contentRef, className: "min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6", children: /* @__PURE__ */ jsx17(PickerScope, { initialSearch: selectionToSearch(draft), fixed: body.props.scope, children: /* @__PURE__ */ jsx17(BrowseBody, { ...body, selection: draft, onChange: setDraft, onCount: setCount }) }) }),
        /* @__PURE__ */ jsxs15(SheetFooter, { className: "flex-row justify-end gap-2 border-t border-border px-4 py-3 sm:px-6", children: [
          /* @__PURE__ */ jsx17(Button, { type: "button", variant: "ghost", onClick: () => onOpenChange(false), children: t("schemastud-frame::messages.cancel") }),
          /* @__PURE__ */ jsx17(
            Button,
            {
              type: "button",
              onClick: () => {
                body.onChange(draft);
                onOpenChange(false);
              },
              children: confirmText(draft, select, noun, count, messages)
            }
          )
        ] })
      ]
    }
  ) });
}
function useWarmLabels(resource, ids, valueField, labelField, labels) {
  const { transport } = useFrameWiring();
  const [, force] = useState5(0);
  const missing = valueField === "id" ? ids.filter((id) => !labels.has(id)).slice(0, 8) : [];
  const key = missing.join(",");
  useEffect4(() => {
    if (missing.length === 0) return;
    let cancelled = false;
    Promise.all(
      missing.map(
        (id) => transport.get(resource, id).then((row) => {
          if (row && row[labelField] != null) labels.set(id, String(row[labelField]));
        }).catch(() => void 0)
      )
    ).then(() => {
      if (!cancelled) force((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [transport, resource, key, labelField]);
}
function CompactPicker(body) {
  const messages = useFrameMessages();
  const { t, number: fmt, choice } = messages;
  const { props, select, selection, onChange, labels, noun } = body;
  const isMobile = useIsMobile2();
  const [open, setOpen] = useState5(Boolean(props.defaultOpen));
  const [browse, setBrowse] = useState5(Boolean(props.defaultBrowseOpen));
  useWarmLabels(props.resource, selection.mode === "ids" ? selection.ids : [], body.valueField, body.labelField, labels);
  const n = selection.mode === "ids" ? selection.ids.length : null;
  const summary = selection.mode === "set" ? selection.exclude.length ? choice("schemastud-frame::messages.picker.set_summary_except", selection.exclude.length, { resource: noun[0], excluded: fmt(selection.exclude.length) }) : t("schemastud-frame::messages.picker.set_summary", { resource: noun[0] }) : n === 0 ? null : n === 1 ? labels.get(selection.ids[0]) ?? selection.ids[0] : choice("schemastud-frame::messages.picker.summary_count", n, { shownCount: fmt(n), one: noun[0], many: noun[1] });
  const placeholder = select === "set" ? t("schemastud-frame::messages.define_a_set_of_resources", { resources: noun[1] }) : select === "single" ? t("schemastud-frame::messages.picker.choose_placeholder", { resource: noun[0] }) : t("schemastud-frame::messages.add_resources", { resources: noun[1] });
  const openBrowse = () => {
    setOpen(false);
    setBrowse(true);
  };
  const valueId = useId9();
  const trigger = /* @__PURE__ */ jsxs15(
    Button,
    {
      id: props.id,
      type: "button",
      variant: "outline",
      disabled: props.disabled,
      "aria-labelledby": props["aria-labelledby"] ? `${props["aria-labelledby"]} ${valueId}` : void 0,
      "aria-haspopup": "dialog",
      className: "w-full min-w-0 justify-between font-normal sm:w-80",
      onClick: select === "set" ? () => setBrowse(true) : isMobile ? () => setOpen(true) : void 0,
      children: [
        /* @__PURE__ */ jsx17("span", { id: valueId, className: cn("min-w-0 truncate", !summary && "text-muted-foreground"), children: summary ?? placeholder }),
        /* @__PURE__ */ jsx17(ChevronsUpDown2, { "aria-hidden": true, className: "size-4 shrink-0 text-muted-foreground" })
      ]
    }
  );
  return /* @__PURE__ */ jsxs15("div", { className: "min-w-0 space-y-2", "data-resource-picker": "records", "data-density": "compact", children: [
    select === "set" ? trigger : isMobile ? (
      // Phone: a popover under the trigger fits ~3 results and pushes "Browse all" off-screen.
      /* @__PURE__ */ jsxs15(Fragment8, { children: [
        trigger,
        /* @__PURE__ */ jsx17(Sheet, { open, onOpenChange: setOpen, children: /* @__PURE__ */ jsxs15(SheetContent, { side: "bottom", className: "flex h-[85dvh] flex-col gap-0 rounded-t-xl p-0", children: [
          /* @__PURE__ */ jsxs15(SheetHeader, { className: "border-b border-border px-4 py-3", children: [
            /* @__PURE__ */ jsx17(SheetTitle, { children: select === "single" ? t("schemastud-frame::messages.picker.choose_title", { resource: noun[0] }) : t("schemastud-frame::messages.picker.add_title", { resources: noun[1] }) }),
            /* @__PURE__ */ jsx17(SheetDescription, { className: "sr-only", children: t("schemastud-frame::messages.search_resources_or_browse_all_with_filters", { resources: noun[1] }) })
          ] }),
          /* @__PURE__ */ jsx17(TypeaheadResults, { body, onPicked: () => setOpen(false), onBrowse: openBrowse })
        ] }) })
      ] })
    ) : /* @__PURE__ */ jsxs15(Popover, { open, onOpenChange: setOpen, children: [
      /* @__PURE__ */ jsx17(PopoverTrigger, { asChild: true, children: trigger }),
      /* @__PURE__ */ jsx17(PopoverContent, { className: "w-[min(26rem,calc(100vw-2rem))] p-0", children: /* @__PURE__ */ jsx17(TypeaheadResults, { body, onPicked: () => setOpen(false), onBrowse: openBrowse, autoFocus: true }) })
    ] }),
    select !== "single" && selection.mode === "ids" && selection.ids.length > 0 ? /* @__PURE__ */ jsx17(Tray, { selection, onChange, labels, select, noun, disabled: props.disabled }) : null,
    /* @__PURE__ */ jsx17(BrowseSheet, { body, open: browse, onOpenChange: setBrowse })
  ] });
}
function ExpandedPicker(body) {
  const messages = useFrameMessages();
  const { t } = messages;
  const { props, select, selection, noun } = body;
  const initial = useMemo4(
    () => selectionToSearch(selection),
    // Seeded once: afterwards the picker's own facets are the source of truth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const empty = isEmptySelection(selection);
  const [count, setCount] = useState5(null);
  return /* @__PURE__ */ jsxs15("div", { className: "min-w-0 space-y-3", "data-resource-picker": "records", "data-density": "expanded", id: props.id, children: [
    /* @__PURE__ */ jsx17(PickerScope, { initialSearch: initial, fixed: props.scope, children: /* @__PURE__ */ jsx17(BrowseBody, { ...body, onCount: setCount }) }),
    props.onConfirm ? /* @__PURE__ */ jsxs15("div", { className: "sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t border-border bg-background/95 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80", children: [
      /* @__PURE__ */ jsx17("span", { className: "mr-auto hidden text-xs text-muted-foreground sm:inline", children: t("schemastud-frame::messages.picks_are_kept_across_pages_filters_and_sorts") }),
      /* @__PURE__ */ jsx17(Button, { type: "button", disabled: empty || props.disabled, onClick: () => props.onConfirm?.(selection), children: confirmText(selection, select, noun, count, messages, props.confirmLabel) })
    ] }) : null
  ] });
}
function ResourceRecordPicker(props) {
  const injection = useFrameInjection();
  const resolved = resolveRecordPlacement(props.placement, {
    ...props.density ? { density: props.density } : {},
    ...props.select ? { select: props.select } : {}
  });
  const manifest = props.manifest ?? injection.manifestFor?.(props.resource);
  const noun = nounFor(props, manifest);
  const [labels] = useState5(() => /* @__PURE__ */ new Map());
  const selection = resolved.select === "set" && props.value.mode === "ids" ? selectAllMatching({}, null) : props.value;
  const body = {
    props,
    select: resolved.select,
    selection,
    onChange: props.onChange,
    labels,
    manifest,
    noun,
    valueField: props.valueField ?? "id",
    labelField: props.labelField ?? "name"
  };
  return resolved.density === "expanded" ? /* @__PURE__ */ jsx17(ExpandedPicker, { ...body }) : /* @__PURE__ */ jsx17(CompactPicker, { ...body });
}

// src/ResourceRefWidget.tsx
import { jsx as jsx18 } from "react/jsx-runtime";
var STUD_RESOURCE_REF_KEYWORD = "x-stud-resource-ref";
var SELECT_MODES = ["single", "multi", "set"];
function readResourceRefConfig(schema) {
  const cfg = schema?.[STUD_RESOURCE_REF_KEYWORD];
  if (cfg == null || typeof cfg !== "object") return void 0;
  const bag = cfg;
  if (typeof bag.resource !== "string") return void 0;
  const multiple = bag.multiple === true;
  const select = SELECT_MODES.includes(bag.select) ? bag.select : multiple ? "multi" : "single";
  return {
    // Wire data: the server emits the key from the same resource set the host's map is generated from, so it is
    // read as a registered key here, once, at the boundary.
    resource: bag.resource,
    value: typeof bag.value === "string" ? bag.value : "id",
    label: typeof bag.label === "string" ? bag.label : "name",
    multiple: select !== "single",
    scope: bag.scope ?? void 0,
    select,
    ...typeof bag.searchFacet === "string" ? { searchFacet: bag.searchFacet } : {}
  };
}
function stringifyScope(scope) {
  const out = {};
  if (!scope) return out;
  for (const [k, v] of Object.entries(scope)) {
    out[k] = String(v);
  }
  return out;
}
function ResourceRefWidget(props) {
  const { t } = useFrameMessages();
  widgetFormContext(props);
  const injection = useOptionalFrameInjection();
  const cfg = useMemo5(() => readResourceRefConfig(props.schema), [props.schema]);
  const scopeKey = JSON.stringify(cfg?.scope ?? {});
  const scope = useMemo5(() => stringifyScope(cfg?.scope), [scopeKey]);
  if (!cfg) return null;
  const select = cfg.select ?? "single";
  if (!injection) {
    const isSet = typeof props.value === "object" && props.value !== null && !Array.isArray(props.value);
    const shown = isSet ? "A dynamic set" : Array.isArray(props.value) ? props.value.join(", ") : props.value == null ? "" : String(props.value);
    return /* @__PURE__ */ jsx18(
      "input",
      {
        id: props.id,
        "data-frame-widget": "resource-ref",
        readOnly: true,
        disabled: true,
        value: shown,
        title: t("schemastud-frame::messages.resource_search_needs_a_frameprovider"),
        className: "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
      }
    );
  }
  return /* @__PURE__ */ jsx18("div", { "data-frame-widget": "resource-ref", className: "min-w-0", children: /* @__PURE__ */ jsx18(
    ResourceRecordPicker,
    {
      id: props.id,
      resource: cfg.resource,
      density: "compact",
      select,
      allowSet: select === "set",
      valueField: cfg.value,
      labelField: cfg.label,
      searchFacet: cfg.searchFacet,
      scope,
      disabled: props.disabled || props.readonly,
      value: selectionFromValue(props.value),
      onChange: (next) => props.onChange(selectionToValue(next, select))
    }
  ) });
}
var ResourcePickerWidget = ResourceRefWidget;
function isResourceRefNode(schema) {
  return schema[STUD_RESOURCE_REF_KEYWORD] != null && schema["x-widget"] == null;
}
function registerResourceRefWidget(registry) {
  registry.registerWidget(isResourceRefNode, ResourceRefWidget);
}

// src/context.tsx
import { jsx as jsx19 } from "react/jsx-runtime";
var FrameContext = createContext2(null);
var installedRegistries = /* @__PURE__ */ new WeakSet();
function registerFrameWidgets(registry) {
  ensureBuiltinWidgets(registry);
}
function ensureBuiltinWidgets(registry) {
  if (!registry || typeof registry !== "object" || typeof registry.registerWidget !== "function") {
    return;
  }
  if (installedRegistries.has(registry)) return;
  registerResourceRefWidget(registry);
  registerColumnKinds(registry);
  installedRegistries.add(registry);
}
function FrameProvider({ value, children }) {
  const hasQueryClient = useContext4(QueryClientContext2) !== void 0;
  const missing = missingWiring(value, hasQueryClient);
  if (missing.length > 0) {
    const message = `@schemastud/frame: <FrameProvider> is missing ${missing.join(", ")}. Mount a kit instead: \`const frame = createFrameKit()\` at module scope, then \`<frame.Provider>\u2026</frame.Provider>\`.`;
    if (missing.length > (hasQueryClient ? 0 : 1)) throw new Error(message);
    if (isDevelopment()) console.error(message);
  }
  useMemo6(() => {
    ensureBuiltinWidgets(value.registry);
    ensureBuiltinWidgets(defaultRegistry);
  }, [value.registry]);
  const facetsValue = useMemo6(
    () => ({
      transport: value.transport,
      primitives: value.primitives,
      useUrlState: value.useUrlState,
      // facets asks with the key its shell was handed, one frame's shells gave it: the host's `can`, typed by
      // its map, is passed on with the key erased (frame-foundation 100).
      can: value.can
    }),
    [value.transport, value.primitives, value.useUrlState, value.can]
  );
  return /* @__PURE__ */ jsx19(FrameContext.Provider, { value, children: /* @__PURE__ */ jsx19(FacetsProvider, { value: facetsValue, children: /* @__PURE__ */ jsx19(WidgetRegistryContext3.Provider, { value: value.registry, children }) }) });
}
function useOptionalFrameInjection() {
  return useContext4(FrameContext);
}
var isDevelopment = () => Boolean(import.meta.env?.DEV);
var REQUIRED_KEYS = ["transport", "primitives", "useUrlState", "registry", "schemaFetcher", "can"];
var MISSING_PROVIDER_MESSAGE = `@schemastud/frame: no frame Provider above this component. Mount a kit: \`const frame = createFrameKit()\` at module scope, then \`<frame.Provider>\u2026</frame.Provider>\`. A raw <FrameProvider value> needs ${REQUIRED_KEYS.join(", ")}, inside a QueryClientProvider.`;
function useFrameInjection() {
  const injection = useContext4(FrameContext);
  if (!injection) throw new Error(MISSING_PROVIDER_MESSAGE);
  return injection;
}
function useFrameWiring() {
  return useFrameInjection();
}
function useOptionalFrameWiring() {
  return useOptionalFrameInjection();
}
function missingWiring(value, hasQueryClient) {
  const missing = REQUIRED_KEYS.filter((key) => value?.[key] == null);
  if (!hasQueryClient) missing.push("a QueryClientProvider");
  return missing;
}

// src/columnKinds.tsx
import { displayLabel as displayLabel4, useRjsfRegistry as useRjsfRegistry5, widgetFormContext as widgetFormContext2, widgetProps as widgetProps5 } from "@schemastud/seam";
import { jsx as jsx20, jsxs as jsxs16 } from "react/jsx-runtime";
var MUTED = "var(--muted-foreground, inherit)";
var MONO = "var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)";
var SIZES = { xs: "0.75rem", sm: "0.875rem", base: "1rem" };
var isEmpty = (value) => value === null || value === void 0 || value === "";
var TextKind = ({ value, options }) => /* @__PURE__ */ jsx20(TextCell, { value, options });
var BadgeKind = ({ value, options }) => /* @__PURE__ */ jsx20(BadgeCell, { value, options });
var BadgesKind = ({ value, options }) => /* @__PURE__ */ jsx20(BadgesCell, { value, options });
var NumberKind = ({ value, options }) => /* @__PURE__ */ jsx20(NumberCell, { value, options });
var DateKind = ({ value, options }) => /* @__PURE__ */ jsx20(DateCell, { value, options });
var LinkKind = ({ value, options, registry }) => /* @__PURE__ */ jsx20(LinkCell, { value, options, row: cellRow(widgetFormContext2({ registry })) });
function cellRow(formContext) {
  const row = formContext.row;
  return row !== null && typeof row === "object" ? row : void 0;
}
var COLUMN_KIND_WIDGETS = {
  text: TextKind,
  badge: BadgeKind,
  badges: BadgesKind,
  number: NumberKind,
  date: DateKind,
  link: LinkKind
};
function registerColumnKinds(registry) {
  for (const [name, widget] of Object.entries(COLUMN_KIND_WIDGETS)) {
    registry.registerWidget(name, widget, void 0, { contexts: ["list-column"] });
  }
}
function registerColumnLinkKind(registry, renderLink) {
  registry.registerWidget("link", LinkKind, { renderLink }, { contexts: ["list-column"] });
}
var EMPTY_ROOT = { type: "object" };
var EMPTY_NODE = {};
function ColumnWidgetCell({
  widget: Widget,
  property,
  rootSchema,
  field,
  header,
  value,
  row,
  options
}) {
  const formContext = useMemo7(() => ({ row }), [row]);
  const registry = useRjsfRegistry5(rootSchema ?? EMPTY_ROOT, formContext);
  const id = useId10();
  return /* @__PURE__ */ jsx20(
    Widget,
    {
      ...widgetProps5({
        registry,
        schema: property ?? EMPTY_NODE,
        value,
        name: field,
        id,
        label: header,
        readonly: true,
        disabled: true,
        options
      })
    }
  );
}
function TextCell({ value, options }) {
  const style = {};
  if (options.mono) style.fontFamily = MONO;
  if (options.weight === "medium") style.fontWeight = 500;
  if (options.tone === "muted") style.color = MUTED;
  if (options.size) style.fontSize = SIZES[options.size];
  if (options.tabular) style.fontVariantNumeric = "tabular-nums";
  if (options.breakAll) style.wordBreak = "break-all";
  if (options.clamp) {
    style.display = "-webkit-box";
    style.WebkitBoxOrient = "vertical";
    style.WebkitLineClamp = options.clamp;
    style.overflow = "hidden";
  }
  if (isEmpty(value)) {
    return /* @__PURE__ */ jsx20(
      Placeholder,
      {
        text: options.placeholder ?? "\u2014",
        italic: options.placeholderStyle === "italic"
      }
    );
  }
  return /* @__PURE__ */ jsx20("span", { "data-frame-cell": "text", style, children: String(value) });
}
function Placeholder({ text, italic }) {
  return /* @__PURE__ */ jsx20(
    "span",
    {
      "data-frame-cell": "placeholder",
      style: { color: MUTED, ...italic ? { fontStyle: "italic" } : {} },
      children: text
    }
  );
}
var LINK_CLASS = "text-primary hover:underline";
function linkTarget(raw) {
  const href = raw.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "").replace(/[\t\n\r]/g, "");
  if (href.startsWith("/")) return { href, siteRelative: !/^\/[/\\]/.test(href) };
  return /^https?:/i.test(href) ? { href, siteRelative: false } : void 0;
}
function LinkCell({ value, options, row }) {
  const text = /* @__PURE__ */ jsx20(TextCell, { value, options });
  const raw = options.hrefKey ? row?.[options.hrefKey] : void 0;
  if (isEmpty(value) || typeof raw !== "string") return text;
  const target = linkTarget(raw);
  if (!target) return text;
  const renderLink = target.siteRelative && typeof options.renderLink === "function" ? options.renderLink : void 0;
  return /* @__PURE__ */ jsx20(
    CardLink,
    {
      href: target.href,
      className: LINK_CLASS,
      options: renderLink ? { renderLink } : void 0,
      marker: { "data-frame-cell": "link" },
      children: text
    }
  );
}
function BadgeCell({ value, options }) {
  const { primitives } = useFrameInjection();
  const Badge2 = primitives.Badge;
  if (isEmpty(value)) {
    return options.placeholder !== void 0 ? /* @__PURE__ */ jsx20(Placeholder, { text: options.placeholder }) : null;
  }
  const key = String(value);
  const label = displayLabel4({ title: options.labels?.[key] }, key, { property: true });
  const variant = options.variants?.[key] ?? options.variant ?? "outline";
  return /* @__PURE__ */ jsx20(
    Badge2,
    {
      "data-frame-cell": "badge",
      variant,
      ...options.mono ? { style: { fontFamily: MONO } } : {},
      children: label
    }
  );
}
function BadgesCell({ value, options }) {
  const { choice, number: fmt } = useFrameMessages();
  const { primitives } = useFrameInjection();
  const Badge2 = primitives.Badge;
  const items = Array.isArray(value) ? value : [];
  if (items.length === 0) {
    return options.placeholder !== void 0 ? /* @__PURE__ */ jsx20(Placeholder, { text: options.placeholder }) : null;
  }
  const limit = options.limit ?? 3;
  const shown = items.slice(0, limit);
  const rest = items.length - shown.length;
  const variant = options.variant ?? "outline";
  return /* @__PURE__ */ jsxs16(
    "div",
    {
      "data-frame-cell": "badges",
      style: { display: "flex", flexWrap: "wrap", gap: "0.25rem", alignItems: "center" },
      children: [
        shown.map((item, index) => {
          const raw = badgeLabel(item, options);
          const text = typeof item === "object" && item !== null ? options.labels?.[raw] ?? raw : displayLabel4({ title: options.labels?.[raw] }, raw, { property: true });
          return /* @__PURE__ */ jsx20(
            Badge2,
            {
              variant: options.variants?.[raw] ?? variant,
              ...options.mono ? { style: { fontFamily: MONO } } : {},
              children: text
            },
            `${raw}-${index}`
          );
        }),
        options.overflow !== false && rest > 0 ? /* @__PURE__ */ jsx20("span", { style: { color: MUTED, fontSize: SIZES.xs }, children: choice("schemastud-frame::messages.column.more", rest, { shownCount: fmt(rest) }) }) : null
      ]
    }
  );
}
function badgeLabel(item, options) {
  if (item === null || item === void 0) return "";
  if (typeof item !== "object") return String(item);
  const record = item;
  const primary = options.labelKey ? record[options.labelKey] : void 0;
  const fallback = options.labelFallbackKey ? record[options.labelFallbackKey] : void 0;
  return String(primary ?? fallback ?? "");
}
function NumberCell({ value, options }) {
  const placeholder = options.placeholder ?? "\u2014";
  if (isEmpty(value)) return /* @__PURE__ */ jsx20(Placeholder, { text: placeholder });
  const n = Number(value);
  if (Number.isNaN(n)) return /* @__PURE__ */ jsx20(Placeholder, { text: placeholder });
  if (n === 0 && options.zeroAsDash) return /* @__PURE__ */ jsx20(Placeholder, { text: placeholder });
  return /* @__PURE__ */ jsx20(
    "span",
    {
      "data-frame-cell": "number",
      style: {
        fontVariantNumeric: "tabular-nums",
        ...options.tone === "muted" ? { color: MUTED } : {}
      },
      children: n
    }
  );
}
function DateCell({ value, options }) {
  const locale = useMessageLocale();
  const placeholder = options.placeholder ?? "\u2014";
  if (isEmpty(value)) return /* @__PURE__ */ jsx20(Placeholder, { text: placeholder });
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    return /* @__PURE__ */ jsx20("span", { "data-frame-cell": "date", children: String(value) });
  }
  return /* @__PURE__ */ jsx20(
    "span",
    {
      "data-frame-cell": "date",
      style: options.tone === "muted" ? { color: MUTED } : void 0,
      children: options.time ? parsed.toLocaleString(locale) : parsed.toLocaleDateString(locale)
    }
  );
}

// src/resolveColumns.tsx
import { UnboundWidget as UnboundWidget5, displayLabel as displayLabel5 } from "@schemastud/seam";
import { jsx as jsx21 } from "react/jsx-runtime";
var isDev = () => Boolean(import.meta.env?.DEV);
var resolveColumns = (resource, schema, hostColumns, manifest, registry) => (
  // Typed by the row at the boundary (frame-foundation 105), as the shells are by the key (ruling 03); the
  // behaviour reads records as `Row`. A host's columns come back as its own, and a manifest-derived column names
  // a field of the same row, so the result is the caller's row type either way.
  resolveRowColumns(resource, schema, hostColumns, manifest, registry)
);
function resolveRowColumns(_resource, _schema, hostColumns, manifest, registry) {
  if (!manifest) return hostColumns;
  const participation = listColumnParticipation(manifest);
  if (isDev()) {
    for (const col of hostColumns) {
      if (!participation.has(col.field)) {
        throw new Error(
          `[frame] resolveColumns: host column "${col.field}" has no list-column participation in the manifest.`
        );
      }
    }
  }
  const hostByField = new Map(hostColumns.map((c) => [c.field, c]));
  const root = _schema;
  const properties = root?.properties ?? {};
  const fields = [...participation.entries()].sort(sortEntries).map(([field]) => field);
  return fields.map((field) => {
    const cm = participation.get(field);
    const host = hostByField.get(field);
    const header = host?.header ?? displayLabel5({ title: cm.label }, field, { property: true });
    const declared = host?.cell ? void 0 : declaredCell(field, cm, properties[field], root, registry, header);
    const enumLabels = host?.cell || declared ? void 0 : host?.enumLabels ?? enumLabelsFor(properties[field], root);
    const column = {
      field,
      header,
      ...host?.sortField ? { sortField: host.sortField } : {},
      ...host?.headerControl ? { headerControl: host.headerControl } : {},
      ...host?.cell ? { cell: host.cell, cellSource: "host" } : {},
      ...declared ? { cell: declared, cellSource: "declared" } : {},
      ...enumLabels ? { enumLabels } : {}
    };
    return column;
  });
}
function enumLabelsFor(property, root) {
  const carrier = property ? enumCarrier(property, root ?? property) : void 0;
  const values = carrier?.enum;
  const names = carrier?.enumNames;
  if (!Array.isArray(values) || !Array.isArray(names) || names.length !== values.length) return void 0;
  const labels = {};
  values.forEach((value, index) => {
    const name = names[index];
    if (["string", "number", "boolean"].includes(typeof value) && typeof name === "string") {
      labels[String(value)] = name;
    }
  });
  return Object.keys(labels).length > 0 ? labels : void 0;
}
function enumCarrier(node, root) {
  const own = resolveLocalRef(node, root);
  if (Array.isArray(own.enum)) return own;
  if (!Array.isArray(own.anyOf)) return void 0;
  for (const branch of own.anyOf) {
    if (!branch || typeof branch !== "object" || branch.type === "null") continue;
    const resolved = resolveLocalRef(branch, root);
    if (Array.isArray(resolved.enum)) return resolved;
  }
  return void 0;
}
function resolveLocalRef(node, root) {
  const ref = node.$ref;
  if (typeof ref !== "string" || !ref.startsWith("#/")) return node;
  let target = root;
  for (const segment of ref.slice(2).split("/")) {
    if (!target || typeof target !== "object") return node;
    target = target[segment];
  }
  return target && typeof target === "object" ? target : node;
}
function declaredCell(field, entry, property, root, registry, header) {
  if (!entry.widget) return void 0;
  const { "x-widget": _formBinding, ...node } = property ?? { type: "string" };
  const resolved = resolveWidgetFor(node, "list-column", entry, void 0, registry);
  if (isWidgetComponent(resolved.widget)) {
    const widget = resolved.widget;
    return (record) => /* @__PURE__ */ jsx21(
      ColumnWidgetCell,
      {
        widget,
        property,
        rootSchema: root,
        field,
        header,
        value: getPath(record, field),
        row: record,
        options: resolved.options
      }
    );
  }
  if (resolved.bound === false && resolved.name !== void 0) {
    const name = resolved.name;
    return () => /* @__PURE__ */ jsx21(UnboundWidget5, { context: "list-column", name, label: header, pointer: `/${field}` });
  }
  return void 0;
}
function listColumnParticipation(manifest) {
  const out = /* @__PURE__ */ new Map();
  for (const [key, byCtx] of Object.entries(manifest.byNode)) {
    if (key === "") continue;
    const cm = byCtx["list-column"];
    if (cm?.participates) out.set(key, cm);
  }
  return out;
}
function sortEntries([, a], [, b]) {
  const av = a.sort ?? Number.POSITIVE_INFINITY;
  const bv = b.sort ?? Number.POSITIVE_INFINITY;
  return av - bv;
}

export {
  useFrameMessages,
  KNOWN_CONTEXTS,
  INHERITS,
  createFrameContexts,
  asLookup,
  lenderFor,
  FRAME_CONTEXT_KEYWORD,
  resolveWidgetFor,
  registerColumnLinkKind,
  resolveColumns,
  SchemaView,
  StatRow,
  FigureCard,
  RecordLine,
  formatRecordTime,
  RecentList,
  NavTile,
  WelcomePanel,
  resolveDashboardCard,
  dashboardRowRenders,
  DashboardCard,
  trendSeries,
  trendSegments,
  forecastBoundary,
  describeTrend,
  TrendCard,
  CARD_WIDGETS,
  registerCardWidgets,
  resourceQueryKey,
  useRowRecord,
  useFormSchema,
  useRowSave,
  useResourceList,
  useResourceRecord,
  useSaveResource,
  useRemoveResource,
  DefaultRowActions,
  DefaultNotFound,
  DefaultPagination,
  DefaultFormBody,
  DefaultToggle,
  DefaultSaveBar,
  DefaultContainer,
  KNOWN_ROW_ACTIONS,
  resolveRowActions,
  RecordActionButtons,
  ActionButton,
  useInlineNotice,
  useListShell,
  useListShellOf,
  ListShell,
  shadcnListSlots,
  KIND_PLACEMENTS,
  RECORD_PLACEMENTS,
  KIND_VARIANT_FOR,
  resolveKindPlacement,
  resolveRecordPlacement,
  EMPTY_SELECTION,
  selectAllMatching,
  isPicked,
  togglePick,
  pageState,
  setPagePicked,
  followFilters,
  isEmptySelection,
  selectionCount,
  selectionToSearch,
  selectionFromValue,
  selectionToValue,
  useListSelection,
  ResourceRecordPicker,
  STUD_RESOURCE_REF_KEYWORD,
  readResourceRefConfig,
  ResourceRefWidget,
  ResourcePickerWidget,
  isResourceRefNode,
  registerResourceRefWidget,
  registerFrameWidgets,
  FrameProvider,
  useFrameInjection,
  useFrameWiring,
  useOptionalFrameWiring
};
//# sourceMappingURL=chunk-OLJ3RL3V.js.map