import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Save, ShieldAlert } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Checkbox from '../../components/ui/Checkbox.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import AdminMenuCatalogue from '../../components/admin/AdminMenuCatalogue.jsx';
import MenuImageManager from '../../components/admin/MenuImageManager.jsx';
import Field from '../../components/ui/Field.jsx';
import Input, { inputClasses } from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { getApiErrorMessage } from '../../lib/api.js';
import { cn } from '../../lib/cn.js';
import { formatDate, formatRwf } from '../../lib/format.js';
import { can, PERMISSIONS } from '../../lib/permissions.js';
import { archiveAdminMenuItem, deleteAdminMenuImage, getAdminMenuCategories, getAdminMenuImageStatus, getAdminMenuItems, getAdminReviewIssues, resolveAdminReviewIssue, restoreAdminMenuItem, setAdminMenuItemAvailability, updateAdminMenuItem, verifyAdminMenuItem } from '../../services/adminApi.js';
import { AdminCard, AdminPageHeader, AdminStatusBadge } from '../../components/admin/ui/index.js';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' }, { value: 'needs-review', label: 'Needs review' }, { value: 'verified', label: 'Verified' }, { value: 'archived', label: 'Archived' }, { value: 'non-orderable', label: 'Unresolved issues' },
];
function prettyLabel(value) { return String(value ?? '').replaceAll('-', ' ').replace(/\b\w/g, (char) => char.toUpperCase()); }
function toDraft(item) {
  return { name: item.name, description: item.description ?? '', price: String(item.price), categorySlug: item.category?.slug ?? '', isAvailable: Boolean(item.isAvailable), isFeatured: Boolean(item.isFeatured), displayOrder: String(item.displayOrder ?? 0), sizeOptions: JSON.stringify(item.sizeOptions ?? [], null, 2), servingOptions: JSON.stringify(item.servingOptions ?? [], null, 2), addonGroups: JSON.stringify(item.addonGroups ?? [], null, 2), image: item.image ?? null, gallery: item.gallery ?? [], note: '' };
}
function parseOptions(text, label) { if (!text.trim()) return []; const parsed = JSON.parse(text); if (!Array.isArray(parsed)) throw new Error(`${label} must be a JSON array`); return parsed; }
function removedPublicIds(before, after) {
  const retained = new Set(after.map((media) => media?.publicId).filter(Boolean));
  return before.map((media) => media?.publicId).filter((id) => Boolean(id) && !retained.has(id));
}
function itemBadges(item) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {item.verified ? <AdminStatusBadge status="verified" label="Verified" /> : <AdminStatusBadge status="pending" label="Unverified" />}
      {item.isArchived ? <AdminStatusBadge status="cancelled" label="Archived" /> : null}
      {!item.image?.url ? <AdminStatusBadge status="pending" label="No photo" /> : null}
      {item.hasUnresolvedBlockingIssues ? <AdminStatusBadge status="failed" label="Unresolved issue" /> : null}
      {!item.isAvailable && !item.isArchived ? <AdminStatusBadge status="neutral" label="Unavailable" /> : null}
    </div>
  );
}

