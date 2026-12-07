import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ShadcnCell } from '../src/shadcn/list-slots';

afterEach(cleanup);

it('renders the plan name in the generic tenants Plan cell', () => {
    const column = { field: 'commerce.plan', header: 'Plan' };
    const record = { commerce: { plan: { id: 'pro', name: 'Pro' } } };

    render(
        <table>
            <tbody>
                <tr>
                    <td><ShadcnCell column={column} record={record} /></td>
                </tr>
            </tbody>
        </table>,
    );

    expect(screen.getByRole('cell').textContent).toBe('Pro');
});
