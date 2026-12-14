import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Input from '../../components/ui/Input.jsx';
import { getApiErrorMessage } from '../../lib/api.js';
import { getAdminAuditLogs } from '../../services/adminApi.js';
import { AdminCard, AdminEmptyState, AdminFilterBar, AdminPageHeader, AdminTable, AdminTableWrap, AdminTbody, AdminTd, AdminTh, AdminThead } from '../../components/admin/ui/index.js';

function formatWhen(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

export function AdminAuditLog() {
  const [logs, setLogs] = useState([]);
  const [action, setAction] = useState('');
  const [targetType, setTargetType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const params = {};
      if (action) params.action = action;
      if (targetType) params.targetType = targetType;
      const result = await getAdminAuditLogs(params);
      setLogs(result.logs);
    } catch (loadError) { setError(getApiErrorMessage(loadError, 'Audit log could not be loaded.')); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const inputCls = '!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing';
  const secondaryBtn = '!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted';

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Audit log"
        description="Administrative actions are logged here."
        actions={<Button variant="secondary" className={secondaryBtn} onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh</Button>}
      />

      <AdminCard>
        <AdminFilterBar className="mb-4">
          <Field label="Action" className="min-w-48 flex-1"><Input value={action} onChange={(e) => setAction(e.target.value)} placeholder="staff.create" className={inputCls} /></Field>
          <Field label="Target type" className="min-w-48 flex-1"><Input value={targetType} onChange={(e) => setTargetType(e.target.value)} placeholder="staffUser" className={inputCls} /></Field>
          <Button onClick={load} disabled={loading} className="!rounded-xl !bg-admin-accent !text-white hover:!bg-admin-accentDark !shadow-none">Filter</Button>
        </AdminFilterBar>

        {error ? <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <AdminTableWrap>
          <AdminTable>
            <AdminThead><tr><AdminTh>When</AdminTh><AdminTh>Actor</AdminTh><AdminTh>Action</AdminTh><AdminTh>Summary</AdminTh></tr></AdminThead>
            <AdminTbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <AdminTd className="text-admin-subtle whitespace-nowrap">{formatWhen(log.createdAt)}</AdminTd>
                  <AdminTd>{log.actorEmail ?? 'System'}</AdminTd>
                  <AdminTd><code className="rounded bg-admin-muted px-1.5 py-0.5 text-xs text-admin-text">{log.action}</code></AdminTd>
                  <AdminTd className="text-admin-subtle">{log.summary}</AdminTd>
                </tr>
              ))}
            </AdminTbody>
          </AdminTable>
          {!loading && logs.length === 0 ? <div className="p-4"><AdminEmptyState title="No audit entries" description="Try a different filter." /></div> : null}
        </AdminTableWrap>
      </AdminCard>
    </div>
  );
}

export default AdminAuditLog;
