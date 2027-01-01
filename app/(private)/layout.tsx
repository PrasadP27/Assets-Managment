import { AppSidebar } from "@/components/app-sidebar";
import { PrivateHeader } from "@/components/private-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { RequireAuth } from "@/features/auth/components/auth-guard";
import * as React from "react";

// Gate all private routes until Firebase Auth state resolves.
export const instant = false;

const SIDEBAR_STYLE = {
  "--sidebar-width": "15rem",
  "--sidebar-width-icon": "5rem",
} as React.CSSProperties;

/** Layout gating all private routes behind `RequireAuth` with persistent sidebar and header. */
export default function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <SidebarProvider defaultOpen={false} style={SIDEBAR_STYLE}>
        <AppSidebar />
        <SidebarInset className="min-w-0 overflow-x-clip">
          <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col">
            <PrivateHeader />
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </RequireAuth>
  );
}
