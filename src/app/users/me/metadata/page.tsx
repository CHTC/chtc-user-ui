import { Metadata } from "next";
import View from "@/src/app/users/metadata/view";

export const metadata: Metadata = {
  title: "Account: Metadata",
};

// Your own account: the same page as /users/metadata/, for the logged-in user
function Page() {
  return <View self />;
}
export default Page;
