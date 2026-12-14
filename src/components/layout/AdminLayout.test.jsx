import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: { name: 'Admin User', email: 'admin@example.com', role: 'admin', permissions: [] },
    logout: vi.fn(),
  }),
}));
vi.mock('../../contexts/ToastContext.jsx', () => ({ useToast: () => ({ addToast: vi.fn() }) }));

import AdminLayout from './AdminLayout.jsx';

describe('AdminLayout navigation', () => {
  it('shows Back to site in desktop and mobile navigation', async () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<div>Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const desktopLink = screen.getByRole('link', { name: 'Back to site' });
    expect(desktopLink).toHaveAttribute('href', '/');

    fireEvent.click(screen.getByRole('button', { name: 'Open admin menu' }));
    const links = await screen.findAllByRole('link', { name: 'Back to site' });
    expect(links.length).toBeGreaterThanOrEqual(2);
    links.forEach((link) => expect(link).toHaveAttribute('href', '/'));
  });
});
