import * as React from 'react';

/**
 * A generic card board (owner-review-20261112 ticket 46): lanes of cards, which a pointer can drag and a keyboard can
 * move through a visible "Move" control on every card. Both paths call the one `onMove(card, toLane)`, which may refuse;
 * a refused card goes back to its lane and the board says why, on the card and through a polite live region.
 *
 * The board holds no workflow, schema or record type: the caller passes lanes, cards and how to read and render a card.
 * The caller owns `cards`. While a move is pending the card shows in its target lane; once `onMove` settles the board
 * shows `cards` again, so an accepted move sticks only when the caller moves the card in `cards`.
 *
 * Drag comes from `@dnd-kit/core`, an optional peer of this package, which is why the board ships from its own subpath
 * (`@schemastud/ui/card-board`) and never from the root entry. Below 48rem of its own width (a container query) the
 * board scrolls its lanes sideways one at a time.
 */
interface CardBoardLane {
    /** Unique among the lanes; `onMove` receives it. */
    key: string;
    title: React.ReactNode;
    /** The lane's name as plain text, for the move control and announcements; the key by default. */
    label?: string;
}
/**
 * What `onMove` returns. Nothing or `true` accepts; `false` refuses without a reason; `{ refused }` refuses and says
 * why. A rejected promise refuses, with the error's message as the reason.
 */
type CardMoveResult = void | boolean | {
    refused: string;
};
interface CardBoardProps<C> {
    lanes: readonly CardBoardLane[];
    cards: readonly C[];
    getCardKey: (card: C) => string;
    getCardLane: (card: C) => string;
    /** The card's name as plain text, for its controls and announcements. */
    getCardLabel: (card: C) => string;
    renderCard: (card: C) => React.ReactNode;
    onMove: (card: C, toLane: string) => CardMoveResult | Promise<CardMoveResult>;
    /** The accessible name of the board. */
    label?: string;
    className?: string;
}
declare function CardBoard<C>({ lanes, cards, getCardKey, getCardLane, getCardLabel, renderCard, onMove, label, className, }: CardBoardProps<C>): React.JSX.Element;

export { CardBoard, type CardBoardLane, type CardBoardProps, type CardMoveResult };
