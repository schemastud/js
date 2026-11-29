import {
  cn,
  useUiMessages
} from "./chunk-2PFED2JV.js";

// src/card-board/card-board.tsx
import * as React from "react";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import { ArrowRightLeft, GripVertical } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";
function CardBoard({
  lanes,
  cards,
  getCardKey,
  getCardLane,
  getCardLabel,
  renderCard,
  onMove,
  label,
  className
}) {
  const { t } = useUiMessages();
  const [pending, setPending] = React.useState(/* @__PURE__ */ new Map());
  const [refusals, setRefusals] = React.useState(/* @__PURE__ */ new Map());
  const [announced, setAnnounced] = React.useState("");
  const [dragging, setDragging] = React.useState(null);
  const keepFocus = React.useRef(null);
  const laneName = (key) => {
    const lane = lanes.find((l) => l.key === key);
    return lane?.label ?? (typeof lane?.title === "string" ? lane.title : key);
  };
  const laneOf = (card) => pending.get(getCardKey(card)) ?? getCardLane(card);
  const move = async (card, toLane) => {
    const key = getCardKey(card);
    if (laneOf(card) === toLane || pending.has(key)) return;
    const name = getCardLabel(card);
    const laneLabel = laneName(toLane);
    setPending((m) => new Map(m).set(key, toLane));
    setRefusals((m) => withoutKey(m, key));
    let result;
    try {
      result = await onMove(card, toLane);
    } catch (error) {
      result = { refused: error instanceof Error ? error.message : "" };
    }
    setPending((m) => withoutKey(m, key));
    if (result === false || typeof result === "object" && result !== null) {
      const reason = typeof result === "object" ? result.refused : "";
      const said = reason ? t("schemastud-ui::messages.board.refused", { card: name, lane: laneLabel, reason }) : t("schemastud-ui::messages.board.refused_no_reason", { card: name, lane: laneLabel });
      setRefusals((m) => new Map(m).set(key, said));
      setAnnounced(said);
    } else {
      setAnnounced(t("schemastud-ui::messages.board.moved", { card: name, lane: laneLabel }));
    }
  };
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } })
  );
  const byKey = new Map(cards.map((c) => [getCardKey(c), c]));
  const onDragStart = ({ active }) => {
    keepFocus.current = null;
    setDragging(String(active.id));
  };
  const onDragEnd = ({ active, over }) => {
    setDragging(null);
    const card = byKey.get(String(active.id));
    if (card !== void 0 && over) void move(card, String(over.id));
  };
  const dragged = dragging === null ? void 0 : byKey.get(dragging);
  return /* @__PURE__ */ jsxs("section", { "aria-label": label ?? t("schemastud-ui::messages.board.board"), className: cn("@container min-w-0", className), children: [
    /* @__PURE__ */ jsxs(
      DndContext,
      {
        sensors,
        onDragStart,
        onDragEnd,
        onDragCancel: () => setDragging(null),
        accessibility: { announcements: SILENT, screenReaderInstructions: { draggable: "" } },
        children: [
          /* @__PURE__ */ jsx(
            "div",
            {
              className: cn(
                // By the board's own width (a container query), so a board in a side panel narrows too.
                // Narrow: one lane at a time, scrolled sideways with snapping. Wide: the lanes share the row.
                "-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1",
                "@3xl:mx-0 @3xl:grid @3xl:snap-none @3xl:auto-cols-fr @3xl:grid-flow-col @3xl:overflow-visible @3xl:px-0"
              ),
              children: lanes.map((lane) => {
                const inLane = cards.filter((c) => laneOf(c) === lane.key);
                return /* @__PURE__ */ jsx(Lane, { lane, count: inLane.length, emptyText: t("schemastud-ui::messages.nothing_here_yet"), children: inLane.map((card) => {
                  const key = getCardKey(card);
                  return /* @__PURE__ */ jsx(
                    BoardCard,
                    {
                      id: key,
                      label: getCardLabel(card),
                      lanes: lanes.filter((l) => l.key !== laneOf(card)),
                      laneName,
                      busy: pending.has(key),
                      dragging: dragging === key,
                      refusal: refusals.get(key),
                      keepFocus,
                      onMove: (toLane) => {
                        keepFocus.current = key;
                        void move(card, toLane);
                      },
                      children: renderCard(card)
                    },
                    key
                  );
                }) }, lane.key);
              })
            }
          ),
          /* @__PURE__ */ jsx(DragOverlay, { dropAnimation: null, children: dragged !== void 0 && /* @__PURE__ */ jsx("div", { className: "rounded-lg border bg-card p-3 text-card-foreground shadow-md", children: renderCard(dragged) }) })
        ]
      }
    ),
    /* @__PURE__ */ jsx("p", { role: "status", "aria-live": "polite", "data-card-board-status": "", className: "sr-only", children: announced })
  ] });
}
var SILENT = {
  onDragStart: () => void 0,
  onDragOver: () => void 0,
  onDragEnd: () => void 0,
  onDragCancel: () => void 0
};
function withoutKey(map, key) {
  if (!map.has(key)) return map;
  const next = new Map(map);
  next.delete(key);
  return next;
}
function Lane({
  lane,
  count,
  emptyText,
  children
}) {
  const { setNodeRef, isOver } = useDroppable({ id: lane.key });
  const titleId = React.useId();
  return /* @__PURE__ */ jsxs(
    "section",
    {
      ref: setNodeRef,
      "aria-labelledby": titleId,
      "data-lane": lane.key,
      className: cn(
        "flex w-[85%] max-w-sm min-w-0 shrink-0 snap-start flex-col rounded-lg bg-muted/50 p-2.5 transition-colors",
        "@3xl:w-auto @3xl:max-w-none",
        isOver && "bg-muted ring-2 ring-ring/40"
      ),
      children: [
        /* @__PURE__ */ jsxs("header", { className: "flex items-center gap-2 px-1 pb-2", children: [
          /* @__PURE__ */ jsx("h3", { id: titleId, className: "min-w-0 truncate text-sm font-medium", children: lane.title }),
          /* @__PURE__ */ jsx("span", { className: "ml-auto font-mono text-[11px] tabular-nums text-muted-foreground", children: count })
        ] }),
        count === 0 ? /* @__PURE__ */ jsx("p", { className: "px-1 pb-1 text-xs text-muted-foreground", children: emptyText }) : /* @__PURE__ */ jsx("ul", { className: "flex flex-col gap-2", children })
      ]
    }
  );
}
function BoardCard({
  id,
  label,
  lanes,
  laneName,
  busy,
  dragging,
  refusal,
  keepFocus,
  onMove,
  children
}) {
  const { t } = useUiMessages();
  const { setNodeRef, setActivatorNodeRef, listeners } = useDraggable({ id });
  const [choosing, setChoosing] = React.useState(false);
  const toggle = React.useRef(null);
  const menuId = React.useId();
  const close = (refocus) => {
    setChoosing(false);
    if (refocus) toggle.current?.focus();
  };
  React.useEffect(() => {
    if (keepFocus.current === id) toggle.current?.focus();
  }, [keepFocus, id]);
  return /* @__PURE__ */ jsxs(
    "li",
    {
      ref: setNodeRef,
      "aria-busy": busy || void 0,
      "data-card": id,
      onBlur: (e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && keepFocus.current === id) {
          keepFocus.current = null;
        }
      },
      className: cn(
        "rounded-lg border bg-card p-3 text-card-foreground shadow-xs focus-within:ring-2 focus-within:ring-ring/50",
        dragging && "opacity-40",
        busy && "opacity-70"
      ),
      children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2", children: [
          /* @__PURE__ */ jsx(
            "span",
            {
              ref: setActivatorNodeRef,
              ...listeners,
              "aria-hidden": true,
              className: "-ml-1 mt-0.5 flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground active:cursor-grabbing",
              children: /* @__PURE__ */ jsx(GripVertical, { className: "size-4" })
            }
          ),
          /* @__PURE__ */ jsx("div", { className: "min-w-0 flex-1", children })
        ] }),
        refusal && /* @__PURE__ */ jsx("p", { className: "mt-2 text-xs text-destructive", children: refusal }),
        lanes.length > 0 && /* @__PURE__ */ jsxs("div", { className: "mt-2 border-t pt-2", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              ref: toggle,
              type: "button",
              "aria-expanded": choosing,
              "aria-controls": menuId,
              "aria-disabled": busy || void 0,
              onClick: () => {
                if (!busy) setChoosing((v) => !v);
              },
              className: cn(
                "inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
                focusRing
              ),
              children: [
                /* @__PURE__ */ jsx(ArrowRightLeft, { className: "size-3.5", "aria-hidden": true }),
                t("schemastud-ui::messages.board.move_card", { card: label })
              ]
            }
          ),
          choosing && /* @__PURE__ */ jsx(
            "ul",
            {
              id: menuId,
              className: "mt-1 flex flex-col gap-1",
              onKeyDown: (e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  close(true);
                }
              },
              children: lanes.map((lane) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    close(true);
                    onMove(lane.key);
                  },
                  className: cn(
                    "flex min-h-8 w-full items-center rounded-md px-2 text-left text-xs hover:bg-muted",
                    focusRing
                  ),
                  children: t("schemastud-ui::messages.board.move_to", { lane: laneName(lane.key) })
                }
              ) }, lane.key))
            }
          )
        ] })
      ]
    }
  );
}
export {
  CardBoard
};
//# sourceMappingURL=card-board.js.map