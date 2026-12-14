import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Select from '../../components/ui/Select.jsx';
import { getApiErrorMessage } from '../../lib/api.js';
import { getAdminCateringRequests } from '../../services/adminApi.js';
import { AdminCard, AdminEmptyState, AdminFilterBar, AdminPageHeader, AdminStatusBadge, AdminTable, AdminTableWrap, AdminTbody, AdminTd, AdminTh, AdminThead } from '../../components/admin/ui/index.js';

const STATUSES = ['', 'new', 'read', 'resolved'];
const EVENT_TYPES = { corporate: 'Corporate event', private: 'Private celebration', wedding: 'Wedding', community: 'Community gathering', other: 'Other' };

export function AdminCatering() {
  const [status, setStatus] = useState('');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const result = await getAdminCateringRequests(status ? { status } : {});
      setRequests(result.requests);
    } catch (loadError) { setError(getApiErrorMessage(loadError, 'Catering requests could not be loaded.')); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Catering requests"
        description="Guest catering enquiries. Contact details are visible to staff only."
        actions={<Button variant="secondary" className="!rounded-xl !border-admin-border !bg-white !text-admin-text hover:!bg-admin-muted" onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh</Button>}
      />

      <AdminCard>
        <AdminFilterBar className="mb-4">
          <Field label="Status" className="w-full sm:w-52">
            <Select value={status} onChange={(event) => setStatus(event.target.value)} className="!rounded-xl !border-admin-border focus:!border-admin-accent focus:!ring-admin-accentRing">
              {STATUSES.map((entry) => <option key={entry} value={entry}>{entry || 'All requests'}</option>)}
            </Select>
          </Field>
        </AdminFilterBar>

        {error ? <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        {loading ? <p className="py-6 text-sm text-admin-subtle">Loading catering requests…</p>
          : requests.length === 0 ? <AdminEmptyState title="No catering requests" description="Guest catering enquiries will appear here." />
          : (
            <AdminTableWrap>
              <AdminTable>
                <AdminThead>
                  <tr><AdminTh>Guest</AdminTh><AdminTh>Event</AdminTh><AdminTh>Guests</AdminTh><AdminTh>Date</AdminTh><AdminTh>Status</AdminTh><AdminTh>Received</AdminTh></tr>
                </AdminThead>
                <AdminTbody>
                  {requests.map((request) => (
                    <tr key={request.id}>
                      <AdminTd>
                        <p className="font-semibold text-admin-text">{request.name}</p>
                        <p className="text-xs text-admin-subtle">{request.email}</p>
                        {request.phone ? <p className="text-xs text-admin-subtle">{request.phone}</p> : null}
                      </AdminTd>
                      <AdminTd><p>{EVENT_TYPES[request.eventType] ?? request.eventType}</p><p className="text-xs text-admin-subtle">{request.location || 'Location pending'}</p></AdminTd>
                      <AdminTd>{request.guestCount}</AdminTd>
                      <AdminTd>{request.eventDate || 'Flexible'}</AdminTd>
                      <AdminTd><AdminStatusBadge status={request.status} /></AdminTd>
                      <AdminTd className="text-xs text-admin-subtle">{new Date(request.createdAt).toLocaleDateString('en-GB')}</AdminTd>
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

export default AdminCatering;
