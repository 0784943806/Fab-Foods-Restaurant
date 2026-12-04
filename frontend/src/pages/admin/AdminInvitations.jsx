import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { getApiErrorMessage } from '../../lib/api.js';
import { can, PERMISSIONS } from '../../lib/permissions.js';
import { createAdminInvitation, getAdminInvitations, revokeAdminInvitation } from '../../services/adminApi.js';
import { AdminCard, AdminCardDescription, AdminCardTitle, AdminEmptyState, AdminFilterBar, AdminPageHeader, AdminStatusBadge, AdminTable, AdminTableWrap, AdminTbody, AdminTd, AdminTh, AdminThead } from '../../components/admin/ui/index.js';

const EMPTY_FORM = { name: '', email: '', phone: '' };
const STATUSES = ['', 'pending', 'accepted', 'expired', 'revoked'];

export function AdminInvitations() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [status, setStatus] = useState('');
  const [invitations, setInvitations] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canCreate = can(user, PERMISSIONS.STAFF_CREATE);
  const canRevoke = can(user, PERMISSIONS.STAFF_UPDATE);

  async function load() {
    setLoading(true); setError('');
    try { const result = await getAdminInvitations(status ? { status } : {}); setInvitations(result.invitations); }
    catch (loadError) { setError(getApiErrorMessage(loadError, 'Invitations could not be loaded.')); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  async function createInvitation(event) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await createAdminInvitation(form);
      setNotice(result.emailSent ? 'The invitation was emailed. One-time links are never shown here.' : 'The invitation was created, but the email provider did not confirm delivery.');
      setForm(EMPTY_FORM);
      addToast({ title: result.emailSent ? 'Invitation emailed' : 'Invitation created', variant: 'success' });
      await load();
    } catch (createError) { setError(getApiErrorMessage(createError, 'The invitation could not be created.')); }
    finally { setBusy(false); }
  }

  async function revoke(invitation) {
    setBusy(true); setError('');
    try {
      await revokeAdminInvitation(invitation.id, { reason: 'Revoked from admin panel' });
      addToast({ title: 'Invitation revoked', variant: 'success' });
      await load();
    } catch (revokeError) { setError(getApiErrorMessage(revokeError, 'The invitation could not be revoked.')); }
    finally { setBusy(false); }
  }

  const inputCls = '!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing';
  const secondaryBtn = '!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted';

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Administrator invitations"
        description="Invite another administrator by email. Links expire after 72 hours and work once."
        actions={<Button variant="secondary" className={secondaryBtn} onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh</Button>}
      />

      {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

      {canCreate ? (
        <AdminCard>
          <AdminCardTitle>Invite an administrator</AdminCardTitle>
          <AdminCardDescription>Invitations are sent by the configured email provider. One-time links are never shown, stored or shared here.</AdminCardDescription>
          <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={createInvitation}>
            <Field label="Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></Field>
            <Field label="Email"><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} /></Field>
            <Field label="Phone" hint="Optional"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></Field>
            <div className="flex items-end"><Button type="submit" disabled={busy} className="!rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none">Send invitation</Button></div>
          </form>
          {notice ? <div className="mt-4 rounded-xl border border-admin-accent/20 bg-admin-accentSoft/40 p-3 text-sm text-admin-text"><p className="font-semibold">Invitation recorded</p><p className="mt-1 text-admin-subtle">{notice}</p></div> : null}
        </AdminCard>
      ) : null}

      <AdminCard>
        <AdminFilterBar className="mb-4">
          <Field label="Status" className="w-full sm:w-52">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
              {STATUSES.map((entry) => <option key={entry} value={entry}>{entry || 'All invitations'}</option>)}
            </Select>
          </Field>
        </AdminFilterBar>

        {loading ? <p className="py-6 text-sm text-admin-subtle">Loading invitations…</p>
          : invitations.length === 0 ? <AdminEmptyState title="No invitations" description="Administrator invitations will appear here." />
          : (
            <AdminTableWrap>
              <AdminTable>
                <AdminThead><tr><AdminTh>Invitee</AdminTh><AdminTh>Status</AdminTh><AdminTh>Expires</AdminTh><AdminTh>Sent by</AdminTh><AdminTh><span className="sr-only">Actions</span></AdminTh></tr></AdminThead>
                <AdminTbody>
                  {invitations.map((invitation) => (
                    <tr key={invitation.id}>
                      <AdminTd><p className="font-semibold text-admin-text">{invitation.name}</p><p className="text-xs text-admin-subtle">{invitation.email}</p></AdminTd>
                      <AdminTd><AdminStatusBadge status={invitation.status} /></AdminTd>
                      <AdminTd className="text-xs text-admin-subtle">{new Date(invitation.expiresAt).toLocaleString('en-GB')}</AdminTd>
                      <AdminTd className="text-xs text-admin-subtle">{invitation.createdByEmail}</AdminTd>
                      <AdminTd className="text-right">
                        {canRevoke && ['pending', 'expired'].includes(invitation.status) ? (
                          <Button size="sm" variant="ghost" className="!text-admin-subtle hover:!bg-admin-muted hover:!text-admin-text" disabled={busy} onClick={() => revoke(invitation)}>Revoke</Button>
                        ) : null}
                      </AdminTd>
                    </tr>
                  ))}
                </AdminTbody>
              </AdminTable>
            </AdminTableWrap>
          )}
      </AdminCard>
    </div>
  );
}

export default AdminInvitations;
