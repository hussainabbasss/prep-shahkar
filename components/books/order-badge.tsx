import { CircleCheck, CircleX, Clock3, Package, Truck, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/lib/types";

const map = {
  placed: { tone: "warning", icon: Clock3, label: "Checking payment" },
  confirmed: { tone: "info", icon: Wallet, label: "Payment confirmed" },
  packed: { tone: "info", icon: Package, label: "Packed" },
  shipped: { tone: "info", icon: Truck, label: "On the way" },
  delivered: { tone: "success", icon: CircleCheck, label: "Delivered" },
  cancelled: { tone: "danger", icon: CircleX, label: "Cancelled" },
} as const;

export function OrderBadge({ status }: { status: OrderStatus }) {
  const { tone, icon: Icon, label } = map[status];
  return <Badge tone={tone}><Icon aria-hidden /> {label}</Badge>;
}
