import { redirect, forbidden } from "next/navigation";

import { requirePermission } from "@/lib/auth/authorization";
import getProjectsPageData from "@/lib/inventory/projects";

import ProjectsClient from "./ProjectsClient";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const auth = await requirePermission("projects", "view");

  if (!auth.authorized) {
    if (auth.response?.status === 401) {
      redirect("/login");
    }

    if (auth.user?.mustChangePassword) {
      redirect("/change-password");
    }

    forbidden();
  }

  const initialData = await getProjectsPageData();

  return <ProjectsClient initialData={initialData} />;
}