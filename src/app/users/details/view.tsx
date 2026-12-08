"use client";

import UserOverview from "@/src/app/users/_components/UserOverview";
import PendingApplicationBanner from "@/src/app/users/_components/PendingApplicationBanner";
import UserShell from "@/src/app/users/_components/UserShell";

/**
 * Everything about the user, read only; the headings lead to the pages that edit it. With self it
 * is the logged-in user's own account (/users/me/), which also says whether their application is pending.
 */
function View({ self = false }: { self?: boolean }) {
  return (
    <UserShell self={self}>
      {(user, id) => (
        <>
          {self && <PendingApplicationBanner />}
          <UserOverview user={user} id={id} />
        </>
      )}
    </UserShell>
  );
}

export default View;
