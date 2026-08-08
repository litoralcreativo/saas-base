import { prisma } from "@saas/db";
import { getUserPlan } from "./plans";

export const WALLET_PERIOD = "wallet";

export interface UsageSummary {
  key: string;
  /** Plan limit: -1 = unlimited, 0 = not available, >0 = cap. */
  limit: number;
  /** Units consumed during the current period (resets each month). */
  periodUsed: number;
  /** Top-up balance that never resets. Consumed before the periodic allowance. */
  walletBalance: number;
  /** Effective remaining units: wallet + (limit - periodUsed). */
  remaining: number;
  unlimited: boolean;
}

export class LimitExceededError extends Error {
  constructor(public readonly usage: UsageSummary) {
    super("Usage limit exceeded");
    this.name = "LimitExceededError";
  }
}

export function isUnlimited(limit: number): boolean {
  return limit === -1;
}

export function getCurrentPeriod(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function effectiveRemaining(limit: number, periodUsed: number, walletBalance: number): number {
  if (isUnlimited(limit)) return -1;
  if (limit === 0) return walletBalance;
  return walletBalance + Math.max(limit - periodUsed, 0);
}

function buildSummary(
  key: string,
  limit: number,
  periodUsed: number,
  walletBalance: number,
): UsageSummary {
  const remaining = effectiveRemaining(limit, periodUsed, walletBalance);
  return {
    key,
    limit,
    periodUsed,
    walletBalance,
    remaining,
    unlimited: remaining === -1,
  };
}

export async function getUsage(userId: string, key: string): Promise<UsageSummary> {
  const plan = await getUserPlan(userId);
  const limit = plan.limits[key] ?? 0;

  const [periodRow, walletRow] = await Promise.all([
    prisma.usageMeter.findUnique({
      where: { userId_key_period: { userId, key, period: getCurrentPeriod() } },
    }),
    prisma.usageMeter.findUnique({
      where: { userId_key_period: { userId, key, period: WALLET_PERIOD } },
    }),
  ]);

  return buildSummary(key, limit, periodRow?.amount ?? 0, walletRow?.amount ?? 0);
}

export async function consumeUsage(userId: string, key: string, amount = 1): Promise<UsageSummary> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Consume amount must be a positive integer.");
  }

  const plan = await getUserPlan(userId);
  const limit = plan.limits[key] ?? 0;
  const period = getCurrentPeriod();

  const summary = await prisma.$transaction(async (tx) => {
    const periodRow = await tx.usageMeter.findUnique({
      where: { userId_key_period: { userId, key, period } },
    });
    const walletRow = await tx.usageMeter.findUnique({
      where: { userId_key_period: { userId, key, period: WALLET_PERIOD } },
    });

    const periodUsed = periodRow?.amount ?? 0;
    const walletBalance = walletRow?.amount ?? 0;

    if (isUnlimited(limit)) {
      await tx.usageMeter.upsert({
        where: { userId_key_period: { userId, key, period } },
        create: { id: crypto.randomUUID(), userId, key, period, amount },
        update: { amount: { increment: amount } },
      });
      return buildSummary(key, limit, periodUsed + amount, walletBalance);
    }

    if (effectiveRemaining(limit, periodUsed, walletBalance) < amount) {
      throw new LimitExceededError(buildSummary(key, limit, periodUsed, walletBalance));
    }

    const fromWallet = Math.min(walletBalance, amount);
    const fromPeriod = amount - fromWallet;

    if (fromWallet > 0) {
      await tx.usageMeter.upsert({
        where: { userId_key_period: { userId, key, period: WALLET_PERIOD } },
        create: {
          id: crypto.randomUUID(),
          userId,
          key,
          period: WALLET_PERIOD,
          amount: walletBalance - fromWallet,
        },
        update: { amount: walletBalance - fromWallet },
      });
    }

    if (fromPeriod > 0) {
      await tx.usageMeter.upsert({
        where: { userId_key_period: { userId, key, period } },
        create: { id: crypto.randomUUID(), userId, key, period, amount: periodUsed + fromPeriod },
        update: { amount: periodUsed + fromPeriod },
      });
    }

    return buildSummary(
      key,
      limit,
      fromPeriod > 0 ? periodUsed + fromPeriod : periodUsed,
      fromWallet > 0 ? walletBalance - fromWallet : walletBalance,
    );
  });

  return summary;
}

export async function addCredits(userId: string, key: string, amount: number): Promise<void> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Credit amount must be a positive integer.");
  }

  await prisma.usageMeter.upsert({
    where: { userId_key_period: { userId, key, period: WALLET_PERIOD } },
    create: { id: crypto.randomUUID(), userId, key, period: WALLET_PERIOD, amount },
    update: { amount: { increment: amount } },
  });
}

export async function assertStockLimit(
  userId: string,
  key: string,
  count: number | (() => Promise<number>),
): Promise<void> {
  const plan = await getUserPlan(userId);
  const limit = plan.limits[key] ?? 0;

  if (isUnlimited(limit)) return;

  const current = typeof count === "function" ? await count() : count;
  if (current >= limit) {
    throw new LimitExceededError(buildSummary(key, limit, current, 0));
  }
}

export async function getUsageForKeys(
  userId: string,
  keys: string[],
): Promise<Record<string, UsageSummary>> {
  const entries = await Promise.all(
    keys.map(async (key) => [key, await getUsage(userId, key)] as const),
  );
  return Object.fromEntries(entries);
}
