import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as React from 'react';
import { SidebarContent, scrollHintMask, useScrollHint, type ScrollHintAxis } from '../src/index';

afterEach(cleanup);

/**
 * Launch 281: a scroll container shows a masked fade at each edge with more content beyond it, and only then. jsdom
 * has no layout, so each case stubs the element's scroll geometry and fires `scroll`, the event the hook listens to.
 */
function geometry(
    el: HTMLElement,
    g: { scroll: number; client: number; offset: number },
    axis: ScrollHintAxis = 'y',
): void {
    const [size, view, pos] =
        axis === 'y' ? ['scrollHeight', 'clientHeight', 'scrollTop'] : ['scrollWidth', 'clientWidth', 'scrollLeft'];
    Object.defineProperty(el, size, { configurable: true, value: g.scroll });
    Object.defineProperty(el, view, { configurable: true, value: g.client });
    Object.defineProperty(el, pos, { configurable: true, writable: true, value: g.offset });
    act(() => {
        fireEvent.scroll(el);
    });
}

function Probe({ axis, style }: { axis?: ScrollHintAxis; style?: React.CSSProperties }) {
    const ref = useScrollHint<HTMLDivElement>(axis);

    return <div data-testid="probe" ref={ref} style={style} />;
}

describe('[281] useScrollHint', () => {
    it('draws nothing when the content fits', () => {
        render(<Probe />);
        const el = screen.getByTestId('probe');
        geometry(el, { scroll: 300, client: 300, offset: 0 });
        expect(el.hasAttribute('data-scroll-hint')).toBe(false);
    });

    it('hints the end while there is more below, both once scrolled into the middle, and the start at the bottom', () => {
        render(<Probe />);
        const el = screen.getByTestId('probe');
        geometry(el, { scroll: 900, client: 300, offset: 0 });
        expect(el.getAttribute('data-scroll-hint')).toBe('end');
        geometry(el, { scroll: 900, client: 300, offset: 200 });
        expect(el.getAttribute('data-scroll-hint')).toBe('both');
        geometry(el, { scroll: 900, client: 300, offset: 600 });
        expect(el.getAttribute('data-scroll-hint')).toBe('start');
    });

    it('treats a sub-pixel remainder as the end (1px tolerance)', () => {
        render(<Probe />);
        const el = screen.getByTestId('probe');
        geometry(el, { scroll: 900, client: 300, offset: 599.5 });
        expect(el.getAttribute('data-scroll-hint')).toBe('start');
    });

    it('draws nothing on a container that cannot scroll (overflow hidden, as the icon-collapsed rail is)', () => {
        // The longhand, as a browser computes it from the rail's `overflow-hidden`; jsdom does not expand the shorthand.
        render(<Probe style={{ overflowY: 'hidden' }} />);
        const el = screen.getByTestId('probe');
        geometry(el, { scroll: 900, client: 300, offset: 0 });
        expect(el.hasAttribute('data-scroll-hint')).toBe(false);
    });

    it('reads the x axis for a tab strip', () => {
        render(<Probe axis="x" />);
        const el = screen.getByTestId('probe');
        geometry(el, { scroll: 1200, client: 400, offset: 0 }, 'x');
        expect(el.getAttribute('data-scroll-hint')).toBe('end');
    });

    it('drops the hint when the overflow goes away', () => {
        render(<Probe />);
        const el = screen.getByTestId('probe');
        geometry(el, { scroll: 900, client: 300, offset: 0 });
        geometry(el, { scroll: 300, client: 300, offset: 0 });
        expect(el.hasAttribute('data-scroll-hint')).toBe(false);
    });
});

describe('[281] scrollHintMask', () => {
    it('fades 24px at each hinted edge, along the axis, and is empty with no hint', () => {
        expect(scrollHintMask(null, 'y')).toBe('');
        expect(scrollHintMask('end', 'y')).toBe('linear-gradient(to bottom, #000 calc(100% - 24px), transparent)');
        expect(scrollHintMask('start', 'y')).toBe('linear-gradient(to bottom, transparent, #000 24px)');
        expect(scrollHintMask('both', 'x')).toBe(
            'linear-gradient(to right, transparent, #000 24px, #000 calc(100% - 24px), transparent)',
        );
    });
});

describe('[281] SidebarContent', () => {
    it('carries the scroll hint, so a rail cut at 720px says there is more', () => {
        render(<SidebarContent data-testid="rail" />);
        const el = screen.getByTestId('rail');
        geometry(el, { scroll: 900, client: 560, offset: 0 });
        expect(el.getAttribute('data-scroll-hint')).toBe('end');
    });

    it('still forwards a caller ref', () => {
        const ref = React.createRef<HTMLDivElement>();
        render(<SidebarContent data-testid="rail" ref={ref} />);
        expect(ref.current).toBe(screen.getByTestId('rail'));
    });
});
