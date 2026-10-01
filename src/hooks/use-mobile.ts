import * as React from "react";

const MOBILE_BREAKPOINT = 768;

export function useIsMobile(breakpoint = MOBILE_BREAKPOINT) {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(
    undefined,
  );

  React.useEffect(() => {
    const mql =
      typeof window !== "undefined"
        ? window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
        : null;
    const onChange = () => {
      setIsMobile(
        typeof window !== "undefined" ? window.innerWidth < breakpoint : false,
      );
    };

    if (mql) {
      mql.addEventListener("change", onChange);
    }
    setIsMobile(
      typeof window !== "undefined" ? window.innerWidth < breakpoint : false,
    );

    return () => {
      if (mql) {
        mql.removeEventListener("change", onChange);
      }
    };
  }, [breakpoint]);

  return !!isMobile;
}
