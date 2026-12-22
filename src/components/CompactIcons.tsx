interface IconProps {
  size?: number;
}

/**
 * Matches the Windows Clock (Horloge) compact-overlay / mini-mode icon:
 * rounded outer frame open at bottom-left, nested mini-box in top-right,
 * and diagonal arrow pointing into the mini-box.
 */
export function CompactOverlayIcon({ size = 15 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Outer rounded frame open at bottom-left */}
      <path d="M2.5 8.5V5.5C2.5 3.84 3.84 2.5 5.5 2.5H14.5C16.16 2.5 17.5 3.84 17.5 5.5V14.5C17.5 16.16 16.16 17.5 14.5 17.5H11.5" />
      {/* Mini nested box in top-right */}
      <rect x="10" y="2.5" width="7.5" height="7.5" rx="2" />
      {/* Arrow pointing up-right into the mini box */}
      <path d="M3 17L8.8 11.2" />
      <path d="M4.6 11.2H8.8V15.4" />
    </svg>
  );
}

/**
 * Inverse of CompactOverlayIcon: diagonal arrow pointing down-left out of
 * the mini box to return to the full dashboard view.
 */
export function ExpandOverlayIcon({ size = 15 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 8.5V5.5C2.5 3.84 3.84 2.5 5.5 2.5H14.5C16.16 2.5 17.5 3.84 17.5 5.5V14.5C17.5 16.16 16.16 17.5 14.5 17.5H11.5" />
      <rect x="10" y="2.5" width="7.5" height="7.5" rx="2" />
      <path d="M8.8 11.2L3 17" />
      <path d="M3 12.8V17H7.2" />
    </svg>
  );
}
