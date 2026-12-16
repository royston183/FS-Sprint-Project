/** Brand and login texts. Change these to re-brand the workspace; every screen reads them from here. */
export const APP = {
  name: 'FX Structure',
  subtitle: 'SAP Business Workspace',
  crumbRoot: 'FX Structure',
  workspaceLabel: 'SAP Workspace',
  workspaceNote: 'SAP-connected applications',
  footerVersion: 'Workspace v0.1',
  logo: '/logo.png',
  login: {
    kicker: 'SAP S/4HANA · OData V4 RAP Services',
    headline: ['Run SAP Processes.', 'In A Modern Workspace.'],
    intro:
      'One workspace for your SAP applications: sign in to the workspace, then maintain master data, review reports and act on SAP business objects through released OData V4 RAP services, reached through the SAP relay with your own SAP account.',
    benefits: [
      ['Connected', 'Live SAP data via the relay'],
      ['Your Account', 'Your SAP user and roles'],
      ['Consistent', 'One design for every app']
    ],
    flowTitle: 'The Workspace Cycle',
    flow: [
      ['01', 'Sign In', 'To The Workspace'],
      ['02', 'Find', 'Applications & Folders'],
      ['03', 'Maintain', 'Validated Before Saving'],
      ['04', 'Save', 'To SAP Via The Relay']
    ],
    capabilities: [
      ['Data', ['Master Data Maintenance', 'Excel Paste & Bulk Edit', 'Search & Filters']],
      ['SAP', ['OData V4 RAP', 'CSRF & ETag Handling', 'Atomic Batch Saves']],
      ['Workspace', ['Light & Dark Themes', 'Your SAP Authorizations', 'Audit Stamps']]
    ]
  }
} as const;
