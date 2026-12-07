"use client";

import IdRedirect from "@/src/components/IdRedirect/IdRedirect";

/** Every user with access to the project is listed on its Details page now */
function View() {
  return <IdRedirect to="/projects/details/" fallback="/projects/" />;
}

export default View;
