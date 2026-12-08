"use client";

import UserShell from "@/src/app/users/_components/UserShell";
import { useAuthClient } from "@/src/components/AuthProvider";
import UserProjectTable from "@/src/components/UserProjectTable/UserProjectTable";

/** Staff get the table's actions; anyone else, on their own account, a read-only list */
function View({ self = false }: { self?: boolean }) {
  const { currentUser } = useAuthClient();
  return (
    <UserShell self={self}>
      {(_user, id) => <UserProjectTable userId={id} adminView={!!currentUser?.is_admin} />}
    </UserShell>
  );
}

export default View;
