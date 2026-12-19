// Sample calls for the Whisper demo. Every company, person and number here is made up.

export const NW_SLACK = (hl) => ({
  title: '#deal-northwind', where: 'Slack',
  rows: [
    { msg: ['PN', 'Priya Nair', 'Tue', 'Ravi asked twice how long setup takes.'] },
    { msg: ['TB', 'Tom Berg', 'Tue', 'Heads up: their finance team freezes new spend on Jan 15.'], hl: hl === 1 },
    { msg: ['PN', 'Priya Nair', 'Wed', 'I can run a pilot setup call any morning this week.'], hl: hl === 2 },
  ],
});
const NW_DEAL = {
  title: 'Northwind Logistics', where: 'HubSpot · Deal',
  rows: [
    { head: ['NL', 'Northwind Logistics', 'Freight · 420 people · Rotterdam'] },
    { fields: [['Stage', 'Discovery'], ['Amount', '€48,000']] },
    { fields: [['Close date', 'Jan 15'], ['Owner', 'You']], hl: true },
    { text: 'Last touch: intro call with Dana Moss, Dec 2.' },
  ],
};
export const NW_PLAYBOOK = {
  title: 'Pilot playbook', where: 'Google Docs',
  rows: [
    { h6: 'When to offer it' },
    { h: 'Timing is the objection' },
    { text: 'Offer the 14-day pilot when a deadline is close. Setup is one call, and most teams are live within two weeks.', hl: true },
    { text: 'Bring a solutions engineer to the first setup call.' },
  ],
};

