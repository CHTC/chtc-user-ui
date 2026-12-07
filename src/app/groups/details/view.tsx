"use client";

import GroupOverview from "@/src/app/groups/_components/GroupOverview";
import GroupShell from "@/src/app/groups/_components/GroupShell";

/** Everything about the group, read only, for everyone who may open it */
function View() {
  return <GroupShell>{(group, id) => <GroupOverview group={group} id={id} />}</GroupShell>;
}

export default View;
