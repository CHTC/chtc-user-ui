"use client";

import UserOverview from "@/src/app/users/_components/UserOverview";
import UserShell from "@/src/app/users/_components/UserShell";

/** Everything about the user, read only; the headings lead to the pages that edit it */
function View() {
  return <UserShell>{(user, id) => <UserOverview user={user} id={id} />}</UserShell>;
}

export default View;
