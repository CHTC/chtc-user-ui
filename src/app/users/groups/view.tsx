"use client";

import UserShell from "@/src/app/users/_components/UserShell";
import { useAuthClient } from "@/src/components/AuthProvider";
import UserGroupTable from "@/src/components/UserGroupTable/UserGroupTable";

/** Staff get the table's actions; anyone else, on their own account, a read-only list */
function View({ self = false }: { self?: boolean }) {
  const { currentUser } = useAuthClient();
  return (
    <UserShell self={self}>
      {(_user, id) => <UserGroupTable userId={id} adminView={!!currentUser?.is_admin} />}
    </UserShell>
  );
}

export default View;
