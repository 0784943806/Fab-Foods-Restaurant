import Badge from '../../ui/Badge.jsx';

const MAP = {
  pending_payment: 'warning',
  confirmed: 'info',
  preparing: 'info',
  ready: 'success',
  out_for_delivery: 'success',
  completed: 'success',
  cancelled: 'danger',
  pending: 'warning',
  declined: 'danger',
  active: 'success',
  suspended: 'danger',
  verified: 'success',
  failed: 'danger',
  sent: 'success',
  queued: 'neutral',
  sending: 'info',
};

export function AdminStatusBadge({ status, label, className }) {
  const key = String(status || '').toLowerCase();
  const variant = MAP[key] || 'neutral';
  const text = label || String(status || '').replace(/_/g, ' ');
  return (
    <Badge variant={variant} className={className} dot>
      {text}
    </Badge>
  );
}

export default AdminStatusBadge;
