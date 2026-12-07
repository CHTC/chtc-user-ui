"use client";

import { LinearProgress } from "@mui/material";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

interface IdRedirectProps {
  /** Where the page moved, e.g. "/projects/details/"; the ?id= is carried over */
  to: string;
  /** Where to go without an id */
  fallback: string;
}

/** Keeps the links and bookmarks of a page that moved working */
const IdRedirect = (props: IdRedirectProps) => (
  // Reading the id needs a Suspense boundary for static export
  <Suspense fallback={<LinearProgress />}>
    <Redirect {...props} />
  </Suspense>
);

const Redirect = ({ to, fallback }: IdRedirectProps) => {
  const router = useRouter();
  const id = useSearchParams().get("id");

  useEffect(() => {
    router.replace(id ? `${to}?id=${encodeURIComponent(id)}` : fallback);
  }, [router, id, to, fallback]);

  return <LinearProgress />;
};

export default IdRedirect;
