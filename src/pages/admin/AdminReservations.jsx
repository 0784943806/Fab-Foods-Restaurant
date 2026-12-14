import { useEffect, useState } from 'react';
import { CalendarDays, RefreshCw, ShoppingBag } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { getApiErrorMessage } from '../../lib/api.js';
import { formatRwf } from '../../lib/format.js';
import { can, PERMISSIONS } from '../../lib/permissions.js';
import { getAdminReservation, getAdminReservations, rescheduleAdminReservation, updateAdminReservationStatus } from '../../services/adminApi.js';
import { AdminCard, AdminEmptyState, AdminFilterBar, AdminPageHeader, AdminStatusBadge } from '../../components/admin/ui/index.js';

const NEXT_ACTIONS = {
  pending: [{ status: 'confirmed', label: 'Approve' }, { status: 'declined', label: 'Decline', variant: 'danger' }, { status: 'cancelled', label: 'Cancel', variant: 'secondary' }],
  confirmed: [{ status: 'completed', label: 'Mark completed' }, { status: 'no_show', label: 'No show', variant: 'secondary' }, { status: 'cancelled', label: 'Cancel', variant: 'danger' }],
  declined: [], cancelled: [], completed: [], no_show: [],
};
const STATUSES = ['pending', 'confirmed', 'declined', 'cancelled', 'completed', 'no_show'];

