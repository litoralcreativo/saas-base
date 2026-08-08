import { cn } from "@saas/ui/lib/utils";
import { Badge } from "@saas/ui/badge";
import { Progress } from "@saas/ui/progress";

export type UsageValue = {
  key: string;
  limit: number;
  periodUsed: number;
  walletBalance: number;
  remaining: number;
  unlimited: boolean;
};

type Props = {
  label: string;
  usage: UsageValue;
  usedLabel: string;
  walletLabel: string;
  unlimitedLabel: string;
  notAvailableLabel: string;
  className?: string;
};

export function UsageMeter({
  label,
  usage,
  usedLabel,
  walletLabel,
  unlimitedLabel,
  notAvailableLabel,
  className,
}: Props) {
  const { limit, periodUsed, walletBalance, remaining, unlimited } = usage;

  if (limit === 0) {
    return (
      <div className={cn("flex items-center justify-between gap-4", className)}>
        <div>
          <p className="text-sm font-semibold">{label}</p>
          <p className="text-muted-foreground text-sm">{notAvailableLabel}</p>
        </div>
        <Badge variant="destructive">0</Badge>
      </div>
    );
  }

  const ratio = unlimited ? 0 : Math.min(periodUsed / Math.max(limit, 1), 1);

  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">{label}</p>
          <p className="text-muted-foreground text-sm">
            {unlimited ? unlimitedLabel : `${usedLabel}: ${periodUsed} / ${limit}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {walletBalance > 0 && (
            <Badge variant="secondary">
              {walletLabel}: +{walletBalance}
            </Badge>
          )}
          <span className="text-muted-foreground text-sm">{unlimited ? "" : `${remaining}`}</span>
        </div>
      </div>
      {!unlimited && (
        <Progress value={ratio * 100} className={ratio >= 1 ? "bg-destructive/20" : undefined} />
      )}
    </div>
  );
}
