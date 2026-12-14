import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { getMenuMetaMock, getMenuItemsMock } = vi.hoisted(() => ({
  getMenuMetaMock: vi.fn(),
  getMenuItemsMock: vi.fn(),
}));

vi.mock('../../services/publicApi.js', () => ({
  getMenuMeta: getMenuMetaMock,
  getMenuItems: getMenuItemsMock,
}));

import HomePage from './HomePage.jsx';

describe('HomePage hero categories', () => {
  beforeEach(() => {
    getMenuMetaMock.mockReset();
    getMenuItemsMock.mockReset();
    getMenuMetaMock.mockResolvedValue({ categories: [] });
    getMenuItemsMock.mockResolvedValue({ items: [] });
    window.matchMedia = vi.fn().mockImplementation(() => ({
      matches: false,
      media: '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('updates the displayed image when a category is clicked and keeps rotation synchronized', async () => {
    vi.useFakeTimers();
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    // flush async effects (menu/meta promises)
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    const dessertButton = screen.getByRole('button', { name: /Dessert/i });
    expect(screen.getByAltText('Dishes plate').getAttribute('src')).toContain('/images/menu/whole-grilled-chicken.webp');

    fireEvent.click(dessertButton);

    expect(screen.getByRole('button', { name: /Dessert/i }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByAltText('Dessert plate').getAttribute('src')).toContain('/images/menu/cake-of-the-day.webp');

    await act(async () => {
      vi.advanceTimersByTime(7000);
    });

    expect(screen.getByRole('button', { name: /Drinks/i }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByAltText('Drinks plate').getAttribute('src')).toContain('/images/menu/cafe-latte.webp');
  });
});
