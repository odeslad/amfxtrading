const ALLOWED = /^(https?:\/\/|mailto:)\S+$/i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

export const isAllowedLink = (url: string): boolean => ALLOWED.test(url);

export function normalizeLink(raw: string): string | null {
  const address = raw.trim();
  if (address === '') return null;
  const url = HAS_SCHEME.test(address) ? address : `https://${address}`;
  return isAllowedLink(url) ? url : null;
}

export function openLink(url: string): void {
  if (isAllowedLink(url)) window.open(url, '_blank', 'noopener,noreferrer');
}
