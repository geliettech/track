// Authentication-protected dashboard
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { createClient } from "@/lib/supabase/server";
import DashboardShell from "@/components/layout/DashboardShell";

import { WorkspaceProvider } from "@/context/WorkspaceContext";
import { ProjectProvider } from "@/context/ProjectContext";
import { TaskProvider } from "@/context/TaskContext";
import UpgradeModal from "@/components/billing/UpgradeModal";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/login");
  }

  return (
    <WorkspaceProvider>
      <ProjectProvider>
        <TaskProvider>
          <DashboardShell>{children}</DashboardShell>
          <UpgradeModal />
        </TaskProvider>
      </ProjectProvider>
    </WorkspaceProvider>
  );
}
