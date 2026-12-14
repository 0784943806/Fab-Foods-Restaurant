import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import usePageMeta from './usePageMeta.js';
import { SITE } from '../lib/site.js';

function MetaHarness() {
  const [title, setTitle] = useState('Menu');
  usePageMeta({ title, description: 'Menu description' });
  return <button type="button" onClick={() => setTitle('Reservations')}>change</button>;
}

describe('usePageMeta', () => {
  it('sets and updates document.title', async () => {
    document.title = 'stale title';
    render(<MetaHarness />);

    expect(document.title).toBe(`Menu — ${SITE.name}`);
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Menu description');

    fireEvent.click(screen.getByRole('button', { name: 'change' }));
    expect(await screen.findByRole('button', { name: 'change' })).toBeInTheDocument();
    expect(document.title).toBe(`Reservations — ${SITE.name}`);
  });
});
