import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Checkbox from '../../components/ui/Checkbox.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { getApiErrorMessage } from '../../lib/api.js';
import { can, PERMISSIONS } from '../../lib/permissions.js';
import { getAdminSettings, updateAdminSettings } from '../../services/adminApi.js';
import { AdminCard, AdminPageHeader, AdminStatusBadge } from '../../components/admin/ui/index.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PAYMENT_METHODS = [
  { value: 'pay_at_restaurant', label: 'Pay at the restaurant', online: false },
  { value: 'cash_on_delivery', label: 'Cash on delivery', online: false },
  { value: 'mobile_money', label: 'Mobile money', online: true },
  { value: 'bank_card', label: 'Bank card', online: true },
];

function emptyZone() { return { name: '', areasText: '', fee: '0', minOrder: '0', etaMinutes: '', isActive: false, isVerified: false }; }
function normalizeHours(hours) {
  return DAYS.map((day, index) => {
    const existing = hours.find((entry) => entry.day === index);
    return { day: index, label: day, isClosed: existing?.isClosed ?? true, open: existing?.open ?? '09:00', close: existing?.close ?? '22:00' };
  });
}
function normalizeDraft(settings) {
  return {
    contact: { phone: settings.contact?.phone ?? '', email: settings.contact?.email ?? '', address: settings.contact?.address ?? '', whatsapp: settings.contact?.whatsapp ?? '' },
    hours: normalizeHours(settings.hours ?? []),
    fulfillment: {
      pickupEnabled: settings.fulfillment?.pickupEnabled ?? true,
      deliveryEnabled: settings.fulfillment?.deliveryEnabled ?? false,
      orderingPaused: settings.fulfillment?.orderingPaused ?? false,
      pickupEtaMinutes: settings.fulfillment?.pickupEtaMinutes === null ? '' : String(settings.fulfillment?.pickupEtaMinutes ?? ''),
      minOrder: String(settings.fulfillment?.minOrder ?? 0),
      deliveryZones: (settings.fulfillment?.deliveryZones ?? []).map((zone) => ({ name: zone.name, areasText: (zone.areas ?? []).join(', '), fee: String(zone.fee ?? 0), minOrder: String(zone.minOrder ?? 0), etaMinutes: zone.etaMinutes === null ? '' : String(zone.etaMinutes ?? ''), isActive: Boolean(zone.isActive), isVerified: Boolean(zone.isVerified) })),
    },
    reservations: { enabled: settings.reservations?.enabled ?? true, maxPartySize: String(settings.reservations?.maxPartySize ?? 20), maxDaysAhead: String(settings.reservations?.maxDaysAhead ?? 90), policyText: settings.reservations?.policyText ?? '' },
    payments: { currency: settings.payments?.currency ?? 'RWF', acceptedMethods: settings.payments?.acceptedMethods ?? [], enabledMethods: settings.payments?.enabledMethods ?? [], onlineEnabled: settings.payments?.onlineEnabled ?? false },
    verification: { contactApproved: settings.verification?.contactApproved ?? false, hoursApproved: settings.verification?.hoursApproved ?? false, deliveryApproved: settings.verification?.deliveryApproved ?? false, paymentsApproved: settings.verification?.paymentsApproved ?? false },
  };
}

