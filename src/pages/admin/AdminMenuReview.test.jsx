import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const apiMocks = vi.hoisted(() => ({
  getAdminMenuItems: vi.fn(),
  getAdminMenuCategories: vi.fn(),
  getAdminReviewIssues: vi.fn(),
  getAdminMenuImageStatus: vi.fn(),
  updateAdminMenuItem: vi.fn(),
  verifyAdminMenuItem: vi.fn(),
  archiveAdminMenuItem: vi.fn(),
  restoreAdminMenuItem: vi.fn(),
  setAdminMenuItemAvailability: vi.fn(),
  deleteAdminMenuImage: vi.fn(),
  resolveAdminReviewIssue: vi.fn(),
}));

vi.mock('../../services/adminApi.js', () => apiMocks);
vi.mock('../../components/admin/AdminMenuCatalogue.jsx', () => ({ default: () => <div /> }));
vi.mock('../../contexts/AuthContext.jsx', () => ({ useAuth: () => ({ user: globalThis.__TEST_USER__ }) }));

import { AdminMenuReview } from './AdminMenuReview.jsx';
import { PERMISSIONS } from '../../lib/permissions.js';

const item = {
  id: 'item-1',
  name: 'Test Meal',
  slug: 'test-meal',
  description: 'Desc',
  price: 5000,
  category: { name: 'Meals', slug: 'meals' },
  isAvailable: true,
  isFeatured: false,
  isArchived: false,
  verified: true,
  hasUnresolvedBlockingIssues: false,
  image: { url: 'https://images.example.com/original.jpg', publicId: '', alt: 'Original' },
  gallery: [],
  displayOrder: 0,
  sizeOptions: [],
  servingOptions: [],
  addonGroups: [],
  dataSource: 'admin',
  sourcePage: 1,
  reviewNote: '',
  updatedAt: new Date().toISOString(),
};

function setup(overrides = {}) {
  Object.assign(apiMocks, {
    getAdminMenuItems: vi.fn().mockResolvedValue({ items: [item] }),
    getAdminMenuCategories: vi.fn().mockResolvedValue([{ id: 'c1', name: 'Meals', slug: 'meals' }]),
    getAdminReviewIssues: vi.fn().mockResolvedValue([]),
    getAdminMenuImageStatus: vi.fn().mockResolvedValue({ configured: false }),
    updateAdminMenuItem: vi.fn().mockResolvedValue({ ...item, name: 'Edited Meal' }),
    verifyAdminMenuItem: vi.fn(),
    archiveAdminMenuItem: vi.fn(),
    restoreAdminMenuItem: vi.fn(),
    setAdminMenuItemAvailability: vi.fn(),
    deleteAdminMenuImage: vi.fn(),
    resolveAdminReviewIssue: vi.fn(),
  });
  globalThis.__TEST_USER__ = { role: 'staff', permissions: overrides.permissions };
  return render(<AdminMenuReview />);
}

describe('AdminMenuReview permission-aware controls', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('menu editor only: can edit/save menu fields, image controls read-only', async () => {
    setup({ permissions: [PERMISSIONS.MENU_VIEW, PERMISSIONS.MENU_ITEMS_UPDATE] });
    fireEvent.click(await screen.findByText('Test Meal'));

    expect(screen.getByText(/you can edit menu details\. image changes are read-only\./i)).toBeInTheDocument();
    const name = screen.getByLabelText(/^Name/);
    expect(name).toBeEnabled();
    fireEvent.change(name, { target: { value: 'Edited Meal' } });

    expect(screen.getByLabelText('Alt text')).toBeDisabled();
    expect(screen.getByPlaceholderText('https://example.com/photo.webp')).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(apiMocks.updateAdminMenuItem).toHaveBeenCalled());
    const payload = apiMocks.updateAdminMenuItem.mock.calls[0][1];
    expect(payload.name).toBe('Edited Meal');
    expect(payload).not.toHaveProperty('image');
    expect(payload).not.toHaveProperty('gallery');
  });

  it('image manager only: menu fields read-only, can attach image URL and save image-only payload', async () => {
    setup({ permissions: [PERMISSIONS.MENU_VIEW, PERMISSIONS.MENU_IMAGES_MANAGE] });
    fireEvent.click(await screen.findByText('Test Meal'));

    expect(screen.getByText(/you can manage images only\. menu details are read-only\./i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toBeDisabled();
    expect(screen.getByLabelText(/Price \(RWF\)/)).toBeDisabled();
    const categorySelects = screen.getAllByLabelText('Category');
    expect(categorySelects[categorySelects.length - 1]).toBeDisabled();
    expect(screen.getByLabelText('Description')).toBeDisabled();
    expect(screen.getByLabelText('Display order')).toBeDisabled();
    expect(screen.getByLabelText('Review note')).toBeDisabled();

    const urlInput = screen.getByPlaceholderText('https://example.com/photo.webp');
    expect(urlInput).toBeEnabled();
    fireEvent.change(urlInput, { target: { value: 'https://images.example.com/new.jpg' } });
    fireEvent.click(screen.getByRole('button', { name: /apply url/i }));

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(apiMocks.updateAdminMenuItem).toHaveBeenCalled());
    const payload = apiMocks.updateAdminMenuItem.mock.calls[0][1];
    expect(payload.image.url).toBe('https://images.example.com/new.jpg');
    expect(payload).not.toHaveProperty('name');
    expect(payload).not.toHaveProperty('price');
    expect(payload).toHaveProperty('gallery');
  });
});
