import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MenuImageManager } from './MenuImageManager.jsx';

describe('MenuImageManager permissions', () => {
  it('blocks image mutations for users without image-management permission', () => {
    const onChange = vi.fn();
    const { container } = render(
      <MenuImageManager
        itemName="Burger"
        image={{ url: 'https://example.com/burger.jpg', alt: 'Burger', publicId: '' }}
        gallery={[{ url: 'https://example.com/g1.jpg', alt: 'g1', publicId: '' }]}
        canManage={false}
        enabled={true}
        onChange={onChange}
      />,
    );

    expect(screen.getByText(/do not have permission to manage menu images/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Alt text')).toBeDisabled();
    expect(screen.getByPlaceholderText('https://example.com/photo.webp')).toBeDisabled();
    expect(screen.getByRole('button', { name: /apply url/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^remove$/i })).toBeDisabled();
    expect(screen.getByLabelText('Remove gallery image 1')).toBeDisabled();

    const fileInputs = container.querySelectorAll('input[type="file"]');
    fireEvent.change(fileInputs[0], { target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } });
    fireEvent.change(fileInputs[1], { target: { files: [new File(['x'], 'b.png', { type: 'image/png' })] } });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('allows authorized user to attach HTTPS image URL when uploads are not configured', () => {
    const onChange = vi.fn();
    render(
      <MenuImageManager
        itemName="Burger"
        image={{ url: '', alt: '', publicId: '' }}
        gallery={[]}
        canManage={true}
        enabled={false}
        onChange={onChange}
      />,
    );

    expect(screen.getByText(/photo uploads are not configured/i)).toBeInTheDocument();
    const urlInput = screen.getByPlaceholderText('https://example.com/photo.webp');
    expect(urlInput).toBeEnabled();
    fireEvent.change(urlInput, { target: { value: 'https://images.example.com/burger.webp' } });
    fireEvent.click(screen.getByRole('button', { name: /apply url/i }));

    expect(onChange).toHaveBeenCalledWith({
      image: {
        url: 'https://images.example.com/burger.webp',
        publicId: '',
        alt: '',
      },
    });

    // upload controls remain disabled when storage not configured
    const uploadLabel = screen.getByText('Upload').closest('label');
    expect(uploadLabel?.className).toContain('pointer-events-none');
  });

  it('allows authorized image operations and keeps uploads available when configured', () => {
    const onChange = vi.fn();
    render(
      <MenuImageManager
        itemName="Burger"
        image={{ url: 'https://example.com/burger.jpg', alt: 'Burger', publicId: '' }}
        gallery={[{ url: 'https://example.com/g1.jpg', alt: 'g1', publicId: '' }]}
        canManage={true}
        enabled={true}
        onChange={onChange}
      />,
    );

    fireEvent.change(screen.getByLabelText('Alt text'), { target: { value: 'Burger alt' } });
    expect(onChange).toHaveBeenCalledWith({ image: { url: 'https://example.com/burger.jpg', alt: 'Burger alt', publicId: '' } });

    fireEvent.click(screen.getByRole('button', { name: /^remove$/i }));
    expect(onChange).toHaveBeenCalledWith({ image: null });

    fireEvent.click(screen.getByLabelText('Remove gallery image 1'));
    expect(onChange).toHaveBeenCalledWith({ gallery: [] });

    const uploadInput = screen.getByLabelText(/replace upload/i, { selector: 'input' });
    expect(uploadInput).toBeEnabled();
  });
});
