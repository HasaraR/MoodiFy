"use client";

import { ReactNode, useEffect, useState } from "react";

export const HydrationWrapper = ({ children }: { children: ReactNode }) => {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!isHydrated) {
    return null;
  }

  return <>{children}</>;
};
