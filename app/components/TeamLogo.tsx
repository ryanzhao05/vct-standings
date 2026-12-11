"use client";

import { useState } from "react";
import Image from "next/image";

interface TeamLogoProps {
  name: string;
  logoUrl?: string;
  size?: number;
}

/** Team logo with an initials fallback when there's no logo or it fails to load. */
export default function TeamLogo({ name, logoUrl, size = 24 }: TeamLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!logoUrl || failed) {
    const initials = name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    return (
      <span
        aria-hidden
        style={{ width: size, height: size }}
        className="font-compressed flex shrink-0 items-center justify-center bg-raised text-[11px] text-steel"
      >
        {initials}
      </span>
    );
  }

  // Logos are small PNGs that their CDNs already cache long-term, so they're loaded
  // directly. Going through the image optimizer only added a request on every mount.
  return (
    <Image
      src={logoUrl}
      alt=""
      width={size}
      height={size}
      unoptimized
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain"
    />
  );
}
