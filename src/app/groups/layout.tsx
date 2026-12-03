import CreateGroupButton from "@/src/app/groups/_components/CreateGroupButton";
import SectionHeader from "@/src/components/SectionHeader/SectionHeader";
import { Box } from "@mui/material";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <SectionHeader title="Groups" href="/groups/" action={<CreateGroupButton />} />
      <Box>{children}</Box>
    </>
  );
}
