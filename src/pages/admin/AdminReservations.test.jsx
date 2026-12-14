import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const apiMocks = vi.hoisted(() => ({
  getAdminReservations: vi.fn(),
  getAdminReservation: vi.fn(),
  rescheduleAdminReservation: vi.fn(),
  updateAdminReservationStatus: vi.fn(),
}));

vi.mock('../../services/adminApi.js', () => apiMocks);
vi.mock('../../contexts/AuthContext.jsx', () => ({ useAuth: () => ({ user: { role: 'admin', permissions: ['reservations:view'] } }) }));
vi.mock('../../contexts/ToastContext.jsx', () => ({ useToast: () => ({ addToast: vi.fn() }) }));

import { AdminReservations } from './AdminReservations.jsx';

const base = {
  id: 'r1',
  reference: 'RES-001',
  name: 'Jane',
  phone: '0788',
  email: 'jane@example.com',
  date: '2026-06-10',
  time: '18:00',
  partySize: 2,
  status: 'pending',
  statusLabel: 'Pending',
  statusHistory: [{ status: 'pending', changedAt: '2026-06-01T10:00:00Z', note: 'Created' }],
};

describe('AdminReservations selection history', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('shows selection history when it is the only legacy selection data and formats Kigali timestamps', async () => {
    apiMocks.getAdminReservations.mockResolvedValue({
      reservations: [{ ...base, menuSelections: [], selectionEstimate: null, preparationNotes: '', selectionStatusHistory: [] }],
    });
    apiMocks.getAdminReservation.mockResolvedValue({
      ...base,
      menuSelections: [],
      selectionEstimate: null,
      preparationNotes: '',
      selectionStatusHistory: [
        { status: 'submitted', changedAt: '2026-06-01T10:00:00Z', note: 'Guest picked dishes' },
      ],
    });

    render(
      <MemoryRouter initialEntries={['/admin/reservations']}>
        <Routes><Route path="/admin/reservations" element={<AdminReservations />} /></Routes>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByText('2026-06-10 at 18:00'));

    expect(await screen.findByText('Selection history')).toBeInTheDocument();
    expect(screen.getByText(/submitted ·/i)).toBeInTheDocument();
    expect(screen.getByText(/Guest picked dishes/)).toBeInTheDocument();
    expect(screen.getByText(/submitted · .*12:00:00/)).toBeInTheDocument();
  });
});
