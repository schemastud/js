import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ShadcnCell } from '../src/shadcn/list-slots';

afterEach(cleanup);

it.each([
    [{ id: 'pro', name: 'Pro' }, 'Pro'],
    [{ name: 7 }, '7'],
    [{ name: false }, 'false'],
    [{ id: 'pro', title: 'Pro' }, '[object Object]'],
    [{ name: { text: 'Pro' } }, '[object Object]'],
])('renders a scalar plan name in the generic tenants Plan cell (%j)', (plan, expected) => {
    const column = { field: 'commerce.plan', header: 'Plan' };
    const record = { commerce: { plan } };

    render(
        <table>
            <tbody>
                <tr>
                    <td><ShadcnCell column={column} record={record} /></td>
                </tr>
            </tbody>
        </table>,
    );

    expect(screen.getByRole('cell').textContent).toBe(expected);
});
