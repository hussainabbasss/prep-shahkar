import {
  BookOpen,
  BookOpenCheck,
  ChartLine,
  ClipboardList,
  Flag,
  Gauge,
  History,
  House,
  Layers,
  LayoutDashboard,
  ListChecks,
  Mail,
  Megaphone,
  MessageSquare,
  Package,
  ScrollText,
  Settings,
  Target,
  Timer,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type AdminBadges = { payments: number; orders: number; mail: number; flags: number; feedback: number };
export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: keyof AdminBadges };

export const studentNav: { group: string; items: NavItem[] }[] = [
  { group: "", items: [{ href: "/app", label: "Home", icon: House }] },
  {
    group: "Practise",
    items: [
      { href: "/app/mocks", label: "Mock exams", icon: ClipboardList },
      { href: "/app/topicals", label: "Topic practice", icon: Layers },
      { href: "/app/drills", label: "Speed drills", icon: Timer },
    ],
  },
  {
    group: "Track",
    items: [
      { href: "/app/progress", label: "Progress", icon: ChartLine },
      { href: "/app/history", label: "History", icon: History },
      { href: "/app/flags", label: "My reports", icon: Flag },
    ],
  },
  {
    group: "Account",
    items: [
      { href: "/app/books", label: "My books", icon: BookOpen },
      { href: "/app/feedback", label: "Feedback", icon: MessageSquare },
      { href: "/app/profile", label: "Profile", icon: User },
    ],
  },
];

export const studentTabs: NavItem[] = [
  { href: "/app", label: "Home", icon: House },
  { href: "/app/mocks", label: "Mocks", icon: ClipboardList },
  { href: "/app/topicals", label: "Practice", icon: Layers },
  { href: "/app/progress", label: "Progress", icon: ChartLine },
];

export const adminNav: { group: string; items: NavItem[] }[] = [
  { group: "", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  {
    group: "People",
    items: [
      { href: "/admin/payments", label: "Payments", icon: Wallet, badge: "payments" },
      { href: "/admin/orders", label: "Book orders", icon: Package, badge: "orders" },
      { href: "/admin/students", label: "Students", icon: Users },
      { href: "/admin/mail", label: "Mail", icon: Mail, badge: "mail" },
    ],
  },
  {
    group: "Content",
    items: [
      { href: "/admin/questions", label: "Question bank", icon: BookOpenCheck },
      { href: "/admin/tests", label: "Tests", icon: ListChecks },
      { href: "/admin/topics", label: "Topics", icon: Layers },
      { href: "/admin/cutoffs", label: "Cut-offs", icon: Target },
    ],
  },
  {
    group: "Quality",
    items: [
      { href: "/admin/flags", label: "Flagged questions", icon: Flag, badge: "flags" },
      { href: "/admin/feedback", label: "Feedback", icon: MessageSquare, badge: "feedback" },
      { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
    ],
  },
  {
    group: "System",
    items: [
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/audit-log", label: "Audit log", icon: ScrollText },
      { href: "/admin/design", label: "Design system", icon: Gauge },
    ],
  },
];

export function isActive(pathname: string, href: string) {
  if (href === "/app" || href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}
