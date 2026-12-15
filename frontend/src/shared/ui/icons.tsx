interface IconProps {
  size?: number;
  color?: string;
}

export function IconEdit({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M10.5 2.5l3 3L5 14H2v-3l8.5-8.5z" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
      <line x1="9" y1="4" x2="12" y2="7" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

export function IconPin({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 2h4l-.5 4 2.5 2.5v1H4v-1L6.5 6 6 2z" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
      <line x1="8" y1="9.5" x2="8" y2="14.5" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconAccount({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2" y="4" width="12" height="9" rx="1" stroke={color} strokeWidth="1.2" />
      <line x1="2" y1="7" x2="14" y2="7" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

export function IconBook({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 3h5a2 2 0 0 1 2 2v9H4a2 2 0 0 1-2-2V3z" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M14 3H9a2 2 0 0 0-2 2v9h5a2 2 0 0 0 2-2V3z" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function IconChart({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polyline points="1,12 5,7 8,10 11,4 15,4" stroke={color} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
      <line x1="1" y1="14" x2="15" y2="14" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

export function IconStats({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="8" width="3" height="6" stroke={color} strokeWidth="1.2" />
      <rect x="6.5" y="4" width="3" height="10" stroke={color} strokeWidth="1.2" />
      <rect x="11" y="1.5" width="3" height="12.5" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

export function IconSignOut({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 2H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" stroke={color} strokeWidth="1.2" strokeLinecap="square" />
      <polyline points="10,5 13,8 10,11" stroke={color} strokeWidth="1.2" strokeLinecap="square" strokeLinejoin="miter" />
      <line x1="13" y1="8" x2="6" y2="8" stroke={color} strokeWidth="1.2" strokeLinecap="square" />
    </svg>
  );
}

export function IconSettings({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="2" y1="4" x2="14" y2="4" stroke={color} strokeWidth="1.2" />
      <line x1="2" y1="8" x2="14" y2="8" stroke={color} strokeWidth="1.2" />
      <line x1="2" y1="12" x2="14" y2="12" stroke={color} strokeWidth="1.2" />
      <circle cx="5" cy="4" r="1.5" fill={color} />
      <circle cx="10" cy="8" r="1.5" fill={color} />
      <circle cx="5" cy="12" r="1.5" fill={color} />
    </svg>
  );
}

export function IconIndicators({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="1" y1="14" x2="15" y2="14" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="3" y1="14" x2="3" y2="6" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="7" y1="14" x2="7" y2="2" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="11" y1="14" x2="11" y2="8" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconFilters({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M1 3h14l-5 6v4l-4 2V9L1 3Z" stroke={color} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function IconRandom({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M1.5 4.5h2.6c1.2 0 2.2.6 2.8 1.6l2.2 3.8c.6 1 1.6 1.6 2.8 1.6h2.6M1.5 11.5h2.6c.9 0 1.7-.4 2.3-1M14.5 4.5h-2.6c-.9 0-1.7.4-2.3 1" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M12.8 2.8l1.7 1.7-1.7 1.7M12.8 9.8l1.7 1.7-1.7 1.7" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconTrendline({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="4" y1="12" x2="12" y2="4" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="3.5" cy="12.5" r="2" stroke={color} strokeWidth="1.2" fill="none" />
      <circle cx="12.5" cy="3.5" r="2" stroke={color} strokeWidth="1.2" fill="none" />
    </svg>
  );
}

export function IconPositions({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="1" y1="4" x2="15" y2="4" stroke={color} strokeWidth="1.2" strokeDasharray="2 2" />
      <line x1="1" y1="8" x2="15" y2="8" stroke={color} strokeWidth="1.2" />
      <line x1="1" y1="12" x2="15" y2="12" stroke={color} strokeWidth="1.2" strokeDasharray="2 2" />
      <rect x="9" y="6" width="6" height="4" fill={color} />
    </svg>
  );
}

export function IconBell({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 2a3.5 3.5 0 0 0-3.5 3.5c0 3-1.5 4-1.5 4h10s-1.5-1-1.5-4A3.5 3.5 0 0 0 8 2z" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M6.8 13.5a1.3 1.3 0 0 0 2.4 0" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconLock({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="7" width="10" height="7" rx="1" stroke={color} strokeWidth="1.2" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

export function IconUnlock({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="7" width="10" height="7" rx="1" stroke={color} strokeWidth="1.2" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 4.9-.7" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconFib({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="2.5" y1="4" x2="13.5" y2="4" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="2.5" y1="8" x2="10.5" y2="8" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="2.5" y1="12" x2="7.5" y2="12" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="2.5" y1="13.5" x2="13.5" y2="2.5" stroke={color} strokeWidth="0.8" strokeDasharray="1.5 1.5" />
    </svg>
  );
}

export function IconEmaTrades({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 11c3-5 5-5 7-1s3 2 5-5" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M2 6c3 4 5 4 7 0s3-2 5 4" stroke={color} strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      <line x1="9.5" y1="3" x2="9.5" y2="13" stroke={color} strokeWidth="1" strokeDasharray="1.5 1.5" />
    </svg>
  );
}

export function IconRect({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2.5" y="4" width="11" height="8" stroke={color} strokeWidth="1.2" fill="none" />
    </svg>
  );
}

export function IconSplit({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1.5" y="3" width="5.5" height="10" stroke={color} strokeWidth="1.2" fill="none" />
      <rect x="9" y="3" width="5.5" height="10" stroke={color} strokeWidth="1.2" fill="none" />
    </svg>
  );
}

// Spec 063: split layouts — two charts with a list line in each.
export function IconSplitLayouts({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1.5" y="3" width="5.5" height="10" stroke={color} strokeWidth="1.2" fill="none" />
      <rect x="9" y="3" width="5.5" height="10" stroke={color} strokeWidth="1.2" fill="none" />
      <path d="M3 6.5h2.5M3 9h2.5M10.5 6.5H13M10.5 9H13" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

export function IconRuler({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1.2" y="9.6" width="13" height="4.6" transform="rotate(-33 1.2 9.6)" stroke={color} strokeWidth="1.2" fill="none" />
      <path d="M4.8 7.9l.9 1.4M7.2 6.3l.9 1.4M9.6 4.8l.9 1.4" stroke={color} strokeWidth="1" />
    </svg>
  );
}

export function IconText({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3.5 4.5V3h9v1.5M8 3v10M6.2 13h3.6" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconCross({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 4l8 8M12 4l-8 8" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconCheck({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3.5 8.5l3 3 6-7" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function IconMarkerUp({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 2l4 5h-2.5v7h-3V7H4z" fill={color} />
    </svg>
  );
}

export function IconMarkerDown({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 14l4-5h-2.5V2h-3v7H4z" fill={color} />
    </svg>
  );
}

export function IconFullscreen({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconFullscreenExit({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconJournal({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="1" width="10" height="14" rx="0" stroke={color} strokeWidth="1.2" />
      <line x1="5" y1="5" x2="9" y2="5" stroke={color} strokeWidth="1.2" />
      <line x1="5" y1="8" x2="9" y2="8" stroke={color} strokeWidth="1.2" />
      <line x1="5" y1="11" x2="7" y2="11" stroke={color} strokeWidth="1.2" />
      <line x1="2" y1="1" x2="2" y2="15" stroke={color} strokeWidth="2.5" strokeLinecap="square" />
    </svg>
  );
}

export function IconChevron({ size = 14, color = 'currentColor', direction = 'right' }: IconProps & { direction?: 'left' | 'right' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polyline
        points={direction === 'right' ? '6,3 11,8 6,13' : '10,3 5,8 10,13'}
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconLink({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M6.5 9.5l3-3" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconUnlink({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M3 3l1.5 1.5M11.5 11.5L13 13" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconUpload({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M8 10.5V3M5 6l3-3 3 3" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 10.5v2h10v-2" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconImage({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2.5" y="3" width="11" height="10" stroke={color} strokeWidth="1.4" />
      <circle cx="6" cy="6.5" r="1.2" fill={color} />
      <path d="M2.5 11.5l3.5-3 3 2.5 2-1.5 2.5 2" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function IconNotebook({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="3.5" y="2" width="10" height="12" stroke={color} strokeWidth="1.4" />
      <path d="M2 5h3M2 8h3M2 11h3M7 5.5h4M7 8h4" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function IconHeading({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 3v10M12 3v10M4 8h8" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconBold({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4.5 3h4a2.5 2.5 0 0 1 0 5h-4zM4.5 8h5a2.5 2.5 0 0 1 0 5h-5z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconItalic({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M7 3h5M4 13h5M9.5 3l-3 10" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconBulletList({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M6 4h8M6 8h8M6 12h8" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="2.5" cy="4" r="1" fill={color} />
      <circle cx="2.5" cy="8" r="1" fill={color} />
      <circle cx="2.5" cy="12" r="1" fill={color} />
    </svg>
  );
}

export function IconNumberedList({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M7 4h7M7 8h7M7 12h7" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 2.8l1.2-.6v4M1.6 10h2.4l-2.4 3.4H4" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconChecklist({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M13 8.5V13H3V3h7" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 7.5l2.2 2.2L14 3.4" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconQuote({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M2.5 3v10" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 4.5H14M6.5 8H14M6.5 11.5h5" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconUndo({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M5.5 3L2.5 6l3 3M3 6h7a3.5 3.5 0 0 1 0 7H6.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconRedo({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M10.5 3l3 3-3 3M13 6H6a3.5 3.5 0 0 0 0 7h3.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface IconTextColorProps extends IconProps {
  underline?: string;
}

export function IconTextColor({ size = 14, color = 'currentColor', underline = color }: IconTextColorProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 10.5L8 2l4 8.5M5.4 7.6h5.2" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.5 14h11" stroke={underline} strokeWidth="2.2" />
    </svg>
  );
}

export function IconEngine({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="8" height="8" stroke={color} strokeWidth="1.2" />
      <path d="M6 1.5v2.5M10 1.5v2.5M6 12v2.5M10 12v2.5M1.5 6H4M1.5 10H4M12 6h2.5M12 10h2.5" stroke={color} strokeWidth="1.2" />
      <path d="M7 6.5 9.5 8 7 9.5z" fill={color} />
    </svg>
  );
}

export function IconDesk({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1.5" y="4" width="13" height="2.5" stroke={color} strokeWidth="1.2" />
      <path d="M3 6.5V13M13 6.5V13M3 9.5h10" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

export function IconBacktest({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 3v10M13 3L6 8l7 5V3z" stroke={color} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function IconStepBack({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M10 3L5 8l5 5" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function IconStepForward({ size = 14, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 3l5 5-5 5" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
