"use client";

import LandingPage from "@/src/app/forms/user-applications/create/_components/LandingPage";
import { createUserForm } from "@/src/api";
import { useAuthClient } from "@/src/components/AuthProvider";
import UserApplicationCreateForm from "@/src/components/Forms/UserApplicationForm/UserApplicationCreateForm";
import { apiErrorFromBody, apiErrorText } from "@/src/utils/formErrors";
import { UserFormPost } from "@/types";
import { Alert, Box, Skeleton } from "@mui/material";
import { useState } from "react";

function CreateUserFormPage() {
  const { isAuthenticated, currentUser, loading } = useAuthClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleSubmit = async (payload: UserFormPost) => {
    setSubmitError(null);
    setSubmitSuccess(false);
    setIsSubmitting(true);

    try {
      const { error, response } = await createUserForm({ body: payload });
      if (error !== undefined) {
        setSubmitError(
          apiErrorText(apiErrorFromBody(error, response, "Failed to submit form"), response, "Failed to submit form"),
        );
        return;
      }

      setSubmitSuccess(true);
    } catch (error: unknown) {
      setSubmitError(error instanceof Error ? error.message : "Failed to submit form.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant={"rounded"} height={"800px"} sx={{ minHeight: "80vh" }} />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  if (currentUser?.active) {
    return <Alert severity="info">Your account is already active. No need to submit another application.</Alert>;
  }

  return (
    <Box sx={{ p: 3, maxWidth: 800, mx: "auto" }}>
      <UserApplicationCreateForm
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={submitError}
        submitSuccess={submitSuccess}
      />
    </Box>
  );
}

export default CreateUserFormPage;
