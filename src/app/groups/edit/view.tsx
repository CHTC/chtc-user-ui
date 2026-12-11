"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import { getGroup, type GroupPatch, updateGroup } from "@/src/api";
import { GroupForm } from "@/src/components/Forms/GroupForm/GroupForm";
import GroupUserTable from "@/src/components/GroupUserTable/GroupUserTable";
import { ApiError, apiData, apiErrorFromBody } from "@/src/utils/formErrors";
import usePageTitle from "@/src/utils/usePageTitle";
import { Box, Breadcrumbs, Skeleton, Typography } from "@mui/material";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import useSWR from "swr";
import {useAlert} from "@/src/components/AlertProvider";

function View() {
  const { showAlert } = useAlert()


  const handleSubmit = async (
    id: number,
    payload: GroupPatch,
    update: () => void,
    setError: (error: string | ApiError | null) => void,
    setIsSubmitting: (isSubmitting: boolean) => void,
  ) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { error, response } = await updateGroup({ path: { group_id: id }, body: payload });
      if (error !== undefined) {
        setError(apiErrorFromBody(error, response, "Failed to update group"));
        return;
      }

      update();

      showAlert("UPDATE_GROUP_SUCCESS")
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to update group";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthGuard message="You must be logged in to edit a group.">
      <Box>
        <Breadcrumbs>
          <Typography color="text.primary">Update Group</Typography>
        </Breadcrumbs>
        <Suspense fallback={<Skeleton variant={"rectangular"} height={"400px"} />}>
          <GroupPage handleSubmit={handleSubmit} />
        </Suspense>
      </Box>
    </AuthGuard>
  );
}

// Fetcher function for SWR
const groupFetcher = async (id: number | null) => {
  if (!id) return null;
  return apiData(getGroup({ path: { group_id: id } }), `Failed to fetch group with id ${id}`);
};

const GroupFormSuspense = ({
  id,
  handleSubmit,
}: {
  id: number | null;
  handleSubmit: (
    id: number,
    payload: GroupPatch,
    update: () => void,
    setError: (error: string | ApiError | null) => void,
    setIsSubmitting: (isSubmitting: boolean) => void,
  ) => Promise<void>;
}) => {
  const { data: group, mutate } = useSWR(id ? [`/groups/${id}`] : null, () => groupFetcher(id), { suspense: true });
  const [error, setError] = useState<string | ApiError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  usePageTitle(group ? "Group: " + group.name : null);

  if (!id) {
    return <p>No group ID provided.</p>;
  }

  return (
    <GroupForm
      mode="edit"
      initialValues={group ?? undefined}
      onSubmit={(payload: GroupPatch) => handleSubmit(id, payload, mutate, setError, setIsSubmitting)}
      error={error}
      isSubmitting={isSubmitting}
    />
  );
};

const GroupPage = ({
  handleSubmit,
}: {
  handleSubmit: (
    id: number,
    payload: GroupPatch,
    update: () => void,
    setError: (error: string | ApiError | null) => void,
    setIsSubmitting: (isSubmitting: boolean) => void,
  ) => Promise<void>;
}) => {
  const searchParams = useSearchParams();
  const id = Number.parseInt(searchParams.get("id") || "") || null;

  if (!id) {
    return <Typography color="error">No group ID provided.</Typography>;
  }

  return (
    <>
      <Suspense fallback={<Skeleton variant={"rectangular"} height={"100px"} />}>
        <GroupFormSuspense id={id} handleSubmit={handleSubmit} />
      </Suspense>
      <Box>
        <Typography variant={"h4"} component="h3" mt={4}>
          Users
        </Typography>
        <Suspense fallback={<Skeleton variant={"rectangular"} height={"100px"} />}>
          <GroupUserTable groupId={id} />
        </Suspense>
      </Box>
    </>
  );
};

export default View;
