import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contractorCopy, hasContractorTranslation } from '../../i18n/contractorMessages';

const sourcePaths = [
  'src/features/contractor/pages/ContractorOverviewPage.tsx',
  'src/features/contractor/pages/ContractorExplorePage.tsx',
  'src/features/contractor/components/ContractorOverviewSmartAttention.tsx',
  'src/features/contractor/components/ContractorWorkIntelligence.tsx',
  'src/features/contractor/components/ContractorTeamWorkerIntelligence.tsx',
  'src/features/contractor/components/ContractorOverviewFinanceIntelligence.tsx',
  'src/features/contractor/components/ContractorOverviewDiscoPulseRibbon.tsx',
  'src/features/contractor/components/ContractorOverviewElectricClock.tsx',
  'src/features/contractor/components/ContractorCreateTeamWorkflow.tsx',
  'src/features/contractor/components/ContractorDeleteTeamButton.tsx',
];

for (const path of sourcePaths) {
  const source = readFileSync(resolve(process.cwd(), path), 'utf8');
  assert.match(source, /useLanguage/, `${path} must read the account language`);
  assert.match(source, /contractorCopy/, `${path} must use the Contractor Urdu dictionary`);

  for (const match of source.matchAll(/\bc\(\s*(['"])(.*?)\1\s*\)/g)) {
    const key = match[2];
    assert.notEqual(
      contractorCopy('ur', key),
      key,
      `Missing Contractor Urdu translation "${key}" in ${path}`,
    );
  }
}

const dynamicCases = [
  'Largest open workload: Team 12 · Stitching.',
  'Open team workload is still present.',
  'Current real records do not identify an outstanding command-center condition.',
  'PKR 12,500 remains due',
  'PKR 12,500 receivable remains due and PKR 4,250 worker obligations remain open.',
  'PKR 12,500 remains due on contractor receivables.',
  'PKR 4,250 remains due across team worker payables.',
  '82.50% payment coverage across all teams.',
  '82.50% collection coverage',
  '82.50% payment coverage',
  '2 / 3 in progress',
  '5 active team workers',
  '5 active workers',
  '1,250 real events · 7d',
  '1,250 TAKEN',
  '950 COMPLETED',
  '300 REMAINING',
  '3/5 TEAMS IN PROGRESS',
  '8 ACTIVE WORKERS',
  'PKR 12,500 RECEIVABLE DUE',
  '82.50% COLLECTION COVERAGE',
  'PKR 8,000 CASH IN',
  'PKR 5,000 CASH OUT',
  'PKR 3,000 NET CASH FLOW',
  'PKR 2,000 WORKER DUE',
  '4 LIVE SIGNALS',
  '300 PCS OPEN',
  '50 pcs open',
  '50 pcs remain',
  'PKR 12,500 COLLECTION PRESSURE',
  'RECEIVABLES COVERED',
  '1 TEAM WITH REMAINING WORK',
  '3 TEAMS WITH REMAINING WORK',
  '1 team with remaining work',
  '3 teams with remaining work',
];

for (const source of dynamicCases) {
  assert.notEqual(
    contractorCopy('ur', source),
    source,
    `Dynamic Contractor copy was not localized: "${source}"`,
  );
}

assert.equal(contractorCopy('en', 'CONTRACTOR OVERVIEW'), 'CONTRACTOR OVERVIEW');
assert.equal(contractorCopy('ur', 'pcs'), 'عدد');
assert.equal(contractorCopy('ur', 'Payment Position'), 'ادائیگی کی صورتحال');
assert.equal(contractorCopy('ur', 'Add Received Amount'), 'وصول شدہ رقم شامل کریں');
assert.equal(contractorCopy('ur', 'Operational Dashboard'), 'آپریشنل ڈیش بورڈ');
assert.equal(contractorCopy('ur', 'Add Team'), 'ٹیم شامل کریں');
assert.equal(contractorCopy('ur', 'Add Entry'), 'اندراج شامل کریں');
const teamDashboardActions = readFileSync(resolve(process.cwd(), 'src/features/contractor/pages/ContractorTeamDashboardPage.tsx'), 'utf8');
assert.match(teamDashboardActions, /CONTRACTOR TEAM WORKSPACE/, 'The retained Contractor Team Dashboard must be explicitly team-scoped');
assert.match(teamDashboardActions, /onClick=\{\(\)=>setNewOpen\(true\)\}>＋ Add Entry/, 'Add Entry must remain available inside the team-scoped Contractor Dashboard');
assert.doesNotMatch(teamDashboardActions, /initialNewEntryOpen|Contractor Personal Dashboard|Add Team/, 'The team dashboard must not expose unscoped personal dashboard or team-creation actions');
const operationalOverview = readFileSync(resolve(process.cwd(), 'src/features/contractor/pages/ContractorOverviewPage.tsx'), 'utf8');
const operationalHeader = operationalOverview.match(/<header className="co5-top">[\s\S]*?<\/header>/)?.[0] ?? '';
assert.doesNotMatch(operationalHeader, /Create Team/, 'Create Team trigger must remain a separate explicit Overview control, not a nested header action');
const contractorAccount = readFileSync(resolve(process.cwd(), 'src/features/contractor/pages/ContractorAccountPage.tsx'), 'utf8');
assert.match(contractorAccount, /view==='create-team'.*initialCreateTeamOpen/s, 'Create Team route must mount the existing overview workflow with its modal open');
assert.match(contractorAccount, /view==='entry'\)return <ContractorOverviewPage/, 'The removed unscoped Add Entry route must resolve to Contractor Overview');
const createTeamWorkflow = readFileSync(resolve(process.cwd(), 'src/features/contractor/components/ContractorCreateTeamWorkflow.tsx'), 'utf8');
assert.match(createTeamWorkflow, /initialOpen.*setOpen\(true\)/s, 'Create Team workflow must support direct opening');
const teamDashboard = readFileSync(resolve(process.cwd(), 'src/features/contractor/pages/ContractorTeamDashboardPage.tsx'), 'utf8');
assert.doesNotMatch(teamDashboard, /initialNewEntryOpen/, 'The unscoped personal Add Entry route must be removed');
assert.match(teamDashboard, /<ContractorNewEntryModal open=\{newOpen\}/, 'Team Add Entry must reuse the existing New Entry modal');
assert.equal(contractorCopy('ur', 'TAKEN PIECES'), 'لیے گئے عدد');
assert.equal(contractorCopy('ur', 'COMPLETED PIECES'), 'مکمل عدد');
assert.equal(contractorCopy('ur', 'REMAINING PIECES'), 'باقی عدد');
assert.equal(contractorCopy('ur', 'Open Team Dashboard'), 'ٹیم ڈیش بورڈ کھولیں');
assert.equal(contractorCopy('ur', 'Unassigned'), 'غیر مختص');
assert.equal(contractorCopy('ur', 'Company → Contractor'), 'کمپنی → کنٹریکٹر');
assert.notEqual(contractorCopy('ur', 'The payment is recorded as a real Stage 2 contractor finance transaction for this selected team.'), 'The payment is recorded as a real Stage 2 contractor finance transaction for this selected team.');
assert.equal(contractorCopy('ur', 'completed pieces'), 'مکمل تعداد');
for (const source of ['50 pcs open', '50 pcs remain', '300 PCS OPEN']) {
  const translated = contractorCopy('ur', source);
  assert.match(translated, /عدد/, `Piece counts must use Urdu عدد: ${source}`);
  assert.doesNotMatch(translated, /ٹکڑے|حصے/, `Legacy or ambiguous piece unit remains: ${source}`);
}
assert.equal(contractorCopy('ur', 'A team name entered by a user'), 'A team name entered by a user');
assert.equal(hasContractorTranslation('ur', 'CONTRACTOR OVERVIEW'), true);
assert.equal(hasContractorTranslation('ur', 'A team name entered by a user'), false);
assert.equal(hasContractorTranslation('ur', 'PKR 12,500 remains due'), true);

const overview = readFileSync(resolve(process.cwd(), sourcePaths[0]), 'utf8');
assert.match(overview, /\{c\(error\)\}/, 'Overview load errors must use Urdu copy');
assert.match(overview, /\{deletedTeamName\} \{c\('has been permanently removed\.'\)\}/, 'User-entered team names must remain intact while the surrounding status is translated');

const ticker = readFileSync(resolve(process.cwd(), 'src/features/contractor/components/ContractorOverviewDiscoPulseRibbon.tsx'), 'utf8');
assert.match(ticker, /className="codpr-track" dir=\{direction\}/, 'Ticker text locale must follow the active locale');
assert.match(ticker, /\.codpr-window\{[^}]*direction:ltr/, 'Ticker viewport must keep a left-to-right physical origin in RTL so the translated track does not start outside the clipping window');
assert.match(ticker, /\.codpr-track\{[^}]*direction:ltr;flex-direction:row/, 'Ticker copies must keep physical sequence order so each next copy follows the previous one in RTL');
assert.match(ticker, /dir=\{direction\}/, 'Ticker container must anchor its label and content according to locale direction');
assert.match(ticker, /getLocaleDefinition\(language\)\.direction/, 'Ticker direction must come from shared locale metadata');
assert.match(ticker, /className="codpr-item-text" dir="auto"/, 'Each ticker message must resolve its own Urdu/English text direction');
assert.match(ticker, /unicode-bidi:isolate/, 'Mixed Urdu, Latin currency and numeric values must be isolated as one readable text run');
assert.match(ticker, /className="codpr-cycle"/, 'Ticker content must be repeated as measured full cycles');
assert.match(ticker, /Math\.max\(2, Math\.ceil\(viewportWidth \/ cycleWidth\) \+ 2\)/, 'Ticker must use the same viewport-measured repeat strategy as the working English clock ticker');
assert.match(ticker, /const translateX = -offset/, 'Contractor ribbon must keep the existing continuous leftward movement so each repeated result enters before the previous one exits');
assert.match(ticker, /\}, \[direction\]\);/, 'Ticker animation loop must remain mounted across content and repeat-count updates');
assert.match(ticker, /new ResizeObserver\(measure\)/, 'Ticker copies must be recalculated when the viewport or translated content width changes');
assert.ok(ticker.includes("track.style.transform = 'translate3d(' + translateX + 'px,0,0)'"), 'Ticker must apply the direction-aware translateX value to the track');
assert.match(ticker, /Math\.min\(32, Math\.max\(0, now - last\)\)/, 'Ticker animation must cap frame deltas to avoid visible jumps after dropped frames');
assert.match(ticker, /return \[\.\.\.workItems, \.\.\.financeItems, \.\.\.healthItems\]/, 'Ticker must stream Work, Finance and Health results in one continuous queue instead of replacing the full strip by channel');
assert.doesNotMatch(ticker, /setChannel|type Channel/, 'Ticker must not swap the entire visible result sequence at cycle boundaries');
assert.match(ticker, /if \(cycleWidth > 0\) offset = \(offset \/ cycleWidth\) \* measuredWidth;/, 'Ticker must preserve its current travel progress when translated content changes width');
assert.match(ticker, /let offset = 0;[\s\S]*?let cycleWidth = 0;/, 'Ticker must keep animation offset and measured width inside the active animation lifecycle');
assert.match(ticker, /return \(\) => cancelAnimationFrame\(frame\);/, 'Ticker must cancel the previous animation frame before starting a new content or direction lifecycle');

const clock = readFileSync(resolve(process.cwd(), 'src/features/contractor/components/ContractorOverviewElectricClock.tsx'), 'utf8');
assert.match(clock, /className="coec-track" dir=\{direction\}/, 'Clock ticker text locale must follow the active locale');
assert.match(clock, /\.coec-window\{[^}]*direction:ltr/, 'Clock viewport must keep a left-to-right physical origin in RTL so the translated track does not start outside the clipping window');
assert.match(clock, /\.coec-track\{[^}]*direction:ltr;flex-direction:row/, 'Clock ticker copies must keep physical sequence order in RTL so the next copy follows without a gap');
assert.match(clock, /dir=\{direction\}/, 'Clock container must anchor the LIVE label and clock according to locale direction');
assert.match(clock, /const translateX = offset - cycleWidth/, 'Clock ticker must preserve the existing English movement direction for both English and Urdu');
assert.match(clock, /className="coec-cycle"/, 'Clock ticker must repeat measured content cycles');
assert.match(clock, /Math\.ceil\(viewportWidth \/ cycleWidth\) \+ 2/, 'Clock ticker must fill the viewport regardless of Urdu text width');
assert.match(clock, /new ResizeObserver\(measure\)/, 'Clock ticker must recalculate repetitions after resize');
assert.match(clock, /Math\.min\(32, Math\.max\(0, timestamp - last\)\)/, 'Clock animation must cap frame deltas to avoid dropped-frame jumps');
assert.match(clock, /const measuredWidth = firstCycle\.getBoundingClientRect\(\)\.width;[\s\S]*?if \(cycleWidth > 0\) offset = \(offset \/ cycleWidth\) \* measuredWidth;[\s\S]*?cycleWidth = measuredWidth;/, 'Clock animation must preserve travel progress when date, weather or translated content changes width');
assert.match(clock, /\}, \[direction\]\);/, 'Clock animation loop must remain mounted across date, weather and repeat-count updates');
assert.match(clock, /className="coec-item-text" dir="auto"/, 'Clock ticker messages must resolve Urdu/English direction independently');
assert.match(clock, /useMemo\(\(\) => \[`📅 \$\{date\}`, weatherLine\], \[date, weatherLine\]\)/, 'Clock ticker must stream Date and Weather directly without inserting an unrelated third message between them');
assert.match(clock, /const speed = 32;/, 'Clock Date and Weather ticker must use the improved continuous scroll speed');
assert.match(clock, /unicode-bidi:isolate/, 'Clock ticker must isolate mixed date, time, weather and Latin units');

