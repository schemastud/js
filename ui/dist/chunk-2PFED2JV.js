// src/cn.ts
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// messages.default.json
var messages_default_default = {
  version: 1,
  package: "@schemastud/ui",
  sourceLocale: "en",
  namespace: "schemastud-ui",
  sharesWith: null,
  messages: {
    "schemastud-ui::messages.nothing_here_yet": "Nothing here yet.",
    "schemastud-ui::messages.page_page_of_lastpage": "Page :page of :lastPage",
    "schemastud-ui::messages.sort": "Sort",
    "schemastud-ui::messages.open": "Open",
    "schemastud-ui::messages.click_to_sort_shift_click_to_add_a_secondary_sort": "Click to sort; shift-click to add a secondary sort",
    "schemastud-ui::messages.sorted_value": ", sorted :value",
    "schemastud-ui::messages.close": "Close",
    "schemastud-ui::messages.cancel": "Cancel",
    "schemastud-ui::messages.close_panel": "Close panel",
    "schemastud-ui::messages.sidebar": "Sidebar",
    "schemastud-ui::messages.displays_the_mobile_sidebar": "Displays the mobile sidebar.",
    "schemastud-ui::messages.toggle_sidebar": "Toggle sidebar",
    "schemastud-ui::messages.save": "Save",
    "schemastud-ui::messages.saving": "Saving\u2026",
    "schemastud-ui::messages.descending": "descending",
    "schemastud-ui::messages.ascending": "ascending",
    "schemastud-ui::messages.money.pricing_unknown": "Pricing unknown",
    "schemastud-ui::messages.money.not_priced": "Not priced",
    "schemastud-ui::messages.money.free": "Free",
    "schemastud-ui::messages.money.replayed": ":amount \xB7 replayed",
    "schemastud-ui::messages.money.less_than": "less than :amount",
    "schemastud-ui::messages.money.greater_than": "greater than :amount",
    "schemastud-ui::messages.money.less_than_replayed": "less than :amount \xB7 replayed",
    "schemastud-ui::messages.money.greater_than_replayed": "greater than :amount \xB7 replayed",
    "schemastud-ui::messages.board.board": "Board",
    "schemastud-ui::messages.board.move_card": "Move :card",
    "schemastud-ui::messages.board.move_to": "Move to :lane",
    "schemastud-ui::messages.board.moved": ":card moved to :lane.",
    "schemastud-ui::messages.board.refused": ":card was not moved to :lane: :reason",
    "schemastud-ui::messages.board.refused_no_reason": ":card was not moved to :lane."
  }
};

// src/messages.ts
import { useMessages } from "@schemastud/messages/react";
var useUiMessages = () => useMessages(messages_default_default.messages);

export {
  cn,
  messages_default_default,
  useUiMessages
};
//# sourceMappingURL=chunk-2PFED2JV.js.map