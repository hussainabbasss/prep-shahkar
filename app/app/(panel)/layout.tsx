import { StudentShell } from "@/components/shell/student-shell";
import { requireAccount } from "@/lib/auth/account";
import { listNotifications } from "@/lib/data";

export default async function StudentPanelLayout({ children }: { children: React.ReactNode }) {
  const [{ profile }, notifications] = await Promise.all([requireAccount("app"), listNotifications()]);
  return (
    <StudentShell profile={profile} notifications={notifications}>
      {children}
    </StudentShell>
  );
}
