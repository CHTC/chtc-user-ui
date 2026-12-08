import { Metadata } from "next";
import View from "@/src/app/users/details/view";

export const metadata: Metadata = {
  title: "Account",
};

// Your own account: the same page as /users/details/, for the logged-in user
function Page() {
  return <View self />;
}
export default Page;
