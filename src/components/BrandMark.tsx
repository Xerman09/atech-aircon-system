export function BrandMarkIcon({ className = "size-9" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="40" height="40" rx="10" fill="#0F294A" />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="9.25"
        stroke="#38BDF8"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <path d="M17.4 8.5H22.6L32 31.5H26.9L20 13.8L13.1 31.5H8L17.4 8.5Z" fill="#FFFFFF" />
      <g stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round">
        <path d="M20 15.5V19.9" />
        <path d="M18.1 16.6L21.9 18.8" />
        <path d="M21.9 16.6L18.1 18.8" />
      </g>
      <path d="M16.9 21.8H20V23.7H16.1L16.9 21.8Z" fill="#0284C7" />
      <path d="M20 21.8H23.1L23.9 23.7H20V21.8Z" fill="#38BDF8" />
      <path d="M15.6 25.1H20V27H14.9L15.6 25.1Z" fill="#0284C7" />
      <path d="M20 25.1H24.4L25.1 27H20V25.1Z" fill="#38BDF8" />
      <path d="M14.3 28.4H20V30.3H13.6L14.3 28.4Z" fill="#0284C7" />
      <path d="M20 28.4H25.7L26.4 30.3H20V28.4Z" fill="#38BDF8" />
    </svg>
  );
}

export function BrandMark({ label = "ATech Aircon" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMarkIcon className="size-9 shrink-0" />
      <span className="title-2 font-semibold tracking-tight text-fg">{label}</span>
    </span>
  );
}
