"use client";

import { useEffect, useState } from "react";

export default function AppViewWrapper({ children }) {
  const [isAppView, setIsAppView] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsAppView(sessionStorage.getItem("ba-hire-view") === "app");
    };
    check();

    // Listen for storage changes
    window.addEventListener("storage", check);
    // Also poll since sessionStorage doesn't fire 'storage' in same tab
    const interval = setInterval(check, 500);
    return () => {
      window.removeEventListener("storage", check);
      clearInterval(interval);
    };
  }, []);

  if (!isAppView) {
    return <>{children}</>;
  }

  return (
    <div className="app-view-container">
      {/* Phone frame */}
      <div className="phone-frame">
        {/* Status bar */}
        <div className="phone-status-bar">
          <span className="phone-time">9:41</span>
          <div className="phone-notch" />
          <div className="phone-indicators">
            <span>📶</span>
            <span>🔋</span>
          </div>
        </div>
        {/* App content */}
        <div className="phone-screen">
          {children}
        </div>
        {/* Home indicator */}
        <div className="phone-home-bar">
          <div className="phone-home-indicator" />
        </div>
      </div>
    </div>
  );
}
