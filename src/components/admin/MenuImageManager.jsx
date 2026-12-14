import { useState } from 'react';
import { AlertTriangle, ImagePlus, Link2, Trash2 } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Input from '../ui/Input.jsx';
import ResolvedImage from '../public/MenuImage.jsx';
import { HERO_IMAGE } from '../../lib/imagery.js';
import { getAdminMenuUploadSignature, uploadAdminMenuImage } from '../../services/adminApi.js';

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;
const isHttpsUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:';
  } catch {
    return false;
  }
};

export function MenuImageManager({ itemName, image, gallery = [], onChange, canManage = false, enabled = false, disabled = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [urlDraft, setUrlDraft] = useState('');
  const hasImage = Boolean(image?.url);
  const canManageImages = Boolean(canManage);
  const uploadsConfigured = Boolean(enabled);
  const canEditMedia = canManageImages && !disabled && !busy;
  const canUpload = canManageImages && uploadsConfigured && !disabled && !busy;

  async function handleUpload(event, index) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!(canManageImages && uploadsConfigured) || disabled || busy) { setError('Photo uploads are not available.'); return; }
    setError('');
    if (!ACCEPTED_TYPES.has(file.type)) { setError('Choose a JPEG, PNG or WebP image.'); return; }
    if (file.size > MAX_BYTES) { setError('Images must be 5 MB or smaller.'); return; }
    setBusy(true);
    try {
      const signature = await getAdminMenuUploadSignature();
      const uploaded = await uploadAdminMenuImage(file, signature);
      if (index === undefined) onChange({ image: uploaded });
      else { const nextGallery = [...gallery]; nextGallery[index] = uploaded; onChange({ gallery: nextGallery }); }
    } catch (uploadError) { setError(uploadError.message); } finally { setBusy(false); }
  }

  function handleRemove(index) {
    if (!canManageImages || disabled || busy) { setError('You do not have permission to manage menu images.'); return; }
    if (index === undefined) { onChange({ image: null }); setUrlDraft(''); return; }
    onChange({ gallery: gallery.filter((_, position) => position !== index) });
  }

  function applyImageUrl() {
    if (!canManageImages || disabled || busy) { setError('You do not have permission to manage menu images.'); return; }
    const url = urlDraft.trim();
    if (!url) { setError('Enter an HTTPS image URL.'); return; }
    if (!isHttpsUrl(url)) { setError('Image URL must be a valid HTTPS URL.'); return; }
    setError('');
    onChange({
      image: {
        ...(image ?? {}),
        url,
        publicId: '',
        alt: image?.alt ?? (itemName ? `Photo for ${itemName}` : ''),
      },
    });
    setUrlDraft('');
  }

  function handleAltChange(value) {
    if (!canManageImages || disabled || busy || !hasImage) return;
    onChange({ image: { ...(image ?? {}), alt: value } });
  }

  const secondaryBtn = '!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted';
  const inputCls = '!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing';

  return (
    <div className="space-y-4 rounded-xl border border-admin-border bg-admin-muted/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-lg font-semibold tracking-tight text-admin-text">Photographs</p><p className="mt-1 text-xs text-admin-subtle">Upload a photo or attach an HTTPS image URL, then save the item.</p></div>
        <Badge variant={hasImage ? 'success' : 'warning'} dot>{hasImage ? 'Primary photo set' : 'Photo missing'}</Badge>
      </div>

      {!canManageImages ? <p className="rounded-lg border border-admin-border bg-white px-3 py-2 text-xs text-admin-text">You can view images, but you do not have permission to manage menu images.</p> : null}
      {canManageImages && !uploadsConfigured ? <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-admin-text">Photo uploads are not configured. You can still attach or replace the primary image using an HTTPS URL, then save the item.</p> : null}
      {error ? <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />{error}</p> : null}

      <div className="flex flex-col gap-4 sm:flex-row">
        <ResolvedImage src={image?.url} fallback={HERO_IMAGE} alt={image?.alt || (itemName ? `Photo for ${itemName}` : 'Menu item photo')} className="h-32 w-full rounded-xl object-cover sm:w-44" />
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-admin-subtle">Primary image</p>
            <p className="break-all text-xs text-admin-subtle">{image?.publicId ? 'Managed Cloudinary photo' : hasImage ? (String(image?.url || '').startsWith('/images/menu/') ? 'Local menu asset' : 'External image URL') : 'No image attached'}</p>
          </div>
          <Field label="Alt text"><Input value={image?.alt ?? ''} onChange={(e) => handleAltChange(e.target.value)} placeholder={`Photo for ${itemName ?? 'dish'}`} disabled={!canEditMedia || !hasImage} className={inputCls} /></Field>
          <Field label="Image URL (HTTPS)" hint="Use this when upload storage is unavailable. Save the item after applying the URL.">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} placeholder="https://example.com/photo.webp" disabled={!canEditMedia} className={inputCls} />
              <Button type="button" size="sm" variant="secondary" onClick={applyImageUrl} disabled={!canEditMedia} className={secondaryBtn}><Link2 className="h-4 w-4" aria-hidden="true" /> Apply URL</Button>
            </div>
          </Field>
          <div className="flex flex-wrap gap-2">
            <label className={'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-admin-border bg-white px-4 text-sm font-semibold text-admin-text transition-colors hover:bg-admin-muted ' + (!canUpload ? 'pointer-events-none opacity-50' : '')}>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => handleUpload(e)} disabled={!canUpload} />
              <ImagePlus className="h-4 w-4" aria-hidden="true" /> {hasImage ? 'Replace upload' : 'Upload'}
            </label>
            {hasImage ? <Button size="sm" variant="secondary" onClick={() => handleRemove()} disabled={!canEditMedia} className={secondaryBtn}><Trash2 className="h-4 w-4" aria-hidden="true" /> Remove</Button> : null}
          </div>
        </div>
      </div>

      <div className="border-t border-admin-border pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-admin-text">Gallery <span className="font-normal text-admin-subtle">({gallery.length}/5)</span></p>
          <label className={'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-admin-border bg-white px-4 text-sm font-semibold text-admin-text transition-colors hover:bg-admin-muted ' + (!canUpload || gallery.length >= 5 ? 'pointer-events-none opacity-50' : '')}>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => handleUpload(e, gallery.length)} disabled={!canUpload || gallery.length >= 5} />
            <ImagePlus className="h-4 w-4" aria-hidden="true" /> Add image
          </label>
        </div>
        {gallery.length ? (
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {gallery.map((entry, index) => (
              <div key={`${entry.publicId || entry.url}-${index}`} className="group relative">
                <ResolvedImage src={entry.url} fallback={HERO_IMAGE} alt={entry.alt || `${itemName ?? 'Dish'} gallery image ${index + 1}`} className="aspect-square w-full rounded-lg object-cover" />
                <button type="button" onClick={() => handleRemove(index)} aria-label={`Remove gallery image ${index + 1}`} className="absolute right-1 top-1 rounded-full bg-admin-text/75 p-1 text-white transition-opacity focus:opacity-100 group-hover:opacity-100 sm:opacity-0" disabled={!canEditMedia}><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-xs text-admin-subtle">No gallery images attached. Gallery uploads require configured photo storage.</p>}
      </div>
    </div>
  );
}

export default MenuImageManager;
