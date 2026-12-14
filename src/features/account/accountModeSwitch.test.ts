import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const salaryApi = readFileSync('src/features/worker/api/salary.ts', 'utf8');
const accountModeSwitch = readFileSync('src/features/account/components/AccountModeSwitchCard.tsx', 'utf8');
const workerSettings = readFileSync('src/features/worker/components/WorkerSettings.tsx', 'utf8');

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
console.log('Account mode worker profile lookup regression passed.');
