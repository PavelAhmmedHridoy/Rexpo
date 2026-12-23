import React from "react";

export default function RexpoLogo({ size = 96 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Rexpo logo"
    >
      <rect x="4" y="4" width="88" height="88" rx="24" fill="white" />
      <path
        d="M28 30H47C57.493 30 66 38.507 66 49C66 59.493 57.493 68 47 68H28V30Z"
        fill="#111827"
      />
      <path
        d="M28 40H46C50.971 40 55 44.029 55 49C55 53.971 50.971 58 46 58H28V40Z"
        fill="white"
      />
      <path
        d="M52 55L67 70"
        stroke="#111827"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle cx="69" cy="27" r="7" fill="#111827" />
    </svg>
  );
}
