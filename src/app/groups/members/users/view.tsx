"use client";

import IdRedirect from "@/src/components/IdRedirect/IdRedirect";

/** Every user with access through the group is listed on its Details page now */
function View() {
  return <IdRedirect to="/groups/details/" fallback="/groups/" />;
}

export default View;
