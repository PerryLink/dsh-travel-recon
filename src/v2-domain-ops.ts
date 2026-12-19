export interface TravelPolicySnapshot {
  readonly snapshotId: string;
  readonly effectiveFrom: string;
  readonly effectiveTo: string;
  readonly hotelNightCapCents: bigint;
  readonly mealDailyCapCents: bigint;
}

export interface TravelExpenseClaim {
  readonly claimId: string;
  readonly category: 'hotel' | 'meal' | 'transport';
  readonly units: number;
  readonly amountText: string;
}

export interface TravelReconLine {
  readonly claimId: string;
  readonly claimedFormatted: string;
  readonly allowedFormatted: string;
  readonly overPolicyFormatted: string;
  readonly compliant: boolean;
}

export interface DomainResultV1<T> {
  readonly schemaVersion: 'DomainResult/v1';
  readonly domain: 'travel-recon';
  readonly pinnedSnapshotId: string;
  readonly data: T;
  readonly warnings: readonly string[];
}

function parseCents(raw: string): bigint {
  const s = raw.trim();
  const paren = s.startsWith('(') && s.endsWith(')');
  const clean = (paren ? s.slice(1, -1) : s).replace(/[,_\s¥$]/g, '');
  const neg = paren || clean.startsWith('-');
  const [w, f = ''] = clean.replace(/^[+-]/, '').split('.');
  const v = BigInt(w ?? '0') * 100n + BigInt(f.padEnd(2, '0').slice(0, 2));
  return neg ? -v : v;
}

function formatCents(v: bigint): string {
  const neg = v < 0n;
  const abs = neg ? -v : v;
  return `${neg ? '-' : ''}${(abs / 100n).toString()}.${(abs % 100n).toString().padStart(2, '0')}`;
}

export function reconcileTravelClaimsV2(
  claims: readonly TravelExpenseClaim[],
  snapshot: TravelPolicySnapshot,
  asOfDate: string,
): DomainResultV1<readonly TravelReconLine[]> {
  const warnings: string[] = [];
  if (asOfDate < snapshot.effectiveFrom || asOfDate > snapshot.effectiveTo) {
    warnings.push(`Travel policy snapshot ${snapshot.snapshotId} is outside effective period.`);
  }
  const lines = claims.map((c) => {
    const claimed = parseCents(c.amountText);
    const cap =
      c.category === 'hotel'
        ? snapshot.hotelNightCapCents * BigInt(c.units)
        : c.category === 'meal'
          ? snapshot.mealDailyCapCents * BigInt(c.units)
          : claimed;
    const over = claimed > cap ? claimed - cap : 0n;
    const allowed = claimed > cap ? cap : claimed;
    return {
      claimId: c.claimId,
      claimedFormatted: formatCents(claimed),
      allowedFormatted: formatCents(allowed),
      overPolicyFormatted: formatCents(over),
      compliant: over === 0n,
    };
  });
  return {
    schemaVersion: 'DomainResult/v1',
    domain: 'travel-recon',
    pinnedSnapshotId: snapshot.snapshotId,
    data: lines,
    warnings,
  };
}
