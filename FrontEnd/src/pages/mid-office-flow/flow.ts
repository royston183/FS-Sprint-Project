// How Mid Office works: the forward deal's path through MO001–MO006, one step per phase, every box a link to its screen.
// Only steps, statuses and actions that exist in the Mid Office modules; Back Office steps are hand-offs (no link).
import type { FlowStep } from '@/lib/dashboard/types';
import type { ScreenTarget } from '@/lib/report/types';

const screen = (module: string, label: string): ScreenTarget => ({ kind: 'screen', module, filters: {}, label });

/** The four phases, in order: each step opens its main screen, each item names the action and the status move it makes. */
export const MID_OFFICE_FLOW: FlowStep[] = [
  {
    label: 'Request to deal', title: 'Send Request to 360T', note: 'Confirmed hedge requests go to 360T for pricing.', tone: 'blue',
    drill: screen('mo001', 'Open Send Request to 360T'),
    items: [
      { name: 'Send to 360T', tag: '02 → 05', drill: screen('mo001', 'Open Send Request to 360T') },
      { name: 'Back Office creates the forward deal', tag: '→ 07 (hand-off)' }
    ]
  },
  {
    label: 'Confirmation', title: 'Forward Deal Confirmation', note: "The MT300 goes to the bank and the bank's reply is compared field by field.", tone: 'amber',
    drill: screen('mo002', 'Open Forward Deal Confirmation'),
    items: [
      { name: 'Generate MT300', tag: '07 → 08', drill: screen('mo002', 'Open Forward Deal Confirmation') },
      { name: 'Check Bank Reply', tag: '08 → 09', drill: screen('mo002', 'Open Forward Deal Confirmation') },
      { name: 'Confirm Deal', tag: '09 → 10', drill: screen('mo002', 'Open Forward Deal Confirmation') },
      { name: 'Send for Correction', tag: '→ 11', drill: screen('mo002', 'Open Forward Deal Confirmation') },
      { name: 'Send Back to Bank', tag: '→ 12', drill: screen('mo002', 'Open Forward Deal Confirmation') },
      { name: 'MO Monitor tracks every deal', tag: 'read only', drill: screen('mo004', 'Open MO Monitor') }
    ]
  },
  {
    label: 'Termination', title: 'Termination Confirmation', note: 'Deals terminated by Back Office are confirmed or sent back.', tone: 'red',
    drill: screen('mo003', 'Open Termination Confirmation'),
    items: [
      { name: 'Back Office terminates the deal', tag: '→ 14 (hand-off)' },
      { name: 'Confirm Termination', tag: '14 → 15', drill: screen('mo003', 'Open Termination Confirmation') },
      { name: 'Reject Termination', tag: '14 → 10', drill: screen('mo003', 'Open Termination Confirmation') }
    ]
  },
  {
    label: 'Settlement', title: 'Forward Settlement', note: 'Forwards are settled early, cash-settled or rolled over, then approved.', tone: 'green',
    drill: screen('mo005', 'Open Forward Settlement'),
    items: [
      { name: 'Premature Settlement', tag: '→ 05', drill: screen('mo005', 'Open Forward Settlement') },
      { name: 'Premature Cash Settlement', tag: '→ 05', drill: screen('mo005', 'Open Forward Settlement') },
      { name: 'Rollover (product type 40A only)', tag: '→ 05', drill: screen('mo005', 'Open Forward Settlement') },
      { name: 'Approve', tag: '05 → 06', drill: screen('mo006', 'Open Forward Settlement Confirmation') },
      { name: 'Reject (balance returns to Forward Settlement)', tag: '05 → 07', drill: screen('mo006', 'Open Forward Settlement Confirmation') }
    ]
  }
];
