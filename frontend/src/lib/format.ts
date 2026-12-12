export function formatCurrencyINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatEventDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function formatCountdown(iso: string): {
  label: string;
  withinCutoff: boolean;
  hoursRemaining: number;
} {
  const diffMs = new Date(iso).getTime() - Date.now();
  const hoursRemaining = diffMs / (1000 * 60 * 60);
  const withinCutoff = hoursRemaining < 24;

  if (diffMs <= 0) {
    return { label: 'Event started', withinCutoff: true, hoursRemaining: 0 };
  }

  const totalHours = Math.floor(hoursRemaining);
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (days >= 1) {
    return {
      label: `Starts in ${days}d ${remHours}h`,
      withinCutoff,
      hoursRemaining,
    };
  }

  return {
    label: `Starts in ${totalHours}h ${minutes}m`,
    withinCutoff,
    hoursRemaining,
  };
}
