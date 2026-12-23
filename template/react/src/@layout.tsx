import type { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex-1 bg-[#050505] text-white min-h-screen"
    >
      <div className="flex-1 overflow-y-auto" style={{ minHeight: "100vh" }}>
        {children}
      </div>
    </div>
  );
}
