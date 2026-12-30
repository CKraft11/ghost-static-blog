const TZ = 'America/Chicago';

export function formatDate(iso: string, style: 'short' | 'long' = 'long'): string {
  const d = new Date(iso);
  return style === 'short'
    ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: TZ })
    : d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
}