const createTeam = readFileSync(resolve(process.cwd(), 'src/features/contractor/components/ContractorCreateTeamWorkflow.tsx'), 'utf8');
assert.match(createTeam, /className=\"co5-create-team\"/, 'Overview must expose a real Create Team button');
assert.doesNotMatch(createTeam, /MutationObserver|querySelector|work-social:create-team/, 'Create Team must not depend on DOM interception');
assert.match(createTeam, /onCreated\?\.\(\)/, 'A successful team creation must refresh the retained Overview');
assert.doesNotMatch(createTeam, /setError\(insertError\.message/, 'Raw backend error text must not leak into the translated UI');

const contractorExplore = readFileSync(resolve(process.cwd(), 'src/features/contractor/pages/ContractorExplorePage.tsx'), 'utf8');
assert.match(contractorAccount, /view==='explore'.*ContractorExplorePage/s, 'Explore must be reachable through the existing Contractor Account route');
assert.match(operationalOverview, /view=explore/, 'Contractor Overview must expose the Explore entry point');
assert.match(contractorExplore, /new URLSearchParams\(\{ view \}\)/, 'Explore must build route queries through the shared navigation helper');
assert.doesNotMatch(contractorExplore, /Contractor Account Settings|Contractor Account Setup|item\('Contractor Account Settings'|item\('Contractor Account Setup'/, 'Account Settings and Account Setup must not appear in the Explore directory inventory.');
assert.doesNotMatch(contractorExplore, /item\('Contractor Overview'/, 'Contractor Overview must not appear in Explore because it remains available in footer navigation.');
assert.doesNotMatch(contractorExplore, /Contractor Trash|item\('Contractor Trash'/, 'Contractor Trash must not appear in Explore because Trash is already available inside each team workspace.');
assert.doesNotMatch(contractorAccount, /ContractorTrashPage|view==='trash'|new Set\(\[[^\]]*'trash'/, 'The duplicate contractor-level Trash screen and route must be removed.');
const contractorRouter = readFileSync(resolve(process.cwd(), 'src/app/Router.tsx'), 'utf8');
assert.match(contractorRouter, /pathname==='\/work\/trash' && accountMode==='contractor'[\s\S]*?initialView="trash"/, 'Legacy /work/trash deep links must pass through the retired view guard and return to Contractor Overview.');
const contractorTeamPage = readFileSync(resolve(process.cwd(), 'src/features/contractor/pages/ContractorTeamPage.tsx'), 'utf8');
assert.match(contractorTeamPage, /import \{ ContractorTeamTrash \}/, 'Worker-submitted Team Work Trash must remain available.');
assert.match(contractorTeamPage, /<ContractorTeamTrash teamNumber=\{parsedTeamNumber\}/, 'Worker Team Trash must remain mounted inside the selected team workspace.');
assert.match(teamDashboard, /q=q\.eq\('team_id',team\.id\);countQuery=countQuery\.eq\('team_id',team\.id\)/, 'Contractor-created work Trash must remain scoped to the selected team.');
assert.match(teamDashboard, /restore_contractor_work_entry_from_trash/, 'Team-scoped Contractor Work Trash restore must remain intact.');
assert.match(teamDashboard, /permanently_delete_contractor_work_entry_from_trash/, 'Team-scoped Contractor Work Trash permanent deletion must remain intact.');
const contractorNavigation = readFileSync(resolve(process.cwd(), 'src/features/worker/components/WorkerNavigation.tsx'), 'utf8');
assert.match(contractorNavigation, /\{ path: '\/work\/contractor\?view=overview', label: 'Overview'/, 'Removing Overview from Explore must preserve the Contractor Overview footer navigation.');
assert.match(contractorAccount, /!view\|\|view==='overview'/, 'Removing Overview from Explore must preserve the actual Contractor Overview route.');
assert.match(contractorAccount, /view==='settings'\|\|view==='setup'/, 'Removing account routes from Explore must preserve their direct account-level screens.');
assert.doesNotMatch(contractorExplore, /'create-team'/, 'Create Team must remain available through the Overview route, not the Explore directory inventory.');
for (const route of ["'team-dashboard'", "'team-work'", "'team-finance'"]) {
  assert.ok(contractorExplore.includes(route), `Explore inventory must expose existing route ${route}`);
}
assert.doesNotMatch(contractorExplore, /'team-settings'/, 'Team Settings must be accessed through the Teams Settings accordion, not the Explore directory.');
assert.match(contractorAccount, /Teams Settings[\s\S]*?team-settings&team=\$\{team\.team_number\}&from=account-settings/, 'Teams Settings accordion must list each owned team and open its existing Team Settings screen.');
assert.match(contractorExplore, /<details className="cx-team"/, 'Each owned team must use the modern expandable workspace accordion');
assert.match(contractorExplore, /cx-team-chevron/, 'The team accordion must show a clear animated expand/collapse indicator');
assert.match(contractorExplore, /cx-route.*onClick=\{\(\) => open\(view, teamNumber, section\)\}/s, 'Selecting a workflow row must open its existing screen directly');
assert.match(contractorExplore, /'team-work', team\.team_number, '♙', 'members'/, 'Team Members must deep-link to the real members dialog');
assert.match(contractorExplore, /'team-finance', team\.team_number, '⇄', 'payment-distribution'/, 'Team Payment Distribution must deep-link to its nested finance section');
assert.doesNotMatch(contractorExplore, /Operational Dashboard|Contractor Personal Dashboard|Contractor Finance|Team Worker Overview|Legacy Team Workspace Route|Add Entry workflow/, 'Explore must not advertise redundant standalone screens or legacy routes');
assert.doesNotMatch(contractorExplore, /Open existing screen|cx-item-body|<details className="cx-item"/, 'Explore must not require a redundant Open existing screen button or nested disclosure for each workflow');
assert.doesNotMatch(contractorExplore, /Audit note|Explore exposes existing routes/, 'Internal audit guidance must not appear in the user-facing Explore screen');
assert.match(contractorExplore, /cx-route-copy/, 'Workflow destinations must be presented as compact descriptive route rows');
assert.match(contractorExplore, /get_contractor_overview_phase4/, 'Explore must reuse the existing contractor-owned teams overview source');

console.log('Contractor Overview Urdu localization contracts passed.');
