"use client";

import LandingPage from "@/src/app/forms/user-applications/create/_components/LandingPage";
import { createUserForm, type UserFormPost } from "@/src/api";
import { useAuthClient } from "@/src/components/AuthProvider";
import UserApplicationCreateForm from "@/src/components/Forms/UserApplicationForm/UserApplicationCreateForm";
import { apiError, apiErrorText } from "@/src/utils/formErrors";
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
      await createUserForm({ body: payload });

      setSubmitSuccess(true);
    } catch (error: unknown) {
      setSubmitError(apiErrorText(apiError(error, "Failed to submit form"), "Failed to submit form"));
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