export function AdminReservations() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [status, setStatus] = useState('pending');
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [reschedule, setReschedule] = useState({ date: '', time: '', partySize: '' });
  const [busy, setBusy] = useState(false);

  const canChangeStatus = can(user, PERMISSIONS.RESERVATIONS_STATUS_UPDATE);
  const canReschedule = can(user, PERMISSIONS.RESERVATIONS_RESCHEDULE);
  const hasLegacySelection = Boolean(
    selected?.menuSelections?.length ||
    selected?.selectionEstimate ||
    selected?.preparationNotes ||
    selected?.selectionStatusHistory?.length,
  );

  async function load(nextStatus = status) {
    setLoading(true); setError('');
    try {
      const result = await getAdminReservations(nextStatus ? { status: nextStatus } : {});
      setReservations(result.reservations);
    } catch (loadError) { setError(getApiErrorMessage(loadError, 'Reservations could not be loaded.')); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(status); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  async function selectReservation(id) {
    setBusy(true); setError('');
    try {
      const reservation = await getAdminReservation(id);
      setSelected(reservation);
      setNote('');
      setReschedule({ date: reservation.date ?? '', time: reservation.time ?? '', partySize: String(reservation.partySize ?? '') });
    } catch (detailError) { setError(getApiErrorMessage(detailError, 'That reservation could not be loaded.')); }
    finally { setBusy(false); }
  }

  async function changeStatus(nextStatus) {
    if (!selected) return;
    setBusy(true); setError('');
    try {
      const updated = await updateAdminReservationStatus(selected.id, { status: nextStatus, note });
      setSelected(updated);
      setReservations((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)));
      setNote('');
      addToast({ title: `Reservation marked ${nextStatus.replaceAll('_', ' ')}`, variant: 'success' });
    } catch (updateError) { setError(getApiErrorMessage(updateError, 'The reservation could not be updated.')); }
    finally { setBusy(false); }
  }

  async function saveReschedule(event) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true); setError('');
    try {
      const updated = await rescheduleAdminReservation(selected.id, { date: reschedule.date, time: reschedule.time, partySize: Number(reschedule.partySize), note });
      setSelected(updated);
      setReservations((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)));
      setNote('');
      addToast({ title: 'Reservation rescheduled', variant: 'success' });
    } catch (rescheduleError) { setError(getApiErrorMessage(rescheduleError, 'The reservation could not be rescheduled.')); }
    finally { setBusy(false); }
  }

  const inputCls = '!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing';
  const secondaryBtn = '!rounded-lg !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted';

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reservations"
        description="Table requests stay pending until staff approve them."
        actions={<Button variant="secondary" className={secondaryBtn} onClick={() => load()}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh</Button>}
      />

      {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <AdminCard>
          <AdminFilterBar className="mb-4">
            <Field label="Status" className="w-full sm:w-52">
              <Select value={status} onChange={(event) => setStatus(event.target.value)} className={inputCls}>
                <option value="">All requests</option>
                {STATUSES.map((entry) => <option key={entry} value={entry}>{entry.replaceAll('_', ' ')}</option>)}
              </Select>
            </Field>
          </AdminFilterBar>
          <div className="space-y-3">
            {loading ? (<><Skeleton className="!rounded-xl h-24" /><Skeleton className="!rounded-xl h-24" /><Skeleton className="!rounded-xl h-24" /></>)
              : reservations.length === 0 ? (
                <AdminEmptyState icon={CalendarDays} title="No requests found" description="New table requests will appear here." />
              ) : reservations.map((reservation) => (
                <button key={reservation.id} type="button" onClick={() => selectReservation(reservation.id)}
                  className={`block w-full rounded-2xl border bg-white p-4 text-left transition-colors hover:border-admin-accent/40 hover:bg-admin-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent ${selected?.id === reservation.id ? 'border-admin-accent ring-1 ring-admin-accent/20' : 'border-admin-border'}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-admin-text">{reservation.date} at {reservation.time}</p>
                      <p className="mt-1 text-xs text-admin-subtle">{reservation.name} • {reservation.partySize} guests</p>
                    </div>
                    <AdminStatusBadge status={reservation.status} label={reservation.statusLabel} />
                  </div>
                  <p className="mt-2 text-xs text-admin-faint">Ref {reservation.reference}</p>
                </button>
              ))}
          </div>
        </AdminCard>

        <AdminCard className="h-fit xl:sticky xl:top-6">
          {!selected ? <p className="text-sm text-admin-subtle">Select a request to review and respond.</p> : (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-admin-text">{selected.reference}</h3>
                  <p className="text-xs text-admin-subtle">{selected.name} • {selected.phone}</p>
                </div>
                <AdminStatusBadge status={selected.status} label={selected.statusLabel} />
              </div>

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-admin-subtle">Date</dt><dd className="font-medium text-admin-text">{selected.date} at {selected.time}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-admin-subtle">Party</dt><dd className="font-medium text-admin-text">{selected.partySize} guests</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-admin-subtle">Email</dt><dd className="text-right text-xs text-admin-text">{selected.email}</dd></div>
                {selected.occasion ? <div className="flex justify-between gap-3"><dt className="text-admin-subtle">Occasion</dt><dd className="text-right text-admin-text">{selected.occasion}</dd></div> : null}
              </dl>

              {selected.specialRequests ? <p className="mt-3 rounded-xl bg-admin-muted/60 p-3 text-xs text-admin-subtle">Special request: {selected.specialRequests}</p> : null}

              {hasLegacySelection ? (
                <div className="mt-4 rounded-xl border border-admin-border bg-admin-muted/30 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-admin-subtle"><ShoppingBag className="h-4 w-4" aria-hidden="true" /> Earlier food and drink preferences</p>
                    {selected.selectionStatusLabel ? <AdminStatusBadge status={selected.selectionStatus} label={selected.selectionStatusLabel} /> : null}
                  </div>
                  {selected.menuSelections?.length ? (
                    <ul className="mt-3 divide-y divide-admin-border">
                      {selected.menuSelections.map((line, index) => (
                        <li key={`${line.slug}-${index}`} className="flex flex-wrap items-start justify-between gap-2 py-2 first:pt-0">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-admin-text">{line.quantity} × {line.name}</p>
                            {line.selectionSummary?.length ? <p className="mt-0.5 text-xs text-admin-subtle">{line.selectionSummary.join(' • ')}</p> : null}
                            <p className="mt-0.5 text-xs text-admin-faint">{formatRwf(line.unitPrice)} each</p>
                          </div>
                          <span className="font-semibold tabular-nums text-admin-text">{formatRwf(line.lineTotal)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {selected.selectionEstimate ? <div className="mt-3 flex items-center justify-between border-t border-admin-border pt-3 text-sm"><span className="font-semibold text-admin-text">Estimated total</span><span className="text-lg font-semibold text-admin-text">{formatRwf(selected.selectionEstimate.total)}</span></div> : null}
                  {selected.preparationNotes ? <p className="mt-3 rounded-lg bg-white p-3 text-xs text-admin-subtle">Preparation notes: {selected.preparationNotes}</p> : null}
                  {selected.selectionStatusHistory?.length ? (
                    <div className="mt-3 border-t border-admin-border pt-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-admin-subtle">Selection history</p>
                      <ul className="mt-2 space-y-2 text-xs text-admin-subtle">
                        {selected.selectionStatusHistory.map((event, index) => (
                          <li key={`${event.status}-${index}`}>
                            {event.status.replaceAll('_', ' ')} · {new Date(event.changedAt).toLocaleString('en-RW', { timeZone: 'Africa/Kigali' })}{event.note ? ` · ${event.note}` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {canChangeStatus || canReschedule ? (
                <div className="mt-4">
                  <Field label="Staff note" hint="Saved with the next decision or reschedule.">
                    <Input value={note} onChange={(event) => setNote(event.target.value)} className={inputCls} />
                  </Field>
                </div>
              ) : null}

              {canChangeStatus ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {(NEXT_ACTIONS[selected.status] ?? []).map((action) => (
                    <Button key={action.status} size="sm" variant={action.variant ?? 'secondary'}
                      className={action.variant === 'danger' ? '!rounded-lg' : secondaryBtn}
                      onClick={() => changeStatus(action.status)} loading={busy}>
                      {action.label}
                    </Button>
                  ))}
                  {(NEXT_ACTIONS[selected.status] ?? []).length === 0 ? <p className="text-xs text-admin-subtle">No further status changes are available.</p> : null}
                </div>
              ) : null}

              {canReschedule && ['pending', 'confirmed'].includes(selected.status) ? (
                <form className="mt-5 border-t border-admin-border pt-4" onSubmit={saveReschedule}>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-admin-subtle">Reschedule</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <Field label="Date"><Input required type="date" value={reschedule.date} onChange={(e) => setReschedule((c) => ({ ...c, date: e.target.value }))} className={inputCls} /></Field>
                    <Field label="Time"><Input required type="time" value={reschedule.time} onChange={(e) => setReschedule((c) => ({ ...c, time: e.target.value }))} className={inputCls} /></Field>
                    <Field label="Guests"><Input required type="number" min="1" value={reschedule.partySize} onChange={(e) => setReschedule((c) => ({ ...c, partySize: e.target.value }))} className={inputCls} /></Field>
                  </div>
                  <Button className={`mt-3 ${secondaryBtn}`} size="sm" variant="secondary" disabled={busy}>Save new time</Button>
                </form>
              ) : null}

              {selected.statusHistory?.length ? (
                <div className="mt-4 border-t border-admin-border pt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-admin-subtle">History</p>
                  <ul className="mt-2 space-y-2 text-xs text-admin-subtle">
                    {selected.statusHistory.map((event, index) => (
                      <li key={`${event.status}-${index}`}>{event.status.replaceAll('_', ' ')} • {new Date(event.changedAt).toLocaleString('en-RW', { timeZone: 'Africa/Kigali' })}{event.note ? ` • ${event.note}` : ''}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}

export default AdminReservations;
