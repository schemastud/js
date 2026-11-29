import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createWidgetRegistry } from '@schemastud/seam';
import { FiveRegionEditShell, type FiveRegionEditShellProps } from '../src/FiveRegionEditShell';

// frame-foundation 116: at collapse level 2 the two drawer toggles are spaced, styled buttons a host can name.
// Everything is found by role and aria-controls, never by frame's default copy.

afterEach(cleanup);

function registry() {
    const r = createWidgetRegistry();
    r.registerWidget('editor', () => <div data-testid="canvas-editor" />);
    return r;
}

function renderNarrow(props: Partial<FiveRegionEditShellProps> = {}) {
    const view = render(
        <FiveRegionEditShell schema={{ type: 'object' }} widget="editor" registry={registry()} collapseLevel={2} {...props} />,
    );
    const group = view.getByRole('group', { name: (_, el) => el.getAttribute('data-frame-region') === 'drawer-toggles' });
    const region = (name: 'palette' | 'inspector') =>
        view.container.querySelector<HTMLElement>(`[data-frame-region="${name === 'palette' ? 'palette' : 'inspector-region'}"]`)!;
    const toggle = (name: 'palette' | 'inspector') =>
        within(group).getAllByRole('button').find((b) => b.getAttribute('aria-controls') === region(name).id)!;
    return { ...view, group, region, toggle };
}

describe('FiveRegionEditShell narrow drawer toggles (116)', () => {
    it('controls the two drawer regions from one group', () => {
        const { toggle, region } = renderNarrow();
        expect(toggle('palette')).toBeDefined();
        expect(toggle('inspector')).toBeDefined();
        expect(toggle('palette').getAttribute('aria-controls')).toBe(region('palette').id);
        expect(toggle('inspector').getAttribute('aria-controls')).toBe(region('inspector').id);
    });

    it('spaces the group and gives each toggle chrome from frame tokens', () => {
        const { group, toggle } = renderNarrow();
        expect(group.style.display).toBe('inline-flex');
        expect(group.style.gap).not.toBe('');
        for (const name of ['palette', 'inspector'] as const) {
            const button = toggle(name);
            expect(button.style.border).toContain('var(--stud-line)');
            expect(button.style.padding).not.toBe('');
            expect(button.style.borderRadius).not.toBe('');
        }
    });

    it('puts the group on a row of its own, so the host top bar keeps the full width', () => {
        const hostBar = <div data-testid="host-bar">Opening hours this winter</div>;
        const { group, getByTestId } = renderNarrow({ topBar: hostBar });
        const bar = group.parentElement!;
        expect(bar.getAttribute('data-frame-region')).toBe('top-bar');
        expect(bar.style.flexWrap).toBe('wrap');
        expect(group.style.flexBasis).toBe('100%');
        expect(getByTestId('host-bar').parentElement).toBe(bar);
    });

    it('draws aria-expanded="true" distinctly from the closed state', () => {
        const { toggle } = renderNarrow();
        const closed = toggle('palette').getAttribute('style');
        fireEvent.click(toggle('palette'));
        expect(toggle('palette').getAttribute('aria-expanded')).toBe('true');
        expect(toggle('palette').getAttribute('style')).not.toBe(closed);
        expect(toggle('inspector').getAttribute('aria-expanded')).toBe('false');
        expect(toggle('inspector').getAttribute('style')).toBe(closed);
    });

    it('names each toggle from the host labels, open and closed', () => {
        const { toggle } = renderNarrow({ paletteLabel: 'media library', inspectorLabel: 'details' });
        expect(toggle('palette').textContent).toBe('Open media library');
        expect(toggle('inspector').textContent).toBe('Open details');
        fireEvent.click(toggle('palette'));
        expect(toggle('palette').textContent).toBe('Close media library');
    });

    it('keeps the default names when a label is omitted or empty', () => {
        const { toggle } = renderNarrow({ paletteLabel: '' });
        expect(toggle('palette').textContent).toBe('Open block palette');
        expect(toggle('inspector').textContent).toBe('Open inspector');
    });

    it('names the level-1 palette rail from the same host label', () => {
        const view = render(
            <FiveRegionEditShell schema={{ type: 'object' }} widget="editor" registry={registry()} collapseLevel={1} paletteLabel="media library" />,
        );
        const palette = view.container.querySelector<HTMLElement>('[data-frame-region="palette"]')!;
        const rail = view.getAllByRole('button').find((b) => b.getAttribute('aria-controls') === palette.id)!;
        expect(rail.getAttribute('aria-label')).toBe('Open media library');
    });
});
