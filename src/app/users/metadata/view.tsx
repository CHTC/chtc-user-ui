"use client";

import UserMetadata from "@/src/app/users/_components/UserMetadata";
import UserShell from "@/src/app/users/_components/UserShell";

/** The user's editable fields; the read-only summary is the Details page */
function View({ self = false }: { self?: boolean }) {
  return <UserShell self={self}>{(user, id) => <UserMetadata user={user} id={id} />}</UserShell>;
}

export default View;
