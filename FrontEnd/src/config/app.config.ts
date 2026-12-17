/** Brand and login texts. Change these to re-brand the workspace; every screen reads them from here. */
export const APP = {
  name: 'FX Structure',
  subtitle: 'Foreign Exchange Management System',
  crumbRoot: 'Home',
  workspaceLabel: 'FX Treasury',
  workspaceNote: 'Front, Mid and Back Office',
  footerVersion: 'Version 0.1',
  logo: '/logo.png',
  login: {
    kicker: 'Foreign exchange treasury',
    headline: ['One Place For Every', 'Foreign Exchange Deal.'],
    intro:
      'FX Structure follows a foreign exchange deal from the business unit hedge request to settlement. The Front Office, Mid Office and Back Office each get their own applications, and Reporting is shared by all three.',
    benefits: [
      ['Your Office', 'Only the applications of your role'],
      ['Shared Reports', 'Open positions for every office'],
      ['One Look', 'The same design on every screen']
    ],
    flowTitle: 'The Deal Cycle',
    flow: [
      ['01', 'Request', 'Business Unit Hedge'],
      ['02', 'Execute', 'Approve & Confirm'],
      ['03', 'Settle', 'With The Bank'],
      ['04', 'Review', 'Value & Report']
    ],
    capabilities: [
      ['Front Office', ['Hedge Requests', 'Deal Approval', 'Request Confirmation']],
      ['Mid Office', ['Trade Execution', 'Deal Confirmation', 'Settlement']],
      ['Back Office', ['Deal Creation', 'Bank Settlement', 'Valuation & Payment']]
    ]
  }
} as const;