export function AdminSettings() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [draft, setDraft] = useState(null);
  const [onlineReady, setOnlineReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const canUpdate = can(user, PERMISSIONS.SETTINGS_UPDATE);
  const canSensitive = can(user, PERMISSIONS.SETTINGS_SENSITIVE_UPDATE);
  const canApprove = can(user, PERMISSIONS.SETTINGS_VERIFICATION_APPROVE);

  useEffect(() => {
    let active = true;
    getAdminSettings()
      .then((result) => { if (!active) return; setDraft(normalizeDraft(result.settings)); setOnlineReady(Boolean(result.publicSettings?.payments?.onlineEnabled)); })
      .catch((loadError) => { if (active) setError(getApiErrorMessage(loadError, 'Settings could not be loaded.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function patchSection(section, patch) { setDraft((current) => ({ ...current, [section]: { ...current[section], ...patch } })); }
  function patchHour(index, patch) { setDraft((current) => ({ ...current, hours: current.hours.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)) })); }
  function patchZone(index, patch) { setDraft((current) => ({ ...current, fulfillment: { ...current.fulfillment, deliveryZones: current.fulfillment.deliveryZones.map((zone, i) => (i === index ? { ...zone, ...patch } : zone)) } })); }
  function addZone() { setDraft((current) => ({ ...current, fulfillment: { ...current.fulfillment, deliveryZones: [...current.fulfillment.deliveryZones, emptyZone()] } })); }
  function removeZone(index) { setDraft((current) => ({ ...current, fulfillment: { ...current.fulfillment, deliveryZones: current.fulfillment.deliveryZones.filter((_z, i) => i !== index) } })); }
  function toggleMethod(field, method) {
    const current = draft.payments[field];
    const next = current.includes(method) ? current.filter((entry) => entry !== method) : [...current, method];
    patchSection('payments', { [field]: next });
  }

  async function save() {
    setSaving(true); setError(''); setMessage('');
    try {
      const payload = {
        contact: draft.contact,
        hours: draft.hours.map(({ day, isClosed, open, close }) => ({ day, isClosed, open: open || '00:00', close: close || '00:00' })),
        fulfillment: {
          pickupEnabled: draft.fulfillment.pickupEnabled, orderingPaused: draft.fulfillment.orderingPaused,
          pickupEtaMinutes: draft.fulfillment.pickupEtaMinutes === '' ? null : Number(draft.fulfillment.pickupEtaMinutes),
          minOrder: Number(draft.fulfillment.minOrder || 0),
          deliveryZones: draft.fulfillment.deliveryZones.map((zone) => ({ name: zone.name, areas: zone.areasText.split(',').map((a) => a.trim()).filter(Boolean), fee: Number(zone.fee || 0), minOrder: Number(zone.minOrder || 0), etaMinutes: zone.etaMinutes === '' ? null : Number(zone.etaMinutes), isActive: zone.isActive, ...(canSensitive ? { isVerified: zone.isVerified } : {}) })),
          ...(canSensitive ? { deliveryEnabled: draft.fulfillment.deliveryEnabled } : {}),
        },
        reservations: { enabled: draft.reservations.enabled, maxPartySize: Number(draft.reservations.maxPartySize || 1), maxDaysAhead: Number(draft.reservations.maxDaysAhead || 1), policyText: draft.reservations.policyText },
        payments: { currency: draft.payments.currency, acceptedMethods: draft.payments.acceptedMethods, ...(canSensitive ? { enabledMethods: draft.payments.enabledMethods, onlineEnabled: draft.payments.onlineEnabled } : {}) },
        ...(canApprove ? { verification: draft.verification } : {}),
      };
      const result = await updateAdminSettings(payload);
      setDraft(normalizeDraft(result.settings));
      setOnlineReady(Boolean(result.publicSettings?.payments?.onlineEnabled));
      setMessage('Settings saved.');
      addToast({ title: 'Settings saved', variant: 'success' });
    } catch (saveError) { setError(getApiErrorMessage(saveError, 'Settings could not be saved.')); }
    finally { setSaving(false); }
  }

  const inputCls = '!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing';
  const primaryBtn = '!rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none';
  const secondaryBtn = '!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted';

  if (loading) return <div className="space-y-4"><Skeleton className="!rounded-2xl h-40" /><Skeleton className="!rounded-2xl h-64" /><Skeleton className="!rounded-2xl h-64" /></div>;
  if (!draft) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error || 'Settings could not be loaded.'}</p>;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Business settings"
        description="Only approved information is shown on the public site. Delivery and online payments stay unavailable until verified and configured."
        actions={canUpdate ? <Button onClick={save} loading={saving} className={primaryBtn}><Save className="h-4 w-4" aria-hidden="true" /> Save settings</Button> : <AdminStatusBadge status="neutral" label="Read-only" />}
      />

      {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      {message ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{message}</p> : null}

      <AdminCard>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="text-lg font-semibold tracking-tight text-admin-text">Contact details</h3><p className="mt-1 text-sm text-admin-subtle">Public contact details remain hidden until marked approved.</p></div>
          <Checkbox id="contact-approved" label="Approved for public site" checked={draft.verification.contactApproved} disabled={!canApprove} onChange={(e) => patchSection('verification', { contactApproved: e.target.checked })} />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Phone"><Input value={draft.contact.phone} onChange={(e) => patchSection('contact', { phone: e.target.value })} className={inputCls} /></Field>
          <Field label="WhatsApp"><Input value={draft.contact.whatsapp} onChange={(e) => patchSection('contact', { whatsapp: e.target.value })} className={inputCls} /></Field>
          <Field label="Email"><Input type="email" value={draft.contact.email} onChange={(e) => patchSection('contact', { email: e.target.value })} className={inputCls} /></Field>
          <Field label="Address"><Input value={draft.contact.address} onChange={(e) => patchSection('contact', { address: e.target.value })} className={inputCls} /></Field>
        </div>
      </AdminCard>

      <AdminCard>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="text-lg font-semibold tracking-tight text-admin-text">Opening hours</h3><p className="mt-1 text-sm text-admin-subtle">Hours appear publicly only after approval.</p></div>
          <Checkbox id="hours-approved" label="Approved for public site" checked={draft.verification.hoursApproved} disabled={!canApprove} onChange={(e) => patchSection('verification', { hoursApproved: e.target.checked })} />
        </div>
        <div className="mt-5 space-y-2">
          {draft.hours.map((hour, index) => (
            <div key={hour.day} className="grid items-center gap-2 rounded-xl border border-admin-border bg-admin-muted/30 p-3 sm:grid-cols-[8rem_auto_1fr_1fr]">
              <p className="text-sm font-medium text-admin-text">{hour.label}</p>
              <Checkbox id={`closed-${hour.day}`} label="Closed" checked={hour.isClosed} onChange={(e) => patchHour(index, { isClosed: e.target.checked })} />
              <Input type="time" aria-label={`${hour.label} opening time`} value={hour.open} disabled={hour.isClosed} onChange={(e) => patchHour(index, { open: e.target.value })} className={inputCls} />
              <Input type="time" aria-label={`${hour.label} closing time`} value={hour.close} disabled={hour.isClosed} onChange={(e) => patchHour(index, { close: e.target.value })} className={inputCls} />
            </div>
          ))}
        </div>
      </AdminCard>

      <AdminCard>
        <h3 className="text-lg font-semibold tracking-tight text-admin-text">Fulfilment</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Checkbox id="pickup-enabled" label="Pickup enabled" checked={draft.fulfillment.pickupEnabled} onChange={(e) => patchSection('fulfillment', { pickupEnabled: e.target.checked })} />
          <Checkbox id="ordering-paused" label="Pause new orders" description="Temporarily stop all new orders." checked={draft.fulfillment.orderingPaused} onChange={(e) => patchSection('fulfillment', { orderingPaused: e.target.checked })} />
          <Checkbox id="delivery-enabled" label="Delivery enabled" description={canSensitive ? 'Requires approved delivery zones.' : 'Only administrators can change sensitive delivery settings.'} checked={draft.fulfillment.deliveryEnabled} disabled={!canSensitive} onChange={(e) => patchSection('fulfillment', { deliveryEnabled: e.target.checked })} />
          <Checkbox id="delivery-approved" label="Delivery zones approved" checked={draft.verification.deliveryApproved} disabled={!canApprove} onChange={(e) => patchSection('verification', { deliveryApproved: e.target.checked })} />
          <Field label="Pickup estimate (minutes)"><Input type="number" min="0" max="240" value={draft.fulfillment.pickupEtaMinutes} onChange={(e) => patchSection('fulfillment', { pickupEtaMinutes: e.target.value })} className={inputCls} /></Field>
          <Field label="Minimum order (RWF)"><Input type="number" min="0" value={draft.fulfillment.minOrder} onChange={(e) => patchSection('fulfillment', { minOrder: e.target.value })} className={inputCls} /></Field>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div><h4 className="font-semibold text-admin-text">Delivery zones</h4><p className="text-xs text-admin-subtle">A zone must be active and verified before it is offered publicly.</p></div>
          <Button size="sm" variant="secondary" onClick={addZone} className={secondaryBtn}><Plus className="h-4 w-4" aria-hidden="true" /> Add zone</Button>
        </div>
        {draft.fulfillment.deliveryZones.length === 0 ? <p className="mt-3 rounded-xl bg-admin-muted/40 p-3 text-sm text-admin-subtle">No delivery zones have been added.</p> : (
          <div className="mt-3 space-y-3">
            {draft.fulfillment.deliveryZones.map((zone, index) => (
              <div key={index} className="rounded-xl border border-admin-border p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Zone name"><Input value={zone.name} onChange={(e) => patchZone(index, { name: e.target.value })} className={inputCls} /></Field>
                  <Field label="Areas" hint="Comma-separated area names."><Input value={zone.areasText} onChange={(e) => patchZone(index, { areasText: e.target.value })} className={inputCls} /></Field>
                  <Field label="Fee (RWF)"><Input type="number" min="0" value={zone.fee} onChange={(e) => patchZone(index, { fee: e.target.value })} className={inputCls} /></Field>
                  <Field label="Minimum order (RWF)"><Input type="number" min="0" value={zone.minOrder} onChange={(e) => patchZone(index, { minOrder: e.target.value })} className={inputCls} /></Field>
                  <Field label="ETA (minutes)"><Input type="number" min="0" max="240" value={zone.etaMinutes} onChange={(e) => patchZone(index, { etaMinutes: e.target.value })} className={inputCls} /></Field>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-4">
                    <Checkbox id={`zone-active-${index}`} label="Active" checked={zone.isActive} onChange={(e) => patchZone(index, { isActive: e.target.checked })} />
                    <Checkbox id={`zone-verified-${index}`} label="Verified" checked={zone.isVerified} disabled={!canSensitive} onChange={(e) => patchZone(index, { isVerified: e.target.checked })} />
                  </div>
                  <Button size="sm" variant="ghost" className="!text-red-600 hover:!bg-red-50" onClick={() => removeZone(index)}><Trash2 className="h-4 w-4" aria-hidden="true" /> Remove</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      <AdminCard>
        <h3 className="text-lg font-semibold tracking-tight text-admin-text">Reservations</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="flex items-end"><Checkbox id="reservations-enabled" label="Accept table requests" checked={draft.reservations.enabled} onChange={(e) => patchSection('reservations', { enabled: e.target.checked })} /></div>
          <Field label="Maximum party size"><Input type="number" min="1" max="100" value={draft.reservations.maxPartySize} onChange={(e) => patchSection('reservations', { maxPartySize: e.target.value })} className={inputCls} /></Field>
          <Field label="Maximum days ahead"><Input type="number" min="1" max="365" value={draft.reservations.maxDaysAhead} onChange={(e) => patchSection('reservations', { maxDaysAhead: e.target.value })} className={inputCls} /></Field>
        </div>
        <div className="mt-4">
          <Field label="Reservation policy">
            <textarea rows={3} value={draft.reservations.policyText} onChange={(e) => patchSection('reservations', { policyText: e.target.value })} className="admin-input min-h-[88px] py-2.5" />
          </Field>
        </div>
        <p className="mt-3 text-xs text-admin-subtle">Requests always stay pending until staff approve them. Automatic confirmation is disabled.</p>
      </AdminCard>

      <AdminCard>
        <h3 className="text-lg font-semibold tracking-tight text-admin-text">Payments</h3>
        <p className="mt-1 text-sm text-admin-subtle">Offline methods can be enabled now. Online methods require a configured provider and payment approval.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Currency"><Input value={draft.payments.currency} maxLength={3} onChange={(e) => patchSection('payments', { currency: e.target.value.toUpperCase() })} className={inputCls} /></Field>
          <div className="flex items-end"><Checkbox id="payments-approved" label="Payment setup approved" checked={draft.verification.paymentsApproved} disabled={!canApprove} onChange={(e) => patchSection('verification', { paymentsApproved: e.target.checked })} /></div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-admin-text">Accepted methods</p>
            <div className="mt-2 space-y-2">{PAYMENT_METHODS.map((method) => <Checkbox key={method.value} id={`accepted-${method.value}`} label={method.label} checked={draft.payments.acceptedMethods.includes(method.value)} onChange={() => toggleMethod('acceptedMethods', method.value)} />)}</div>
          </div>
          <div>
            <p className="text-sm font-medium text-admin-text">Enabled at checkout</p>
            <div className="mt-2 space-y-2">
              {PAYMENT_METHODS.map((method) => {
                const blocked = method.online && !onlineReady;
                return <Checkbox key={method.value} id={`enabled-${method.value}`} label={method.label} description={blocked ? 'Unavailable until the online provider is configured.' : method.online && !canSensitive ? 'Only administrators can enable online methods.' : undefined} disabled={blocked || !canSensitive} checked={draft.payments.enabledMethods.includes(method.value)} onChange={() => toggleMethod('enabledMethods', method.value)} />;
              })}
            </div>
          </div>
        </div>
        <div className="mt-4"><Checkbox id="online-enabled" label="Online payments enabled" description={onlineReady ? 'Provider is configured and ready.' : 'Provider is not configured; online methods cannot be enabled.'} disabled={!onlineReady || !canSensitive} checked={draft.payments.onlineEnabled} onChange={(e) => patchSection('payments', { onlineEnabled: e.target.checked })} /></div>
      </AdminCard>

      {canUpdate ? <div className="flex justify-end"><Button onClick={save} loading={saving} className={primaryBtn}><Save className="h-4 w-4" aria-hidden="true" /> Save settings</Button></div> : null}
    </div>
  );
}

export default AdminSettings;
