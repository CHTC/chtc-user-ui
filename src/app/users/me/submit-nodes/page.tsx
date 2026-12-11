import { Metadata } from "next";
import View from "@/src/app/users/submit-nodes/view";

export const metadata: Metadata = {
  title: "Account: Submit Nodes",
};

// Your own account: the same page as /users/submit-nodes/, for the logged-in user
function Page() {
  return <View self />;
}
export default Page;
