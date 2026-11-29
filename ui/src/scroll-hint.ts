import * as React from 'react';

/**
 * A scroll hint (launch 281): a scroll container fades its own content over 24px at each edge that has more content
 * beyond it, and draws nothing when everything fits. It is a mask, not an overlay, so it needs no colour token, reads
 * in light and dark over any background, and never sits on top of a click target.
 */
export type ScrollHintAxis = 'x' | 'y';
export type ScrollHint = 'start' | 'end' | 'both' | null;

const FADE = '24px';
// A sub-pixel remainder (zoom, fractional layout) is not "more to scroll".
const TOLERANCE = 1;

/** The `mask-image` for a hint along an axis; empty when there is no hint. */
export function scrollHintMask(hint: ScrollHint, axis: ScrollHintAxis): string {
    if (!hint) return '';
    const dir = axis === 'y' ? 'to bottom' : 'to right';
    if (hint === 'end') return `linear-gradient(${dir}, #000 calc(100% - ${FADE}), transparent)`;
    if (hint === 'start') return `linear-gradient(${dir}, transparent, #000 ${FADE})`;

    return `linear-gradient(${dir}, transparent, #000 ${FADE}, #000 calc(100% - ${FADE}), transparent)`;
}

function measure(el: HTMLElement, axis: ScrollHintAxis): ScrollHint {
    const overflow = getComputedStyle(el)[axis === 'y' ? 'overflowY' : 'overflowX'];
    // A container that cannot scroll (the icon-collapsed rail is overflow-hidden) has nothing to hint at.
    if (overflow === 'hidden' || overflow === 'clip') return null;
    const [size, view, pos] =
        axis === 'y' ? [el.scrollHeight, el.clientHeight, el.scrollTop] : [el.scrollWidth, el.clientWidth, el.scrollLeft];
    if (size - view <= TOLERANCE) return null;
    const start = pos > TOLERANCE;
    const end = pos + view < size - TOLERANCE;
    if (start && end) return 'both';
    if (start) return 'start';

    return end ? 'end' : null;
}

function paint(el: HTMLElement, hint: ScrollHint, axis: ScrollHintAxis): void {
    if (!hint) {
        el.removeAttribute('data-scroll-hint');
        el.style.removeProperty('mask-image');
        el.style.removeProperty('-webkit-mask-image');

        return;
    }
    const mask = scrollHintMask(hint, axis);
    el.setAttribute('data-scroll-hint', hint);
    // Inline rather than a utility class, so a consumer's CSS build need not scan this package.
    el.style.setProperty('mask-image', mask);
    el.style.setProperty('-webkit-mask-image', mask);
}

/**
 * Returns a callback ref for a scroll container. The element gets `data-scroll-hint="start|end|both"` (absent when it
 * fits) and the matching inline mask, recomputed on mount, on scroll, and when the element or its children resize.
 */
export function useScrollHint<T extends HTMLElement = HTMLElement>(axis: ScrollHintAxis = 'y'): (node: T | null) => void {
    const cleanup = React.useRef<(() => void) | null>(null);

    return React.useCallback(
        (node: T | null) => {
            cleanup.current?.();
            cleanup.current = null;
            if (!node) return;

            const update = () => paint(node, measure(node, axis), axis);
            node.addEventListener('scroll', update, { passive: true });

            let resize: ResizeObserver | undefined;
            let children: MutationObserver | undefined;
            if (typeof ResizeObserver !== 'undefined') {
                resize = new ResizeObserver(update);
                resize.observe(node);
                Array.from(node.children).forEach((child) => resize!.observe(child));
                if (typeof MutationObserver !== 'undefined') {
                    // A child added later (a group expanding, items loading) is observed too.
                    children = new MutationObserver((records) => {
                        records.forEach((r) => r.addedNodes.forEach((n) => n instanceof Element && resize!.observe(n)));
                        update();
                    });
                    children.observe(node, { childList: true });
                }
            }
            update();

            cleanup.current = () => {
                node.removeEventListener('scroll', update);
                resize?.disconnect();
                children?.disconnect();
                paint(node, null, axis);
            };
        },
        [axis],
    );
}
