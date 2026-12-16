// No Mid Office OData service exists yet (APPLICATION.md Open question 2): the service, entity set, navigation and action
// names are placeholders, replaced by generate_contract from $metadata once the read-only RAP service is published.
import type { ODataContract } from '@/modules/types';
import { MO_PENDING_SERVICE } from '../mid-office/lookups';

export const contract: ODataContract = {
  service: MO_PENDING_SERVICE, naming: 'pascal', etag: true,
  numbers: ['amount1', 'amount2', 'spotRate', 'swapPoints', 'forwardRate', 'utilised', 'cancelled', 'rolled', 'amount', 'allInRate', 'nettingSpot', 'nettingAllIn', 'gainLoss', 'seq'],
  tables: {
    forwards: { entitySet: 'ForwardSettlement' }, utilisations: { entitySet: 'PrematureSettlement' },
    cancellations: { entitySet: 'CashSettlement' }, rollovers: { entitySet: 'Rollover' }
  },
  object: {
    items: { utilisations: { navigation: '_Utilisations' }, cancellations: { navigation: '_Cancellations' }, rollovers: { navigation: '_Rollovers' } },
    actions: { settle: 'PrematureSettlement', cashSettle: 'PrematureCashSettlement', rollover: 'Rollover' }
  }
};
