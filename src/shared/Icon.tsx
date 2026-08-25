import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function IconFrame({ children, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      {...props}
    >
      {children}
    </svg>
  );
}

export function SparkIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M12 3.8c.35 4.82 2.72 7.19 7.2 7.55-4.48.35-6.85 2.72-7.2 7.54-.35-4.82-2.72-7.19-7.2-7.54C9.28 11 11.65 8.62 12 3.8Z" />
      <path d="M18.2 3.7c.1 1.45.82 2.17 2.2 2.28-1.38.1-2.1.83-2.2 2.27-.1-1.44-.82-2.16-2.2-2.27 1.38-.11 2.1-.83 2.2-2.28Z" />
    </IconFrame>
  );
}

export function AddImageIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <rect x="3.5" y="4" width="17" height="15.5" rx="2" />
      <path d="m5.7 16.7 4.15-4.25 3.1 3.05 2.15-2.2 3.2 3.4" />
      <circle cx="15.9" cy="8.8" r="1.25" />
      <path d="M7.2 2.5v5M4.7 5h5" />
    </IconFrame>
  );
}

export function PoetryIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M5.5 4.1h7.2a3 3 0 0 1 3 3v12.8H8.3a2.8 2.8 0 0 1-2.8-2.8v-13Z" />
      <path d="M15.7 7.2h2.8v12.7h-3M8.7 8.4h3.9M8.7 11.6h3.9M8.7 14.8h2.4" />
    </IconFrame>
  );
}

export function LibraryIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M5 5.2h13.8v13.6H5z" />
      <path d="M8.2 2.8h13v13.6M7.5 15.5l3.7-3.8 2.7 2.6 1.8-1.8 2.1 2.2" />
      <circle cx="14.9" cy="8.8" r="1.15" />
    </IconFrame>
  );
}

export function ArrowIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M5 12h13.5M14 7.5l4.5 4.5-4.5 4.5" />
    </IconFrame>
  );
}
