import AddProjectButton from "@/src/app/projects/_components/AddProjectButton";
import SectionHeader from "@/src/components/SectionHeader/SectionHeader";
import { Box } from "@mui/material";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <SectionHeader title="Projects" href="/projects/" action={<AddProjectButton />} />
      <Box>{children}</Box>
    </>
  );
}
