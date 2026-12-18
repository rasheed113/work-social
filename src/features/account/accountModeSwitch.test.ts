import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const salaryApi = readFileSync('src/features/worker/api/salary.ts', 'utf8');
const accountModeSwitch = readFileSync('src/features/account/components/AccountModeSwitchCard.tsx', 'utf8');
const workerSettings = readFileSync('src/features/worker/components/WorkerSettings.tsx', 'utf8');
const app = readFileSync('src/app/App.tsx', 'utf8');
const persistence = readFileSync('src/features/account/accountModePersistence.ts', 'utf8');
const contractorPage = readFileSync('src/features/contractor/pages/ContractorAccountPage.tsx', 'utf8');

assert.match(accountModeSwitch, /setWorkerType\(profileId, value\)/, 'mode switch passes the authenticated profile ID');
assert.ok(
  workerSettings.includes("<AccountModeSwitchCard currentMode={isSalaryPerson ? 'salary_person' : 'contract'} profileId={profileId ?? ''}"),
  'Worker Settings must pass the authenticated profile ID, not worker_profiles.id',
);
assert.ok(
  !workerSettings.includes('profileId={workerProfile.id}'),
  'Worker Settings must not pass the worker row ID as the account profile ID',
);
assert.match(
  salaryApi,
  /setWorkerType\(profileId: string, workerType: WorkerType\)[\s\S]*?\.eq\('profile_id', profileId\)/,
  'worker mode update must target worker_profiles.profile_id, not worker_profiles.id',
);
assert.match(persistence, /from\('user_settings'\)[\s\S]*select\('work_mode'\)/, 'the account mode must be read from the authenticated profile settings in the database');
assert.match(persistence, /work_mode: mode, email_notifications: true, is_private_account: false/, 'new settings rows must include required notification/privacy defaults when persisting account mode');
assert.match(app, /getSavedAccountMode\(profileId\)/, 'app startup must restore the database-saved account mode');
assert.match(app, /contractor.data \? 'contractor' : worker.data\?\.worker_type/, 'existing Contractor accounts must not fall back to a Worker mode');
assert.doesNotMatch(app, /getLastAccountMode\(profileId\)/, 'local device history must not override the saved account type');
assert.match(contractorPage, /saveAccountMode\(profile.id,'contractor'\)/, 'saving Contractor setup must persist Contractor mode');
console.log('Account mode database persistence regression passed.');
