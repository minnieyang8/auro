"use client";
import { useEffect, useState } from "react";

export function LiquidDefs() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
      <filter id="liquid" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="1" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

/** A clear droplet that bends whatever sits beneath it. Decorative only. */
export function LiquidLens({ className }: { className: string }) {
  const [refracts, setRefracts] = useState(false);
  // Only Chromium renders SVG filters in backdrop-filter; others keep the plain glass.
  useEffect(() => setRefracts("userAgentData" in navigator), []);
  return <span aria-hidden="true" className={`droplet pointer-events-none absolute ${refracts ? "refract" : ""} ${className}`} />;
}
