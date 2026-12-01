import { Suspense } from "react";
import { notFound } from "next/navigation";
import { WorkspaceSection } from "@/components/workspace-pages";

const sections = new Set([
  "plans",
  "activities",
  "calendar",
  "notifications",
  "progress",
  "settings",
  "planning-types",
  "reminders",
  "profile",
  "onboarding",
  "admin",
]);

export default async function WorkspaceSectionRoute({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.has(section)) notFound();

  return (
    <Suspense fallback={<div className="card empty-state" role="status">Loading…</div>}>
      <WorkspaceSection section={section} />
    </Suspense>
  );
}
