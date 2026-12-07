"use client";

import GroupMetadata from "@/src/app/groups/_components/GroupMetadata";
import GroupShell from "@/src/app/groups/_components/GroupShell";
import { useAuthClient } from "@/src/components/AuthProvider";
import { Skeleton } from "@mui/material";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

/**
 * The group's metadata form, for staff. Only staff edit a group's metadata, so anyone else is
 * sent to the read-only Details page, which shows the same fields.
 */
function View() {
  // Reading the id needs a Suspense boundary for static export
  return (
    <Suspense fallback={<Skeleton variant="rectangular" height="400px" />}>
      <Metadata />
    </Suspense>
  );
}

const Metadata = () => {
  const { currentUser, loading } = useAuthClient();
  const router = useRouter();
  const id = useSearchParams().get("id");
  const sendToDetails = !loading && !!currentUser && !currentUser.is_admin;

  useEffect(() => {
    if (sendToDetails) router.replace(id ? `/groups/details/?id=${encodeURIComponent(id)}` : "/groups/");
  }, [sendToDetails, id, router]);

  if (sendToDetails) return <Skeleton variant="rectangular" height="400px" />;

  return <GroupShell>{(group, id) => <GroupMetadata group={group} id={id} />}</GroupShell>;
};

export default View;
