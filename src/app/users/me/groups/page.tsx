import { Metadata } from "next";
import View from "@/src/app/users/groups/view";

export const metadata: Metadata = {
  title: "Account: Groups",
};

// Your own account: the same page as /users/groups/, for the logged-in user
function Page() {
  return <View self />;
}
export default Page;
