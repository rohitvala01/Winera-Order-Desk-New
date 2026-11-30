"use client";

import { ICONS } from "@/lib/constants";

export default function Icon({ name, size = 18, className = "" }) {
  const svgInner = ICONS[name] || ICONS.other || "";

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      dangerouslySetInnerHTML={{ __html: svgInner }}
    />
  );
}
