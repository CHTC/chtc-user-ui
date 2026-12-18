"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import { getUser, updateUser, type UserPostFull, type UserPatchFull } from "@/src/api";
import { useAuthClient } from "@/src/components/AuthProvider";
import { UserForm } from "@/src/components/Forms/UserForm/UserForm";
import { ApiError, apiData, apiErrorFromBody } from "@/src/utils/formErrors";
import { Box, Skeleton, Typography } from "@mui/material";
import PendingApplicationBanner from "@/src/app/users/_components/PendingApplicationBanner";
import { Suspense, useState } from "react";

import useSWR from "swr";

import UserGroupTable from "@/src/components/UserGroupTable/UserGroupTable";
import UserProjectTable from "@/src/components/UserProjectTable/UserProjectTable";
import { useRevalidateUserAndGroups, userKey } from "@/src/utils/userCache";

function View() {
  const handleSubmit = async (
    id: number,
    payload: UserPostFull | Partial<UserPatchFull>,
    update: () => void,
    setError: (error: string | ApiError | null) => void,
    setIsSubmitting: (isSubmitting: boolean) => void,
  ) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { error, response } = await updateUser({ path: { user_id: id }, body: payload });
      if (error !== undefined) {
        setError(apiErrorFromBody(error, response, "Failed to update user"));
        return;
      }

      update();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to update user";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthGuard message="You must be logged in to edit a user.">
      <Suspense fallback={<Skeleton variant={"rectangular"} height={"100"} />}>
        <UserPage handleSubmit={handleSubmit} />
      </Suspense>
    </AuthGuard>
  );
}

// Fetcher function for SWR
const userFetcher = async (id: number | null) => {
  if (!id) return null;
  return apiData(getUser({ path: { user_id: id } }), `Failed to fetch user with id ${id}`);
};

const UserFormSuspense = ({
  id,
  handleSubmit,
  adminView = false
}: {
  id: number | null;
  handleSubmit: (
    id: number,
    payload: UserPostFull | Partial<UserPatchFull>,
    update: () => void,
    setError: (error: string | ApiError | null) => void,
    setIsSubmitting: (isSubmitting: boolean) => void,
  ) => Promise<void>;
  adminView?: boolean;
}) => {
  const { data: user } = useSWR(id ? userKey(id) : null, () => userFetcher(id), {
    suspense: true,
  });
  // Submit node changes are stored as group memberships, so refresh the group table too.
  const revalidate = useRevalidateUserAndGroups(id);
  const [error, setError] = useState<string | ApiError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!id) {
    return <p>No user ID provided.</p>;
  }

  return (
    <Box>
      <UserForm
        mode="edit"
        initialValues={user as Partial<UserPostFull & UserPatchFull>}
        onSubmit={(payload: UserPostFull | Partial<UserPatchFull>) =>
          handleSubmit(id, payload, revalidate, setError, setIsSubmitting)
        }
        error={error}
        isSubmitting={isSubmitting}
        adminView={adminView}
      />
    </Box>
  );
};

const UserPage = ({
  handleSubmit,
}: {
  handleSubmit: (
    id: number,
    payload: UserPostFull | Partial<UserPatchFull>,
    update: () => void,
    setError: (error: string | ApiError | null) => void,
    setIsSubmitting: (isSubmitting: boolean) => void,
  ) => Promise<void>;
}) => {

  const { currentUser } = useAuthClient();

  if (!currentUser) {
    return <Skeleton height={400} />;
  }

  return (
    <>
      <PendingApplicationBanner />
      <Suspense fallback={<Skeleton variant={"rectangular"} height={"400px"} />}>
        <UserFormSuspense id={currentUser?.id} handleSubmit={handleSubmit} adminView={currentUser.is_admin || undefined} />
      </Suspense>
      <Box my={4}>
        <Suspense fallback={<Skeleton variant={"rectangular"} height={"400px"} />}>
          <Typography variant={"h4"} component="h3" sx={{ mb: 2, display: "flex", justifyContent: "space-between" }}>
            Projects
          </Typography>
          <UserProjectTable userId={currentUser?.id} adminView={currentUser.is_admin || undefined} />
        </Suspense>
      </Box>
      <Box my={4}>
        <Suspense fallback={<Skeleton variant={"rectangular"} height={"400px"} />}>
          <Typography variant={"h4"} component="h3" sx={{ mb: 2, display: "flex", justifyContent: "space-between" }}>
            Groups
          </Typography>
          <UserGroupTable userId={currentUser?.id} adminView={currentUser.is_admin || undefined} />
        </Suspense>
      </Box>
    </>
  );
};

export default View;
