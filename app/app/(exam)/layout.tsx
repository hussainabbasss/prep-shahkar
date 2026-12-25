import { requireAccount } from "@/lib/auth/account";

export default async function ExamLayout({ children }: { children: React.ReactNode }) {
  await requireAccount("app");
  return children;
}
