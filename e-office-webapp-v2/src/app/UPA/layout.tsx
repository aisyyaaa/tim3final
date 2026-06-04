"use client";

import { useState } from "react";
import { UPANavbar } from "@/components/UPA/navbar";
import { UPASidebar } from "@/components/UPA/sidebar";

export default function UPALayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <UPANavbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex flex-1 pt-16">
        {sidebarOpen && <UPASidebar />}
        <main className="flex-1 p-4 md:p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
