import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const authState = vi.hoisted(() => ({
  user: null,
  status: 'loading',
  login: vi.fn(),
}));

vi.mock('../../contexts/AuthContext.jsx', () => ({
  useAuth: () => authState,
}));

import { AdminLogin } from './AdminLogin.jsx';

function renderLogin(initialEntries = ['/admin/login']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<div>ADMIN_HOME</div>} />
        <Route path="/admin/orders" element={<div>ADMIN_ORDERS</div>} />
        <Route path="/" element={<div>SITE_HOME</div>} />
        <Route path="/menu" element={<div>MENU_PAGE</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AdminLogin', () => {
  beforeEach(() => {
    authState.user = null;
    authState.status = 'unauthenticated';
    authState.login = vi.fn();
  });

  it('shows session loading spinner', () => {
    authState.status = 'loading';
    renderLogin();
    expect(screen.getByText('Checking your session')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('redirects authenticated staff to admin', async () => {
    authState.status = 'authenticated';
    authState.user = { role: 'admin' };
    renderLogin();
    expect(await screen.findByText('ADMIN_HOME')).toBeInTheDocument();
  });

  it('redirects authenticated non-staff to site home', async () => {
    authState.status = 'authenticated';
    authState.user = { role: 'customer' };
    renderLogin();
    expect(await screen.findByText('SITE_HOME')).toBeInTheDocument();
  });

  it('validates empty fields and does not submit', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter your email and password.');
    expect(authState.login).not.toHaveBeenCalled();
  });

  it('submits credentials and navigates to original admin destination', async () => {
    authState.login.mockResolvedValue({ role: 'manager' });
    renderLogin([{ pathname: '/admin/login', state: { from: { pathname: '/admin/orders' } } }]);

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: ' staff@fabfoods.com ' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(authState.login).toHaveBeenCalledWith('staff@fabfoods.com', 'secret123'));
    expect(await screen.findByText('ADMIN_ORDERS')).toBeInTheDocument();
  });

  it('shows login error', async () => {
    authState.login.mockRejectedValue(new Error('Invalid credentials'));
    renderLogin();

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'staff@fabfoods.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'bad' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
  });

  it('renders key UI links and hides missing dish image without breaking', async () => {
    renderLogin();
    expect(screen.getByRole('link', { name: /fab foods home/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /back to site/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /our menu/i })).toHaveAttribute('href', '/menu');
    expect(screen.getByRole('heading', { name: /staff sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/get you back to the kitchen/i)).toBeInTheDocument();

    const drink = screen.getByAltText('Mango smoothie');
    fireEvent.error(drink);
    expect(drink.style.display).toBe('none');
  });

  it('uses viewport-fit layout classes without horizontal overflow hooks', () => {
    const { container } = renderLogin();
    const outer = container.firstElementChild;
    expect(outer.className).toContain('min-h-[100svh]');
    expect(outer.className).toContain('overflow-x-hidden');
  });
});
