import { useSearchParams } from '@/lib/client/nav';
import { BuRequestForm } from './BuRequestForm';
import { BuRequestList } from './BuRequestList';

/**
 * FO001 BU Request Screen (SAP program ZFS_ST_M001). The list is the route itself; a request opens as a page:
 * `?new=1` raises a new one, `?open=<request id>` shows one (editable only in status 03, sent for correction).
 */
export default function BuRequest() {
  const params = useSearchParams();
  const open = params.get('open');
  if (params.get('new') === '1') return <BuRequestForm key="new" />;
  if (open) return <BuRequestForm key={open} id={open} />;
  return <BuRequestList />;
}