export const NORTHWIND = {
  id: 'northwind', name: 'Northwind Logistics', meeting: 'Discovery', short: 'Northwind',
  people: {
    D: { name: 'Dana Moss', ini: 'DM', role: 'VP Operations' },
    R: { name: 'Ravi Kumar', ini: 'RK', role: 'IT lead' },
  },
  ended: [{ k: 'Agreed', t: '14-day pilot, live before Jan 15' }, { k: 'Next step', t: 'Priya runs setup with Ravi’s team', m: 'Thu 10:00' }, { k: 'You owe', t: 'Recap to Dana', m: 'Within the hour' }],
  duration: '24 min',
  before: [
    { t: 'island', size: 'compact', pose: 'idle', verb: '', obj: 'Northwind call in 2 min' },
    { t: 'wait', ms: 1300 },
    { t: 'look', app: 'hubspot', pose: 'laptop', open: 'Opening the deal', tab: NW_DEAL, found: '€48,000 · closes Jan 15' },
    {
      t: 'look', app: 'linkedin', pose: 'search', open: 'Looking up Dana Moss', found: 'Dana joined 4 months ago',
      tab: { title: 'Dana Moss', where: 'LinkedIn · Profile', rows: [{ banner: 'Dana Moss' }, { head2: ['Dana Moss', 'VP Operations at Northwind Logistics'] }, { text: 'Joined Northwind 4 months ago, after running a warehouse team.', hl: true }, { text: 'Posted last week: “Our Q1 goal is one system for every dock.”' }] },
    },
    { t: 'look', app: 'slack', pose: 'laptop', open: 'Opening Slack', tab: NW_SLACK(1), found: 'Their budget freezes on Jan 15' },
    { t: 'look', app: 'googledocs', pose: 'read', open: 'Opening the Pilot playbook', tab: NW_PLAYBOOK, found: '14-day pilot, live in two weeks' },
    {
      t: 'card', ms: 5200, spec: {
        kind: 'brief', title: 'Three things before you join', btn: 'Join call', note: 'Ready 2 min early',
        bullets: [['linkedin', 'Dana is 4 months in and owns the rollout.'], ['slack', 'Their finance team freezes new spend on Jan 15.'], ['googledocs', 'If timing comes up, lead with the 14-day pilot.']],
      },
    },
    { t: 'uncard' },
  ],
  during: [
    { t: 'island', size: 'compact', pose: 'listen', verb: '', obj: 'Listening', bars: true },
    { t: 'wait', ms: 900 },
    { t: 'say', who: 'R', text: 'Honestly, the bigger worry is rollout. Our last tool took a full quarter to set up.' },
    { t: 'note', pose: 'write', verb: 'Noted', obj: 'Rollout is Ravi’s main worry', log: ['Noted', 'Rollout is Ravi’s main worry'], ms: 1700 },
    { t: 'say', who: 'Y', text: 'That makes sense. What would a good first month look like for your team?' },
    { t: 'say', who: 'D', text: 'If we sign, it has to fit before the budget freeze in January. Otherwise it slips to Q2.' },
    { t: 'note', pose: 'think', verb: 'Heard', obj: '“budget freeze in January”', ms: 1000, keep: true },
    { t: 'look', app: 'slack', pose: 'laptop', open: 'Checking Slack', tab: NW_SLACK(1), found: 'The freeze starts Jan 15', quick: true },
    { t: 'look', app: 'googledocs', pose: 'book', open: 'Opening the Pilot playbook', tab: NW_PLAYBOOK, found: 'Live within two weeks', quick: true },
    {
      t: 'card', ms: 2600, spec: {
        kind: 'whisper', title: 'Offer the 14-day pilot.', body: 'It starts before the Jan 15 freeze, and Ravi’s team can be live in two weeks.',
        sources: [
          { app: 'slack', label: '#deal-northwind', quote: 'Tom Berg: their finance team freezes new spend on Jan 15.', tab: NW_SLACK(1), found: 'Freeze starts Jan 15' },
          { app: 'hubspot', label: 'Close date', quote: 'Close date is set to Jan 15.', tab: NW_DEAL, found: 'Closes Jan 15' },
          { app: 'googledocs', label: 'Pilot playbook', quote: 'Most teams are live within two weeks.', tab: NW_PLAYBOOK, found: 'Live within two weeks' },
        ],
      },
    },
    { t: 'say', who: 'Y', text: 'What if we start with a 14-day pilot? You’d be live before the freeze, and Ravi sees the rollout first.' },
    { t: 'react', pose: 'cheer', verb: 'You used it', obj: 'Pilot offered', ms: 1500 },
    { t: 'uncard' },
    { t: 'say', who: 'R', text: 'Two weeks would be a first for us. Who would set it up on your side?' },
    { t: 'look', app: 'slack', pose: 'search', open: 'Searching Slack', tab: NW_SLACK(2), found: 'Priya offered to run setup', quick: true },
    {
      t: 'look', app: 'googlecalendar', pose: 'laptop', open: 'Checking Priya’s calendar', found: 'Free Thursday at 10:00', quick: true,
      tab: { title: 'Priya Nair · Thursday', where: 'Google Calendar', rows: [{ h6: 'Thursday' }, { slot: ['09:00', 'Team stand-up'] }, { slot: ['10:00', 'Free for 30 min'], hl: true }, { slot: ['11:00', 'Orbitline check-in'] }] },
    },
    {
      t: 'card', ms: 2400, spec: {
        kind: 'whisper', title: 'Bring in Priya, Thursday at 10.', body: 'She offered to run setup this week, and her calendar is free for 30 minutes.',
        sources: [
          { app: 'slack', label: '#deal-northwind', quote: 'Priya Nair: I can run a pilot setup call any morning this week.', tab: NW_SLACK(2), found: 'Priya offered to run setup' },
          { app: 'googlecalendar', label: 'Priya’s calendar', quote: 'Thursday 10:00 to 10:30 is free.' },
        ],
      },
    },
    { t: 'say', who: 'Y', text: 'Our solutions engineer, Priya, runs these. Could she join you on Thursday at ten?' },
    { t: 'uncard' },
    { t: 'say', who: 'D', text: 'Thursday works. Send me what you need from us, and we’ll get Ravi’s team ready.' },
    { t: 'note', pose: 'write', verb: 'Noted', obj: 'Next step: setup call Thu 10:00', log: ['Noted', 'Next step: setup call, Thu 10:00'], ms: 1600 },
    { t: 'say', who: 'Y', text: 'Perfect. I’ll send a short recap within the hour. Thanks, both.' },
    { t: 'wait', ms: 700 },
  ],
  after: [
    { t: 'island', size: 'activity', pose: 'idle', verb: 'Call ended', obj: '24 min · 2 next steps' },
    { t: 'endlist' },
    {
      t: 'look', app: 'gmail', pose: 'write', open: 'Drafting your recap', readVerb: 'Writing to Dana and Ravi', found: 'Draft saved',
      type: 'Hi Dana, hi Ravi,\nThanks for today. The plan:\n· 14-day pilot, live before Jan 15\n· Setup call with Priya, Thu 10:00',
      tab: { title: 'Northwind pilot: next steps', where: 'Gmail · Draft', rows: [{ mailTo: 'Dana Moss, Ravi Kumar' }, { mailSubj: 'Northwind pilot: next steps' }, { type: true }] },
    },
    {
      t: 'look', app: 'hubspot', pose: 'laptop', open: 'Updating HubSpot', readVerb: 'Updating', found: 'Stage moved to Pilot', quick: true,
      tab: { title: 'Northwind Logistics', where: 'HubSpot · Deal', rows: [{ head: ['NL', 'Northwind Logistics', 'Freight · 420 people · Rotterdam'] }, { fields: [['Stage', '<s>Discovery</s>Pilot'], ['Amount', '€48,000']], hl: true }, { fields: [['Next step', 'Setup call, Thu 10:00'], ['Close date', 'Jan 15']] }] },
    },
    { t: 'card', ms: 4000, spec: { kind: 'done', title: 'Recap drafted. HubSpot updated.', body: 'Your email to Dana and Ravi is waiting in drafts. The deal moved to Pilot, with Thursday’s call as the next step.', btn: 'Review draft', note: 'Nothing is sent without you' } },
    { t: 'uncard' },
    { t: 'react', pose: 'wave', verb: 'All done', obj: 'See you on the next call', ms: 2200 },
  ],
  ask: [
    {
      q: 'Who signs off on this?', steps: [
        { t: 'look', app: 'hubspot', pose: 'laptop', open: 'Checking contacts', found: 'Dana approves up to €50,000', quick: true, tab: { title: 'Northwind · Contacts', where: 'HubSpot', rows: [{ fields: [['Dana Moss', 'VP Operations'], ['Approves', 'Up to €50,000']], hl: true }, { fields: [['Mira Jansen', 'CFO'], ['Approves', 'Above €50,000']] }, { fields: [['Ravi Kumar', 'IT lead'], ['Role', 'Rollout owner']] }] } },
        { t: 'card', ms: 3600, spec: { kind: 'whisper', title: 'Dana can sign this herself.', body: 'She approves up to €50,000, and this deal is €48,000. No CFO step needed.', sources: [{ app: 'hubspot', label: 'Contacts', quote: 'Dana Moss approves spend up to €50,000.' }] } },
        { t: 'uncard' },
      ],
    },
    {
      q: 'What did they use before?', steps: [
        { t: 'look', app: 'googledocs', pose: 'read', open: 'Opening intro call notes', found: 'Spreadsheets, after a failed rollout', quick: true, tab: { title: 'Northwind intro notes', where: 'Google Docs', rows: [{ h6: 'Dec 2 · intro call' }, { text: 'Tried a routing tool last spring. Setup took a quarter, so they dropped it.' }, { text: 'Back on spreadsheets since August.', hl: true }] } },
        { t: 'card', ms: 3600, spec: { kind: 'whisper', title: 'Spreadsheets, after a tool they dropped.', body: 'Their last tool took a quarter to set up, so they went back to sheets in August.', sources: [{ app: 'googledocs', label: 'Intro notes', quote: 'Back on spreadsheets since August.' }] } },
        { t: 'uncard' },
      ],
    },
  ],
};

