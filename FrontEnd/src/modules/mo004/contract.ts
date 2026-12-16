// No Mid Office OData service exists yet (APPLICATION.md Open question 2): the service and entity set names are
// placeholders, replaced by generate_contract from $metadata once the read-only RAP service is published.
import type { ODataContract } from '@/modules/types';
import { MO_PENDING_SERVICE } from '../mid-office/lookups';

export const contract: ODataContract = {
  service: MO_PENDING_SERVICE, naming: 'pascal', numbers: ['amount1', 'sapMessages', 'bankMessages', 'differences'],
  tables: { deals: { entitySet: 'MonitorDeal' } }
};
