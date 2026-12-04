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
import { createAdminStaff, getAdminStaff, updateAdminStaff } from '../../services/adminApi.js';
import { AdminCard, AdminCardDescription, AdminCardTitle, AdminEmptyState, AdminPageHeader, AdminStatusBadge, AdminTable, AdminTableWrap, AdminTbody, AdminTd, AdminTh, AdminThead } from '../../components/admin/ui/index.js';

const EMPTY_FORM = { name: '', email: '', phone: '', role: 'staff' };

export function AdminStaff() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const canCreate = can(user, PERMISSIONS.STAFF_CREATE);
  const canAssignRole = can(user, PERMISSIONS.STAFF_ROLES_ASSIGN);
  const canUpdateStatus = can(user, PERMISSIONS.STAFF_STATUS_UPDATE);
  const canEdit = can(user, PERMISSIONS.STAFF_UPDATE);

  async function load() {
    setLoading(true); setError('');
    try { const result = await getAdminStaff(); setStaff(result.staff); }
    catch (loadError) { setError(getApiErrorMessage(loadError, 'Staff accounts could not be loaded.')); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function createAccount(event) {
    event.preventDefault();
    setBusy(true); setError(''); setTemporaryPassword('');
    try {
      const result = await createAdminStaff(form);
      setTemporaryPassword(result.temporaryPassword);
      setForm(EMPTY_FORM);
      await load();
      addToast({ title: 'Staff account created', variant: 'success' });
    } catch (createError) { setError(getApiErrorMessage(createError, 'The staff account could not be created.')); }
    finally { setBusy(false); }
  }

  async function updateAccount(account, patch) {
    setBusy(true); setError('');
    try {
      const updated = await updateAdminStaff(account.id, patch);
      setStaff((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)));
      addToast({ title: 'Staff account updated', variant: 'success' });
    } catch (updateError) { setError(getApiErrorMessage(updateError, 'The staff account could not be updated.')); }
    finally { setBusy(false); }
  }

  const inputCls = '!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing';
  const secondaryBtn = '!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted';

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Staff"
        description="Manage staff access. Passwords and secrets are never shown here."
        actions={<Button variant="secondary" className={secondaryBtn} onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh</Button>}
      />

      {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

      {canCreate ? (
        <AdminCard>
          <AdminCardTitle>Create staff account</AdminCardTitle>
          <AdminCardDescription>The account must change its temporary password at first sign-in.</AdminCardDescription>
          <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={createAccount}>
            <Field label="Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></Field>
            <Field label="Email"><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></Field>
            <Field label="Role">
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputCls}>
                <option value="staff">Staff</option><option value="manager">Manager</option><option value="admin">Administrator</option>
              </Select>
            </Field>
            <div className="md:col-span-2">
              <Button type="submit" disabled={busy} className="!rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none">Create account</Button>
            </div>
          </form>
          {temporaryPassword ? (
            <div className="mt-4 rounded-xl border border-admin-border bg-admin-muted/50 p-4 text-sm text-admin-text">
              <p className="font-semibold">Temporary password — shown once</p>
              <code className="mt-2 block break-all rounded bg-white px-3 py-2 text-xs">{temporaryPassword}</code>
            </div>
          ) : null}
        </AdminCard>
      ) : null}

      <AdminCard>
        <AdminTableWrap>
          <AdminTable>
            <AdminThead><tr><AdminTh>Name</AdminTh><AdminTh>Role</AdminTh><AdminTh>Status</AdminTh><AdminTh>Email</AdminTh></tr></AdminThead>
            <AdminTbody>
              {staff.map((account) => (
                <tr key={account.id}>
                  <AdminTd className="font-medium">{account.name}</AdminTd>
                  <AdminTd>
                    {canAssignRole && canEdit && account.id !== user?.id ? (
                      <Select value={account.role} disabled={busy} onChange={(e) => updateAccount(account, { role: e.target.value })} className={`!h-9 !py-1 ${inputCls}`}>
                        <option value="staff">Staff</option><option value="manager">Manager</option><option value="admin">Administrator</option>
                      </Select>
                    ) : <span className="capitalize text-admin-text">{account.role}</span>}
                  </AdminTd>
                  <AdminTd>
                    {canUpdateStatus && canEdit && account.id !== user?.id ? (
                      <Select value={account.status} disabled={busy} onChange={(e) => updateAccount(account, { status: e.target.value })} className={`!h-9 !py-1 ${inputCls}`}>
                        <option value="active">Active</option><option value="suspended">Suspended</option>
                      </Select>
                    ) : <AdminStatusBadge status={account.status} />}
                  </AdminTd>
                  <AdminTd className="text-admin-subtle">{account.email}</AdminTd>
                </tr>
              ))}
            </AdminTbody>
          </AdminTable>
          {!loading && staff.length === 0 ? <div className="p-4"><AdminEmptyState title="No staff accounts" description="Create one above." /></div> : null}
        </AdminTableWrap>
      </AdminCard>
    </div>
  );
}

export default AdminStaff;
