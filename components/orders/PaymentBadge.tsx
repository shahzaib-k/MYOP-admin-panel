import type { PaymentMethod, PaymentStatus } from "@/types";
import { Badge } from "@/components/ui/Badge";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on delivery",
  card: "Card (Stripe)",
};

const STATUS_TONES = { pending: "warning", paid: "success", failed: "danger" } as const;

const STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Payment pending",
  paid: "Paid",
  failed: "Payment failed",
};

// Orders placed before payments existed carry neither field; they were all cash.
export function PaymentBadge({ status }: { status?: PaymentStatus }) {
  const resolvedStatus = status ?? "pending";
  return <Badge tone={STATUS_TONES[resolvedStatus]}>{STATUS_LABELS[resolvedStatus]}</Badge>;
}

export function paymentMethodLabel(method?: PaymentMethod) {
  return PAYMENT_METHOD_LABELS[method ?? "cod"];
}
