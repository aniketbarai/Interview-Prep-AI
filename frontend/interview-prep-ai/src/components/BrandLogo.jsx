import React from "react";

import logoLight from "../assets/logo.png";
import logoDark from "../assets/logo-dark.png";
import { useTheme } from "../context/themeContext";

// ---------------------------------------------------------------------------
// BrandLogo — the wordmark in the palette that belongs to the current theme.
//
// The light-theme artwork is deep navy + teal; on a dark surface the navy half
// disappears, so the dark artwork (same lockup, white + teal) is swapped in.
// Both files share the same lockup and near-identical aspect ratio, so the
// swap never shifts layout.
// ---------------------------------------------------------------------------

const BrandLogo = ({
  className = "h-8 w-auto",
  alt = "IntervyoPrep",
  decorative = false,
}) => {
  const { isDark } = useTheme();

  return (
    <img
      src={isDark ? logoDark : logoLight}
      alt={decorative ? "" : alt}
      aria-hidden={decorative || undefined}
      className={className}
      width={440}
      height={71}
      decoding="async"
      draggable="false"
    />
  );
};

export default BrandLogo;
