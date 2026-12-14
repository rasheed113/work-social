import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const salaryApi = readFileSync('src/features/worker/api/salary.ts', 'utf8');
const accountModeSwitch = readFileSync('src/features/account/components/AccountModeSwitchCard.tsx', 'utf8');

assert.match(accountModeSwitch, /setWorkerType\(profileId, value\)/, 'mode switch passes the authenticated profile ID');
assert.match(
  salaryApi,
  /setWorkerType\(profileId: string, workerType: WorkerType\)[\s\S]*?\.eq\('profile_id', profileId\)/,
  'worker mode update must target worker_profiles.profile_id, not worker_profiles.id',
);
console.log('Account mode worker profile lookup regression passed.');