const HF_SLACK = {
  title: '#acct-halden', where: 'Slack',
  rows: [
    { msg: ['SO', 'Sam Ortiz', 'Mon', 'Marta mentioned a cheaper quote from another vendor.'], hl: true },
    { msg: ['SO', 'Sam Ortiz', 'Mon', 'Pricing guardrails are in Notion if you need them.'] },
  ],
};
const HF_USAGE = { title: 'Halden Foods · Usage', where: 'Mixpanel', rows: [{ stat: ['Active users', '42', [30, 31, 33, 34, 36, 38, 40, 42]], hl: true }, { text: 'Up from 30 in June.' }] };
const HF_TICKETS = { title: 'Halden Foods · Tickets', where: 'Zendesk', rows: [{ ticket: ['#4812', 'Label printer sync', 'Solved in 6 h'] }, { ticket: ['#4870', 'Export to SAP', 'Solved in 19 h'] }, { text: 'Both filed by Leo Brandt. Rated 5 of 5.', hl: true }] };
const HF_ACCOUNT = { title: 'Halden Foods', where: 'Salesforce · Opportunity', rows: [{ head: ['HF', 'Halden Foods', 'Food production · 180 people · Hamburg'] }, { fields: [['Stage', 'Renewal'], ['Annual value', '€36,000']] }, { fields: [['Renews', 'Feb 1'], ['Notice by', 'Jan 2']], hl: true }] };
const HF_GUARD = { title: 'Pricing guardrails', where: 'Notion', rows: [{ h6: 'Renewals' }, { h: 'Multi-year terms' }, { text: 'Two-year term: up to 8% off list, no approval needed.', hl: true }, { text: 'Above 8%: check with Sam Ortiz first.' }] };

