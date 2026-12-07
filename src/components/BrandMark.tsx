const NAVY_UPPER_PATH =
  "M 27 10 L 37 10 L 42.56 23.27 C 40.17 24.46, 37.73 25.49, 35.32 26.43 L 34.86 25.2 C 35.21 23.7, 36.1 23.05, 37.2 22.8 C 34 22.65, 32.25 20, 32 17 C 31.75 20, 30 22.65, 26.8 22.8 C 27.9 23.05, 28.79 23.7, 29.14 25.2 L 27.63 29.24 C 23.82 30.6, 20.24 31.89, 17.19 33.43 Z";
const NAVY_LEFT_FOOT_PATH =
  "M 10.66 49.03 C 13.86 47.8, 17.55 46.86, 21.46 45.84 L 18.8 53 L 9 53 Z";
const NAVY_RIGHT_FOOT_PATH =
  "M 40.06 39.18 C 42.53 37.82, 44.91 36.19, 47.14 34.21 L 55 53 L 45.2 53 Z";
const RIBBON_PRIMARY_PATH =
  "M 10 42.6 C 15.2 30.8, 39.6 31.8, 55.2 16.8 C 41.2 36.6, 18.4 35.6, 10 42.6 Z";
const RIBBON_ACCENT_PATH =
  "M 9.4 48.2 C 17.8 38, 41.6 39, 53.8 22.8 C 43.2 43.2, 20.6 42.2, 9.4 48.2 Z";

/**
 * Custom geometric ATech Aircon brand emblem:
 * bold navy "A" monogram with a negative-space 4-point frost spark
 * intersected by twin aerodynamic ice-cyan cooling airflow ribbons.
 */
export function BrandMarkIcon({ className = "size-9" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#FFFFFF" />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" stroke="#DCE6F2" strokeWidth="1.5" />
      <path d={NAVY_UPPER_PATH} fill="#0F294A" />
      <path d={NAVY_LEFT_FOOT_PATH} fill="#0F294A" />
      <path d={NAVY_RIGHT_FOOT_PATH} fill="#0F294A" />
      <path d={RIBBON_PRIMARY_PATH} fill="#0284C7" />
      <path d={RIBBON_ACCENT_PATH} fill="#38BDF8" />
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