export function AdminMenuReview() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ search: '', category: '', status: '' });
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [issues, setIssues] = useState([]);
  const [imageStatus, setImageStatus] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState(null);
  const [issueNotes, setIssueNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState(null);

  const canEdit = can(user, PERMISSIONS.MENU_ITEMS_UPDATE);
  const canVerify = can(user, PERMISSIONS.MENU_ITEMS_VERIFY);
  const canArchive = can(user, PERMISSIONS.MENU_ITEMS_ARCHIVE);
  const canRestore = can(user, PERMISSIONS.MENU_ITEMS_RESTORE);
  const canManageImages = can(user, PERMISSIONS.MENU_IMAGES_MANAGE);
  const canResolveIssues = can(user, PERMISSIONS.MENU_ISSUES_RESOLVE);
  const canEditFields = canEdit && !busy;
  const canSubmit = (canEdit || canManageImages) && !busy;

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
      const [itemResult, categoryList, issueList, status] = await Promise.all([getAdminMenuItems(params), getAdminMenuCategories(), getAdminReviewIssues(), getAdminMenuImageStatus()]);
      setItems(itemResult.items); setCategories(categoryList); setIssues(issueList); setImageStatus(status);
    } catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const selectedItem = useMemo(() => items.find((item) => item.id === selectedId) ?? null, [items, selectedId]);
  const unresolvedIssues = useMemo(() => issues.filter((issue) => issue.status !== 'resolved'), [issues]);

  function selectItem(item) { setSelectedId(item.id); setDraft(toDraft(item)); setNotice(''); setError(''); }
  function updateDraft(field, value) { setDraft((current) => (current ? { ...current, [field]: value } : current)); }
  function updateDraftMedia(patch) { setDraft((current) => (current ? { ...current, ...patch } : current)); }
  function requestConfirm(config) { setNotice(''); setError(''); setConfirm(config); }
  async function handleConfirm() { if (!confirm) return; try { await confirm.action(); } catch (e) { setError(e.message); } finally { setConfirm(null); } }

  async function handleSave(event) {
    event.preventDefault(); if (!selectedItem || !draft) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const nextImage = draft.image ?? null; const nextGallery = draft.gallery ?? [];
      const payload = {};
      if (canEdit) {
        Object.assign(payload, {
          name: draft.name,
          description: draft.description,
          price: Number(draft.price),
          categorySlug: draft.categorySlug || undefined,
          isAvailable: draft.isAvailable,
          isFeatured: draft.isFeatured,
          displayOrder: Number(draft.displayOrder),
          sizeOptions: parseOptions(draft.sizeOptions, 'sizeOptions'),
          servingOptions: parseOptions(draft.servingOptions, 'servingOptions'),
          addonGroups: parseOptions(draft.addonGroups, 'addonGroups'),
          note: draft.note,
        });
      }
      if (canManageImages) {
        payload.image = nextImage;
        payload.gallery = nextGallery;
      }
      if (Object.keys(payload).length === 0) throw new Error('You do not have permission to update this menu item.');

      const updated = await updateAdminMenuItem(selectedItem.id, payload);
      const stalePublicIds = canManageImages
        ? removedPublicIds([selectedItem.image, ...(selectedItem.gallery ?? [])], [updated.image, ...(updated.gallery ?? [])])
        : [];
      if (stalePublicIds.length) await Promise.allSettled(stalePublicIds.map(deleteAdminMenuImage));
      setDraft(toDraft(updated)); setNotice('Menu item saved. Staff review is still required before publishing.'); await load();
    } catch (saveError) { setError(saveError.message); } finally { setBusy(false); }
  }

  function requestVerification() {
    if (!selectedItem) return;
    requestConfirm({ title: `Verify and publish ${selectedItem.name}?`, description: 'Publishes the item and logs who verified it. Review issues stay open.', confirmLabel: 'Verify & publish', action: async () => { const updated = await verifyAdminMenuItem(selectedItem.id, { note: draft?.note ?? '' }); setDraft(toDraft(updated)); setNotice(`${updated.name} is verified and published.`); await load(); } });
  }
  function requestArchive() {
    if (!selectedItem) return;
    requestConfirm({ title: `Archive ${selectedItem.name}?`, description: 'Archiving removes the item from the public menu and disables ordering. You can restore it later.', confirmLabel: 'Archive item', destructive: true, action: async () => { const updated = await archiveAdminMenuItem(selectedItem.id); setDraft(toDraft(updated)); setNotice(`${updated.name} has been archived.`); await load(); } });
  }
  async function handleRestore() {
    if (!selectedItem) return; setBusy(true); setError('');
    try { const updated = await restoreAdminMenuItem(selectedItem.id); setDraft(toDraft(updated)); setNotice(`${updated.name} has been restored. Verify it before publishing.`); await load(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  function requestResolve(issue) {
    const resolution = (issueNotes[issue.id] ?? '').trim();
    if (!resolution) { setError('Enter a resolution note before resolving this issue.'); return; }
    requestConfirm({ title: `Resolve ${issue.issueId}?`, description: 'Closes the issue, logs the resolution and recalculates blocked items.', confirmLabel: 'Resolve issue', action: async () => { await resolveAdminReviewIssue(issue.id, { status: 'resolved', resolution }); setIssueNotes((c) => ({ ...c, [issue.id]: '' })); setNotice(`${issue.issueId} has been resolved.`); await load(); } });
  }
  async function markInProgress(issue) {
    setBusy(true); setError('');
    try { await resolveAdminReviewIssue(issue.id, { status: 'in-progress', resolution: '' }); setNotice(`${issue.issueId} is marked in progress.`); await load(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function changeAvailability(isAvailable) {
    if (!selectedItem) return; setBusy(true); setError('');
    try { const updated = await setAdminMenuItemAvailability(selectedItem.id, isAvailable); setDraft(toDraft(updated)); setNotice(`${updated.name} availability updated.`); await load(); }
    catch (e) { setError(getApiErrorMessage(e, 'Availability could not be updated.')); } finally { setBusy(false); }
  }

  const inputCls = '!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing';
  const primaryBtn = '!rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none';
  const secondaryBtn = '!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted';

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Menu review"
        description="Review source issues and verify items before publishing. Actions are logged."
        actions={<div className="flex flex-wrap gap-2"><AdminStatusBadge status={unresolvedIssues.length ? 'pending' : 'verified'} label={`${unresolvedIssues.length} unresolved issue${unresolvedIssues.length === 1 ? '' : 's'}`} /><AdminStatusBadge status={imageStatus?.configured ? 'verified' : 'pending'} label={imageStatus?.configured ? 'Photo uploads ready' : 'Photo uploads not configured'} /></div>}
      />

      {error ? <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"><span className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{error}</span><button type="button" onClick={() => setError('')} className="text-xs underline">Dismiss</button></div> : null}
      {notice ? <div role="status" className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"><span className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{notice}</span><button type="button" onClick={() => setNotice('')} className="text-xs underline">Dismiss</button></div> : null}

      <AdminCard>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Search"><Input value={filters.search} onChange={(e) => setFilters((c) => ({ ...c, search: e.target.value }))} placeholder="Name, slug or description" className={inputCls} /></Field>
          <Field label="Category"><Select value={filters.category} onChange={(e) => setFilters((c) => ({ ...c, category: e.target.value }))} className={inputCls}><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}</Select></Field>
          <Field label="Status"><Select value={filters.status} onChange={(e) => setFilters((c) => ({ ...c, status: e.target.value }))} className={inputCls}>{STATUS_FILTERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select></Field>
        </div>
      </AdminCard>

      <AdminMenuCatalogue categories={categories} onChanged={load} />

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <AdminCard className="!p-0 overflow-hidden">
          <div className="border-b border-admin-border px-5 py-4">
            <p className="text-lg font-semibold tracking-tight text-admin-text">Menu items</p>
            <p className="mt-1 text-xs text-admin-subtle">{loading ? 'Loading…' : `${items.length} item${items.length === 1 ? '' : 's'}`}</p>
          </div>
          <div className="max-h-[620px] divide-y divide-admin-border overflow-y-auto">
            {items.map((item) => (
              <button key={item.id} type="button" onClick={() => selectItem(item)} className={cn('block w-full px-5 py-4 text-left transition-colors', selectedId === item.id ? 'bg-admin-accentSoft/40' : 'hover:bg-admin-muted/40')}>
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-semibold text-admin-text">{item.name}</p><p className="mt-1 text-xs text-admin-subtle">{item.category?.name ?? 'Uncategorised'} • {formatRwf(item.price)}</p></div>
                  <span className="text-xs font-medium text-admin-faint">p.{item.sourcePage ?? '—'}</span>
                </div>
                {itemBadges(item)}
              </button>
            ))}
            {!loading && !items.length ? <p className="px-5 py-8 text-sm text-admin-subtle">No items match these filters.</p> : null}
          </div>
        </AdminCard>

        <AdminCard>
          {!selectedItem || !draft ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
              <ShieldAlert className="h-8 w-8 text-admin-faint" aria-hidden="true" />
              <p className="mt-4 text-xl font-semibold tracking-tight text-admin-text">Select a menu item</p>
              <p className="mt-2 max-w-sm text-sm text-admin-subtle">Choose an item to review, edit and publish.</p>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-admin-subtle">{selectedItem.dataSource} • page {selectedItem.sourcePage ?? '—'}</p>
                  <h3 className="mt-1 text-xl font-semibold tracking-tight text-admin-text">{selectedItem.name}</h3>
                  <p className="mt-1 text-xs text-admin-faint">Reference: {selectedItem.slug}</p>
                  {itemBadges(selectedItem)}
                </div>
                <div className="text-right text-xs text-admin-subtle">{selectedItem.verifiedAt ? <p>Verified {formatDate(selectedItem.verifiedAt)}</p> : <p>Not yet verified</p>}<p>Updated {formatDate(selectedItem.updatedAt)}</p></div>
              </div>

              {selectedItem.reviewNote ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-admin-text"><span className="font-semibold">Source note:</span> {selectedItem.reviewNote}</div> : null}

              <p className="rounded-xl border border-admin-border bg-admin-muted/30 px-3 py-2 text-xs text-admin-subtle">
                {canEdit && canManageImages
                  ? 'You can edit menu details and manage images.'
                  : canManageImages
                    ? 'You can manage images only. Menu details are read-only.'
                    : canEdit
                      ? 'You can edit menu details. Image changes are read-only.'
                      : 'You have read-only access to this item.'}
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" required><Input value={draft.name} onChange={(e) => updateDraft('name', e.target.value)} disabled={!canEditFields} className={inputCls} /></Field>
                <Field label="Price (RWF)" required><Input type="number" min="0" step="1" value={draft.price} onChange={(e) => updateDraft('price', e.target.value)} disabled={!canEditFields} className={inputCls} /></Field>
              </div>
              <Field label="Category"><Select value={draft.categorySlug} onChange={(e) => updateDraft('categorySlug', e.target.value)} disabled={!canEditFields} className={inputCls}><option value="">Select a category</option>{categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}</Select></Field>
              <Field label="Description"><textarea rows={3} className={cn(inputClasses, '!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing')} value={draft.description} onChange={(e) => updateDraft('description', e.target.value)} disabled={!canEditFields} /></Field>
              <MenuImageManager itemName={selectedItem.name} image={draft.image} gallery={draft.gallery} canManage={canManageImages} enabled={Boolean(imageStatus?.configured)} disabled={busy} onChange={updateDraftMedia} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Display order"><Input type="number" min="0" step="1" value={draft.displayOrder} onChange={(e) => updateDraft('displayOrder', e.target.value)} disabled={!canEditFields} className={inputCls} /></Field>
                <div className="space-y-3 pt-6"><Checkbox label="Available" description="Availability still requires staff verification." checked={draft.isAvailable} onChange={(e) => updateDraft('isAvailable', e.target.checked)} disabled={!canEditFields} /><Checkbox label="Featured" checked={draft.isFeatured} onChange={(e) => updateDraft('isFeatured', e.target.checked)} disabled={!canEditFields} /></div>
              </div>
              {[['sizeOptions', 'Size options'], ['servingOptions', 'Serving options'], ['addonGroups', 'Add-on groups']].map(([field, label]) => (
                <Field key={field} label={`${label} (JSON)`} hint="Enter options as a JSON array. Invalid entries cannot be saved."><textarea rows={4} spellCheck="false" className={cn(inputClasses, '!rounded-xl !border-admin-border font-mono text-xs focus:!border-admin-accent focus:!ring-admin-accentRing')} value={draft[field]} onChange={(e) => updateDraft(field, e.target.value)} disabled={!canEditFields} /></Field>
              ))}
              <Field label="Review note" hint="Added to the item's source note when you save or publish."><Input value={draft.note} onChange={(e) => updateDraft('note', e.target.value)} placeholder="What did you confirm?" disabled={!canEditFields} className={inputCls} /></Field>
              <div className="flex flex-wrap gap-3 border-t border-admin-border pt-5">
                {(canEdit || canManageImages) ? <Button type="submit" loading={busy} disabled={!canSubmit} className={primaryBtn}><Save className="h-4 w-4" aria-hidden="true" /> Save changes</Button> : null}
                {selectedItem.verified && !selectedItem.isArchived && canArchive ? <Button type="button" variant="secondary" onClick={requestArchive} disabled={busy} className={secondaryBtn}>Archive item</Button> : null}
                {!selectedItem.verified && !selectedItem.isArchived && canVerify ? <Button type="button" onClick={requestVerification} disabled={busy} className={primaryBtn}><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Verify & publish</Button> : null}
                {selectedItem.isArchived && canRestore ? <Button type="button" variant="secondary" onClick={handleRestore} disabled={busy} className={secondaryBtn}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Restore item</Button> : null}
                {canEdit && selectedItem.verified && !selectedItem.isArchived ? <Button type="button" variant="secondary" onClick={() => changeAvailability(!selectedItem.isAvailable)} disabled={busy} className={secondaryBtn}>{selectedItem.isAvailable ? 'Pause availability' : 'Make available'}</Button> : null}
              </div>
            </form>
          )}
        </AdminCard>
      </div>

      <AdminCard className="!p-0 overflow-hidden">
        <div className="border-b border-admin-border px-5 py-4"><p className="text-lg font-semibold tracking-tight text-admin-text">Review issues</p><p className="mt-1 text-xs text-admin-subtle">Source issues. Resolving one updates blocked items.</p></div>
        <div className="divide-y divide-admin-border">
          {issues.map((issue) => (
            <div key={issue.id} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-admin-text">{issue.issueId}</p>
                    <AdminStatusBadge status={issue.status === 'resolved' ? 'verified' : issue.status === 'in-progress' ? 'confirmed' : 'pending'} label={prettyLabel(issue.status)} />
                    {issue.blocking ? <AdminStatusBadge status="failed" label="Blocking" /> : null}
                  </div>
                  <p className="mt-1 text-sm text-admin-text">{issue.issue}</p>
                  <p className="mt-1 text-xs text-admin-subtle">{issue.item} • {issue.sourcePdf} p.{issue.sourcePage}</p>
                  <p className="mt-1 text-xs text-admin-subtle">Affected: {issue.affectedSlugs.length ? issue.affectedSlugs.join(', ') : issue.affectedCategorySlugs.join(', ') || 'none'}</p>
                  {issue.resolution ? <p className="mt-2 text-sm text-emerald-700">Resolved: {issue.resolution}</p> : null}
                </div>
                {canResolveIssues ? (
                  <div className="flex w-full flex-col gap-2 sm:w-72">
                    {issue.status !== 'resolved' ? <Input value={issueNotes[issue.id] ?? ''} onChange={(e) => setIssueNotes((c) => ({ ...c, [issue.id]: e.target.value }))} placeholder="Resolution note" aria-label={`Resolution note for ${issue.issueId}`} className={inputCls} /> : null}
                    <div className="flex flex-wrap gap-2">
                      {issue.status !== 'resolved' ? (<><Button size="sm" onClick={() => requestResolve(issue)} disabled={busy} className={primaryBtn}>Resolve</Button><Button size="sm" variant="secondary" onClick={() => markInProgress(issue)} disabled={busy} className={secondaryBtn}>In progress</Button></>) : <Button size="sm" variant="secondary" onClick={() => markInProgress(issue)} disabled={busy} className={secondaryBtn}>Reopen</Button>}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} onConfirm={handleConfirm} title={confirm?.title ?? ''} description={confirm?.description ?? ''} confirmLabel={confirm?.confirmLabel ?? 'Confirm'} destructive={Boolean(confirm?.destructive)} />
    </div>
  );
}

export default AdminMenuReview;
