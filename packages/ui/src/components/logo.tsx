export const Logo = ({ size = 36 }: { readonly size?: number }) => (
  <svg
    className="block flex-none"
    width={size}
    height={size}
    viewBox="0 0 38 38"
    fill="none"
    strokeWidth={3}
    strokeLinecap="round"
    strokeLinejoin="round"
    role="img"
    aria-label="fiscusOS"
  >
    <rect className="fill-primary" width="38" height="38" rx="11" />
    <path className="stroke-brand-tint" d="M8.8 20.5H26.9" />
    <path
      className="stroke-on-primary"
      d="M12.5 27.5V14.8c0-2.6 1.5-4 4-4h.6M17.8 27.5L23.6 11l5.8 16.5"
    />
  </svg>
);
