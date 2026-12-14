import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Select from '../../components/ui/Select.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { getApiErrorMessage } from '../../lib/api.js';
import { can, PERMISSIONS } from '../../lib/permissions.js';
import { getAdminEmails, processAdminEmails, retryAdminEmail } from '../../services/adminApi.js';
import { AdminCard, AdminEmptyState, AdminFilterBar, AdminPageHeader, AdminStatusBadge, AdminTable, AdminTableWrap, AdminTbody, AdminTd, AdminTh, AdminThead } from '../../components/admin/ui/index.js';

const STATUSES = ['', 'queued', 'sending', 'sent', 'failed', 'cancelled'];

export function AdminEmails() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [status, setStatus] = useState('queued');
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const result = await getAdminEmails(status ? { status } : {});
      setEmails(result.emails);
    } catch (loadError) { setError(getApiErrorMessage(loadError, 'Email outbox could not be loaded.')); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  async function process() {
    setBusy(true);
    try {
      const result = await processAdminEmails();
      addToast({ title: `Processed ${result.processed ?? 0} messages`, variant: 'success' });
      await load();
    } catch (processError) { addToast({ title: getApiErrorMessage(processError, 'Outbox could not be processed.'), variant: 'error' }); }
    finally { setBusy(false); }
  }

  async function retry(id) {
    setBusy(true);
    try {
      await retryAdminEmail(id);
      addToast({ title: 'Delivery queued again', variant: 'success' });
      await load();
    } catch (retryError) { addToast({ title: getApiErrorMessage(retryError, 'Delivery could not be retried.'), variant: 'error' }); }
    finally { setBusy(false); }
  }

  const secondaryBtn = '!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted';

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Email outbox"
        description="Review queued emails and retry failed deliveries."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" className={secondaryBtn} onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh</Button>
            {can(user, PERMISSIONS.EMAILS_PROCESS) ? <Button className="!rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none" onClick={process} disabled={busy}>Process outbox</Button> : null}
          </div>
        }
      />

      <AdminCard>
        <AdminFilterBar className="mb-4">
          <Field label="Status" className="w-full sm:w-52">
            <Select value={status} onChange={(event) => setStatus(event.target.value)} className="!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing">
              {STATUSES.map((entry) => <option key={entry} value={entry}>{entry || 'All messages'}</option>)}
            </Select>
          </Field>
        </AdminFilterBar>

        {error ? <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <AdminTableWrap>
          <AdminTable>
            <AdminThead><tr><AdminTh>Recipient</AdminTh><AdminTh>Template</AdminTh><AdminTh>Status</AdminTh><AdminTh>Attempts</AdminTh><AdminTh><span className="sr-only">Actions</span></AdminTh></tr></AdminThead>
            <AdminTbody>
              {emails.map((email) => (
                <tr key={email.id}>
                  <AdminTd>{email.to}</AdminTd>
                  <AdminTd className="text-admin-subtle">{email.template}</AdminTd>
                  <AdminTd><AdminStatusBadge status={email.status} /></AdminTd>
                  <AdminTd className="text-admin-subtle">{email.attempts}/{email.maxAttempts}</AdminTd>
                  <AdminTd className="text-right">
                    {can(user, PERMISSIONS.EMAILS_RETRY) && email.status === 'failed' ? (
                      <Button variant="secondary" className="!rounded-lg !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted" onClick={() => retry(email.id)} disabled={busy}>Retry</Button>
                    ) : null}
                  </AdminTd>
                </tr>
              ))}
            </AdminTbody>
          </AdminTable>
          {!loading && emails.length === 0 ? <div className="p-4"><AdminEmptyState title="No messages found" description="Try another status filter." /></div> : null}
        </AdminTableWrap>
      </AdminCard>
    </div>
  );
}

export default AdminEmails;
