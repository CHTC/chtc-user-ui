"use client";

import { AuthGuard } from "@/src/components/AuthGuard";
import { getUser, updateUser, type UserPostFull, type UserPatchFull } from "@/src/api";
import { UserForm } from "@/src/components/Forms/UserForm/UserForm";
import { ApiError, apiData, apiErrorFromBody } from "@/src/utils/formErrors";
import { Box, Skeleton, Typography } from "@mui/material";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import useSWR from "swr";

import UserGroupTable from "@/src/components/UserGroupTable/UserGroupTable";
import UserProjectTable from "@/src/components/UserProjectTable/UserProjectTable";
import { useRevalidateUserAndGroups, userKey } from "@/src/utils/userCache";
import usePageTitle from "@/src/utils/usePageTitle";
import {useAlert} from "@/src/components/AlertProvider";

function View() {
  const { showAlert } = useAlert()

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

      showAlert("UPDATE_USER_SUCCESS")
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
  adminView = true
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

  usePageTitle(user ? "User: " + user.name : null);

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
  const searchParams = useSearchParams();
  const id = Number.parseInt(searchParams.get("id") || "") || null;

  if (!id) {
    return <Typography color="error">No user ID provided.</Typography>;
  }

  return (
    <>
      <Suspense fallback={<Skeleton variant={"rectangular"} height={"400px"} />}>
        <UserFormSuspense id={id} handleSubmit={handleSubmit} adminView={true} />
      </Suspense>
      <Box my={4}>
        <Suspense fallback={<Skeleton variant={"rectangular"} height={"400px"} />}>
          <Typography variant={"h4"} component="h3" sx={{ mb: 2, display: "flex", justifyContent: "space-between" }}>
            Projects
          </Typography>
          <UserProjectTable userId={id} adminView={true} />
        </Suspense>
      </Box>
      <Box my={4}>
        <Suspense fallback={<Skeleton variant={"rectangular"} height={"400px"} />}>
          <Typography variant={"h4"} component="h3" sx={{ mb: 2, display: "flex", justifyContent: "space-between" }}>
            Groups
          </Typography>
          <UserGroupTable userId={id} adminView={true} />
        </Suspense>
      </Box>
    </>
  );
};

export default View;
