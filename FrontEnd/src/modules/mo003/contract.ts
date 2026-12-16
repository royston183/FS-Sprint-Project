// No Mid Office OData service exists yet (APPLICATION.md Open question 2): the service, entity set and action names are
// placeholders, replaced by generate_contract from $metadata once the read-only RAP service is published.
import type { ODataContract } from '@/modules/types';
import { MO_PENDING_SERVICE } from '../mid-office/lookups';

export const contract: ODataContract = {
  service: MO_PENDING_SERVICE, naming: 'pascal', etag: true, numbers: ['amount1', 'amount2'],
  tables: { terminations: { entitySet: 'TerminatedDeal' } },
  object: { items: {}, actions: { confirmTermination: 'ConfirmTermination', rejectTermination: 'RejectTermination' } }
};
