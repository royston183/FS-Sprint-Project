// No Mid Office OData service exists yet (APPLICATION.md Open question 2): the service, entity set, navigation and action
// names are placeholders, replaced by generate_contract from $metadata once the read-only RAP service is published.
import type { ODataContract } from '@/modules/types';
import { MO_PENDING_SERVICE } from '../mid-office/lookups';

export const contract: ODataContract = {
  service: MO_PENDING_SERVICE, naming: 'pascal', etag: true,
  numbers: ['amount1', 'amount2', 'forwardRate', 'utilised', 'cancelled', 'rolled', 'amount', 'gainLoss', 'seq'],
  tables: { settlements: { entitySet: 'SettlementApproval' }, linked: { entitySet: 'LinkedDeal' } },
  object: { items: { linked: { navigation: '_Linked' } }, actions: { approve: 'ApproveConsumption', reject: 'RejectConsumption' } }
};
