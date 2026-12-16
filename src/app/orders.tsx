import { Alert, View } from "react-native";
import { Redirect, router } from "expo-router";
import { ShoppingBag } from "@/components/icons";
import { Row, Screen } from "@/components/layout";
import { Loaded } from "@/components/loaded";
import { toast } from "@/components/toast";
import { Button, Card, EmptyState, PageHeader, Pill, Txt } from "@/components/ui";
import { FILE_HINT, pickFile } from "@/lib/files";
import { formatNgn } from "@/lib/format";
import { dayText, market, useAction, useLoad } from "@/lib/market";
import { isSample, useStore } from "@/lib/store";

interface Order {
  id: string;
  serviceTitle: string;
  planName: string;
  optionName: string | null;
  /** Whole naira. */
  amount: number;
  status: "AWAITING_PAYMENT" | "PAYMENT_SUBMITTED" | "ACTIVE" | "DECLINED" | "CANCELLED";
  clientMessage: string | null;
  createdAt: string;
}
interface Orders {
  data: Order[];
  payment: { bankName: string; accountName: string; accountNumber: string };
}

const STATUS: Record<Order["status"], [string, "primary" | "amber" | "muted"]> = {
  AWAITING_PAYMENT: ["Waiting for your payment", "amber"],
  PAYMENT_SUBMITTED: ["We're checking your payment", "amber"],
  ACTIVE: ["Active", "primary"],
  DECLINED: ["Payment not accepted", "amber"],
  CANCELLED: ["Cancelled", "muted"],
};

/** TakeHealth plans this person has ordered, paid by bank transfer. */
export default function PlanOrders() {
  const sample = isSample(useStore());
  const orders = useLoad<Orders>(sample ? null : "/api/app/plan-orders");
  const { busy, run } = useAction();
  if (sample) return <Redirect href="/products" />;

  const upload = (o: Order) =>
    void run(async () => {
      const file = await pickFile();
      if (!file) return;
      await market.post(`/api/app/plan-orders/${o.id}/receipt`, file);
      toast("Receipt sent. We'll check your payment.");
      await orders.reload();
    });

  const cancel = (o: Order) =>
    Alert.alert("Cancel this order?", `${o.serviceTitle}: ${o.planName}`, [
      { text: "Keep it", style: "cancel" },
      {
        text: "Cancel order",
        style: "destructive",
        onPress: () =>
          void run(async () => {
            await market.post(`/api/app/plan-orders/${o.id}/cancel`);
            toast("Order cancelled");
            await orders.reload();
          }),
      },
    ]);

  return (
    <Screen back="Plan orders">
      <PageHeader
        title="Your plans"
        subtitle="Plans you've chosen, and where each payment stands."
      />
      <Loaded state={orders}>
        {({ data, payment }) =>
          data.length ? (
            data.map((o) => {
              const [label, tone] = STATUS[o.status];
              const unpaid = o.status === "AWAITING_PAYMENT" || o.status === "DECLINED";
              return (
                <Card key={o.id} style={{ gap: 12 }}>
                  <View style={{ gap: 3 }}>
                    <Txt v="strong">{o.serviceTitle}</Txt>
                    <Txt v="muted">{[o.planName, o.optionName].filter(Boolean).join(" · ")}</Txt>
                    <Txt v="strong">{formatNgn(o.amount)}</Txt>
                    <Txt v="caption">Ordered {dayText(o.createdAt)}</Txt>
                  </View>
                  <Pill label={label} tone={tone} />
                  {o.clientMessage ? <Txt v="caption">TakeHealth: {o.clientMessage}</Txt> : null}
                  {unpaid ? (
                    <>
                      <View>
                        <Txt v="label">Transfer the amount above, then send your receipt</Txt>
                        <Row label="Bank" value={payment.bankName} />
                        <Row label="Account name" value={payment.accountName} />
                        <Row label="Account number" value={payment.accountNumber} />
                      </View>
                      <Button title="Send receipt" loading={busy} onPress={() => upload(o)} />
                      <Txt v="caption">{FILE_HINT}</Txt>
                      <Button
                        size="sm"
                        variant="destructiveGhost"
                        title="Cancel order"
                        disabled={busy}
                        onPress={() => cancel(o)}
                      />
                    </>
                  ) : null}
                </Card>
              );
            })
          ) : (
            <EmptyState
              icon={ShoppingBag}
              title="No plans yet"
              body="Choose a plan from TakeHealth's services to get started."
              action={
                <Button
                  title="See services"
                  variant="secondary"
                  onPress={() => router.navigate("/products")}
                />
              }
            />
          )
        }
      </Loaded>
    </Screen>
  );
}
