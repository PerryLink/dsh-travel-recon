import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcileTravelClaimsV2 } from '../lib/v2-domain-ops.js';

test('reconcileTravelClaimsV2 detects hotel over-policy excess with BigInt precision', () => {
  const res = reconcileTravelClaimsV2(
    [
      { claimId: 'TR-1', category: 'hotel', units: 2, amountText: '1,450.00' },
      { claimId: 'TR-2', category: 'meal', units: 2, amountText: '200.00' },
    ],
    {
      snapshotId: 'trv-2026',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
      hotelNightCapCents: 60000n,
      mealDailyCapCents: 15000n,
    },
    '2026-06-01',
  );
  assert.equal(res.schemaVersion, 'DomainResult/v1');
  assert.equal(res.data[0]?.compliant, false);
  assert.equal(res.data[0]?.overPolicyFormatted, '250.00');
  assert.equal(res.data[1]?.compliant, true);
});
