"use client";

import { useState } from "react";
import { ManajerNavbar } from "@/components/manajerTU/navbar";
import { ManajerSidebar } from "@/components/manajerTU/sidebar";

export default function ManajerTULayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ManajerNavbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex flex-1 pt-16">
        {sidebarOpen && <ManajerSidebar />}
        <main className="flex-1 p-4 md:p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