export const HALDEN = {
  id: 'halden', name: 'Halden Foods', meeting: 'Renewal', short: 'Halden',
  people: {
    D: { name: 'Marta Silva', ini: 'MS', role: 'Head of Procurement' },
    R: { name: 'Leo Brandt', ini: 'LB', role: 'Operations manager' },
  },
  ended: [{ k: 'Agreed', t: 'Two-year term at 8% off', m: 'CFO to sign' }, { k: 'You owe', t: 'Proposal to Marta', m: 'Today' }, { k: 'Champion', t: 'Leo Brandt, happy with support' }],
  duration: '19 min',
  before: [
    { t: 'island', size: 'compact', pose: 'idle', verb: '', obj: 'Halden call in 2 min' },
    { t: 'wait', ms: 1300 },
    { t: 'look', app: 'salesforce', pose: 'laptop', open: 'Opening the renewal', tab: HF_ACCOUNT, found: 'Renews Feb 1 · €36,000' },
    { t: 'look', app: 'mixpanel', pose: 'search', open: 'Checking usage', tab: HF_USAGE, found: '42 active users, up from 30' },
    { t: 'look', app: 'slack', pose: 'laptop', open: 'Opening Slack', tab: HF_SLACK, found: 'Marta has a cheaper quote' },
    {
      t: 'card', ms: 5200, spec: {
        kind: 'brief', title: 'Three things before you join', btn: 'Join call', note: 'Ready 2 min early',
        bullets: [['salesforce', 'Renews Feb 1, worth €36,000 a year.'], ['mixpanel', 'Usage is up: 42 active users, from 30 in June.'], ['slack', 'Marta has a cheaper quote. Don’t open with price.']],
      },
    },
    { t: 'uncard' },
  ],
  during: [
    { t: 'island', size: 'compact', pose: 'listen', verb: '', obj: 'Listening', bars: true },
    { t: 'wait', ms: 900 },
    { t: 'say', who: 'D', text: 'We like the product, but another vendor quoted us about 20 percent less.' },
    { t: 'note', pose: 'think', verb: 'Heard', obj: '“20 percent less”', ms: 1000, keep: true },
    { t: 'look', app: 'mixpanel', pose: 'search', open: 'Checking usage', tab: HF_USAGE, found: 'Grew from 30 to 42 people', quick: true },
    { t: 'look', app: 'zendesk', pose: 'read', open: 'Opening support history', tab: HF_TICKETS, found: 'Both tickets solved within a day', quick: true },
    {
      t: 'card', ms: 2600, spec: {
        kind: 'whisper', title: 'Ask what their quote leaves out.', body: 'Their team grew from 30 to 42 people this year, and support solved both tickets within a day.',
        sources: [
          { app: 'mixpanel', label: 'Usage', quote: '42 active users, up from 30 in June.', tab: HF_USAGE, found: '42 active users' },
          { app: 'zendesk', label: 'Tickets', quote: 'Both tickets solved within a day. Rated 5 of 5.', tab: HF_TICKETS, found: 'Solved within a day' },
        ],
      },
    },
    { t: 'say', who: 'Y', text: 'Before we talk numbers, what does the other quote cover? Your team grew to 42 people on it this year.' },
    { t: 'uncard' },
    { t: 'say', who: 'R', text: 'Support is honestly why we stayed last time. The printer fix saved our Monday.' },
    { t: 'note', pose: 'write', verb: 'Noted', obj: 'Leo is a strong champion', log: ['Noted', 'Leo is a strong champion'], ms: 1500 },
    { t: 'say', who: 'D', text: 'If you can do a two-year term, I could take that to finance.' },
    { t: 'note', pose: 'think', verb: 'Heard', obj: '“two-year term”', ms: 900, keep: true },
    { t: 'look', app: 'notion', pose: 'book', open: 'Opening pricing guardrails', tab: HF_GUARD, found: 'Up to 8% off for two years', quick: true },
    {
      t: 'card', ms: 2600, spec: {
        kind: 'whisper', title: 'You can offer up to 8% for two years.', body: 'Your pricing guardrails allow it without approval. Anything above that needs Sam.',
        sources: [{ app: 'notion', label: 'Pricing guardrails', quote: 'Two-year term: up to 8% off list, no approval needed.', tab: HF_GUARD, found: 'Up to 8% off' }, { app: 'slack', label: '#acct-halden', quote: 'Sam Ortiz: pricing guardrails are in Notion.', tab: HF_SLACK, found: 'Guardrails in Notion' }],
      },
    },
    { t: 'say', who: 'Y', text: 'For a two-year term I can take 8 percent off. Would that help with finance?' },
    { t: 'react', pose: 'cheer', verb: 'You used it', obj: 'Within your guardrails', ms: 1400 },
    { t: 'uncard' },
    { t: 'say', who: 'D', text: 'That helps. Send it over and I’ll put it in front of our CFO this week.' },
    { t: 'note', pose: 'write', verb: 'Noted', obj: 'Next step: two-year proposal', log: ['Noted', 'Next step: two-year proposal to Marta'], ms: 1500 },
    { t: 'say', who: 'Y', text: 'I’ll send the proposal today. Thanks, Marta. Thanks, Leo.' },
    { t: 'wait', ms: 700 },
  ],
  after: [
    { t: 'island', size: 'activity', pose: 'idle', verb: 'Call ended', obj: '19 min · 2 next steps' },
    { t: 'endlist' },
    {
      t: 'look', app: 'gmail', pose: 'write', open: 'Drafting the proposal email', readVerb: 'Writing to Marta', found: 'Draft saved',
      type: 'Hi Marta,\nThanks for today. As promised:\n· Two-year renewal from Feb 1\n· 8% off list for the full term',
      tab: { title: 'Halden renewal: two-year option', where: 'Gmail · Draft', rows: [{ mailTo: 'Marta Silva' }, { mailSubj: 'Halden renewal: two-year option' }, { type: true }] },
    },
    {
      t: 'look', app: 'salesforce', pose: 'laptop', open: 'Updating Salesforce', readVerb: 'Updating', found: 'Stage moved to Negotiation', quick: true,
      tab: { title: 'Halden Foods', where: 'Salesforce · Opportunity', rows: [{ head: ['HF', 'Halden Foods', 'Food production · 180 people · Hamburg'] }, { fields: [['Stage', '<s>Renewal</s>Negotiation'], ['Term', '2 years']], hl: true }, { fields: [['Next step', 'Proposal to Marta'], ['Renews', 'Feb 1']] }] },
    },
    { t: 'card', ms: 4000, spec: { kind: 'done', title: 'Proposal drafted. Salesforce updated.', body: 'Your email to Marta is waiting in drafts. The renewal moved to Negotiation, on a two-year term.', btn: 'Review draft', note: 'Nothing is sent without you' } },
    { t: 'uncard' },
    { t: 'react', pose: 'wave', verb: 'All done', obj: 'See you on the next call', ms: 2200 },
  ],
  ask: [
    {
      q: 'When does the contract end?', steps: [
        { t: 'look', app: 'salesforce', pose: 'laptop', open: 'Opening the renewal', tab: HF_ACCOUNT, found: 'Feb 1, notice by Jan 2', quick: true },
        { t: 'card', ms: 3600, spec: { kind: 'whisper', title: 'It ends Feb 1. Notice is due Jan 2.', body: 'A decision before the holidays keeps the renewal simple for both sides.', sources: [{ app: 'salesforce', label: 'Opportunity', quote: 'Renews Feb 1. Notice by Jan 2.' }] } },
        { t: 'uncard' },
      ],
    },
    {
      q: 'Who is our champion?', steps: [
        { t: 'look', app: 'zendesk', pose: 'read', open: 'Opening support history', tab: HF_TICKETS, found: 'Leo filed both tickets', quick: true },
        { t: 'card', ms: 3600, spec: { kind: 'whisper', title: 'Leo Brandt is your champion.', body: 'He filed both support tickets and rated the fixes 5 of 5. Let him tell the support story.', sources: [{ app: 'zendesk', label: 'Tickets', quote: 'Both filed by Leo Brandt. Rated 5 of 5.' }] } },
        { t: 'uncard' },
      ],
    },
  ],
};

export const CALLS = { northwind: NORTHWIND, halden: HALDEN };
