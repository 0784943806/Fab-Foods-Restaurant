import { useEffect, useState } from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { formatRwf } from '../../lib/format.js';
import { getApiErrorMessage } from '../../lib/api.js';
import { can, PERMISSIONS } from '../../lib/permissions.js';
import { getAdminOrder, getAdminOrders, updateAdminOrderPayment, updateAdminOrderStatus } from '../../services/adminApi.js';
import {
  AdminCard, AdminEmptyState, AdminFilterBar, AdminPageHeader, AdminStatusBadge,
} from '../../components/admin/ui/index.js';

const STATUSES = ['pending_payment', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'];
const NEXT_STATUSES = {
  pending_payment: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'completed', 'cancelled'],
  out_for_delivery: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};
const PAYMENT_LABELS = { mobile_money: 'Mobile money', bank_card: 'Bank card', pay_at_restaurant: 'Pay at the restaurant', cash_on_delivery: 'Cash on delivery' };

export function AdminOrders() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [status, setStatus] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');

  const canChangeStatus = can(user, PERMISSIONS.ORDERS_STATUS_UPDATE);
  const canUpdatePayment = can(user, PERMISSIONS.ORDERS_PAYMENT_UPDATE);

  async function loadOrders(nextStatus = status) {
    setLoading(true);
    setError('');
    try {
      const result = await getAdminOrders(nextStatus ? { status: nextStatus } : {});
      setOrders(result.orders);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Orders could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadOrders(status); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  async function openOrder(id) {
    setDetailLoading(true);
    setError('');
    try {
      const result = await getAdminOrder(id);
      setSelected(result);
      setNote('');
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'That order could not be loaded.'));
    } finally {
      setDetailLoading(false);
    }
  }

  async function changeStatus(nextStatus) {
    if (!selected) return;
    setBusy('status');
    setError('');
    try {
      const order = await updateAdminOrderStatus(selected.order.id, { status: nextStatus, note });
      setSelected((current) => ({ ...current, order }));
      setOrders((current) => current.map((entry) => (entry.id === order.id ? order : entry)));
      setNote('');
      addToast({ title: `Order marked ${nextStatus.replaceAll('_', ' ')}`, variant: 'success' });
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, 'The order status could not be changed.'));
    } finally {
      setBusy('');
    }
  }

  async function changePayment(paymentStatus) {
    if (!selected) return;
    setBusy('payment');
    setError('');
    try {
      const order = await updateAdminOrderPayment(selected.order.id, { paymentStatus, note });
      setSelected((current) => ({ ...current, order }));
      setOrders((current) => current.map((entry) => (entry.id === order.id ? order : entry)));
      setNote('');
      addToast({ title: `Payment marked ${paymentStatus}`, variant: 'success' });
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, 'The payment status could not be changed.'));
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Orders"
        description="Review new orders, update status, and record offline payments."
        actions={
          <Button variant="secondary" className="!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted" onClick={() => loadOrders()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </Button>
        }
      />

      {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <AdminCard>
          <AdminFilterBar className="mb-4">
            <Field label="Status" className="w-full sm:w-52">
              <Select value={status} onChange={(event) => setStatus(event.target.value)} className="!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing">
                <option value="">All orders</option>
                {STATUSES.map((entry) => <option key={entry} value={entry}>{entry.replaceAll('_', ' ')}</option>)}
              </Select>
            </Field>
          </AdminFilterBar>

          <div className="space-y-3">
            {loading ? (
              <><Skeleton className="!rounded-xl h-24" /><Skeleton className="!rounded-xl h-24" /><Skeleton className="!rounded-xl h-24" /></>
            ) : orders.length === 0 ? (
              <AdminEmptyState icon={ChevronRight} title="No orders found" description="New website orders will appear here." />
            ) : (
              orders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => openOrder(order.id)}
                  className={`block w-full rounded-2xl border bg-white p-4 text-left transition-colors hover:border-admin-accent/40 hover:bg-admin-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent ${
                    selected?.order.id === order.id ? 'border-admin-accent ring-1 ring-admin-accent/20' : 'border-admin-border'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-admin-text">{order.orderNumber}</p>
                      <p className="mt-1 text-xs text-admin-subtle">{order.customer.name} • {order.customer.phone}</p>
                    </div>
                    <AdminStatusBadge status={order.status} label={order.statusLabel} />
                  </div>
                  <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-admin-border pt-3 text-xs text-admin-subtle">
                    <span>{order.items.reduce((total, line) => total + line.quantity, 0)} items • {order.fulfillmentType}</span>
                    <span className="font-semibold text-admin-text">{formatRwf(order.total)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </AdminCard>

        <AdminCard className="h-fit xl:sticky xl:top-6">
          {detailLoading ? (
            <Skeleton className="!rounded-xl h-80" />
          ) : !selected ? (
            <p className="text-sm text-admin-subtle">Select an order to review and update it.</p>
          ) : (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-admin-text">{selected.order.orderNumber}</h3>
                  <p className="text-xs text-admin-subtle">{selected.order.customer.name} • {selected.order.customer.email}</p>
                </div>
                <AdminStatusBadge status={selected.order.status} label={selected.order.statusLabel} />
              </div>

              <ul className="mt-4 divide-y divide-admin-border text-sm">
                {selected.order.items.map((line) => (
                  <li key={`${line.slug}-${line.selectionSummary.join('-')}`} className="flex justify-between gap-2 py-2.5">
                    <span>
                      {line.quantity} × {line.name}
                      {line.selectionSummary.length ? <span className="block text-xs text-admin-subtle">{line.selectionSummary.join(' • ')}</span> : null}
                    </span>
                    <span className="shrink-0 tabular-nums text-admin-text">{formatRwf(line.lineTotal)}</span>
                  </li>
                ))}
              </ul>

              <dl className="mt-3 space-y-1.5 border-t border-admin-border pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-admin-subtle">Total</dt><dd className="font-semibold tabular-nums text-admin-text">{formatRwf(selected.order.total)}</dd></div>
                <div className="flex justify-between"><dt className="text-admin-subtle">Payment</dt><dd className="capitalize text-admin-text">{selected.order.paymentStatus.replaceAll('_', ' ')}</dd></div>
                <div className="flex justify-between"><dt className="text-admin-subtle">Method</dt><dd className="text-admin-text">{PAYMENT_LABELS[selected.order.paymentMethod] ?? selected.order.paymentMethod}</dd></div>
                <div className="flex justify-between"><dt className="text-admin-subtle">Fulfilment</dt><dd className="capitalize text-admin-text">{selected.order.fulfillmentType}</dd></div>
              </dl>

              {selected.order.notes ? <p className="mt-3 rounded-xl bg-admin-muted/60 p-3 text-xs text-admin-subtle">Note: {selected.order.notes}</p> : null}

              {canChangeStatus || canUpdatePayment ? (
                <div className="mt-4">
                  <Field label="Staff note" hint="Saved with the next status or payment change.">
                    <Input value={note} onChange={(event) => setNote(event.target.value)} className="!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing" />
                  </Field>
                </div>
              ) : null}

              {canChangeStatus ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {(NEXT_STATUSES[selected.order.status] ?? []).map((nextStatus) => (
                    <Button key={nextStatus} size="sm" variant={nextStatus === 'cancelled' ? 'danger' : 'secondary'}
                      className={nextStatus === 'cancelled' ? '!rounded-lg' : '!rounded-lg !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted'}
                      onClick={() => changeStatus(nextStatus)} loading={busy === 'status'}>
                      Mark {nextStatus.replaceAll('_', ' ')}
                    </Button>
                  ))}
                  {(NEXT_STATUSES[selected.order.status] ?? []).length === 0 ? <p className="text-xs text-admin-subtle">No further status changes are available.</p> : null}
                </div>
              ) : null}

              {canUpdatePayment && !['mobile_money', 'bank_card'].includes(selected.order.paymentMethod) && selected.order.paymentStatus !== 'paid' ? (
                <div className="mt-4 border-t border-admin-border pt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-admin-subtle">Offline payment</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" className="!rounded-lg !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none" onClick={() => changePayment('paid')} loading={busy === 'payment'}>Mark paid</Button>
                    <Button size="sm" variant="secondary" className="!rounded-lg !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted" onClick={() => changePayment('pending')} loading={busy === 'payment'}>Mark pending</Button>
                  </div>
                </div>
              ) : null}

              {selected.payments?.length ? (
                <div className="mt-4 border-t border-admin-border pt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-admin-subtle">Provider transactions</p>
                  <ul className="mt-2 space-y-2 text-xs text-admin-subtle">
                    {selected.payments.map((payment) => (
                      <li key={payment.id} className="rounded-lg bg-admin-muted/60 p-2">{payment.provider} • {payment.status} • {payment.providerReference || 'no reference'}</li>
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

export default AdminOrders;
