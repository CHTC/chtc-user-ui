import { Metadata } from "next";
import View from "@/src/app/users/projects/view";

export const metadata: Metadata = {
  title: "Account: Projects",
};

// Your own account: the same page as /users/projects/, for the logged-in user
function Page() {
  return <View self />;
}
export default Page;
