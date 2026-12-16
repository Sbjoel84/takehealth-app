import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Linking, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BankTransfer } from "@/components/bank-transfer";
import { CircleCheck, Info, TriangleAlert } from "@/components/icons";
import { Row, Screen } from "@/components/layout";
import { toast } from "@/components/toast";
import { Button, Card, Notice, PageHeader, Pill } from "@/components/ui";
import {
  market,
  naira,
  problemText,
  statusText,
  statusTone,
  whenText,
  type Payment,
} from "@/lib/market";
import { useColors } from "@/theme";

const HOW = {
  PLATFORM: "Online, through TakeHealth",
  DIRECT: "At the facility",
  FREE: "Nothing to pay",
};

/**
 * One payment: how to make it, then its receipt. Only the server says whether it was paid,
 * so this asks again each time the app comes back to the front.
 */
export default function PaymentScreen() {
  const colors = useColors();
  const { reference } = useLocalSearchParams<{ reference: string }>();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const check = useCallback(async () => {
    setChecking(true);
    try {
      setPayment(
        await market.post<Payment>(`/api/client/payments/${encodeURIComponent(reference)}/verify`),
      );
      setProblem(null);
    } catch (e) {
      setProblem(problemText(e));
    } finally {
      setChecking(false);
    }
  }, [reference]);

  useEffect(() => {
    void check();
    const listener = AppState.addEventListener("change", (s) => {
      if (s === "active") void check();
    });
    return () => listener.remove();
  }, [check]);

  const pending = payment?.status === "PENDING";
  const transfer = payment?.transfer;
  return (
    <Screen back="Payment">
      {problem ? (
        <Notice
          tone="error"
          action={
            <Button size="sm" variant="outline" title="Check again" onPress={() => void check()} />
          }
        >
          {problem}
        </Notice>
      ) : null}
      {!payment ? (
        problem ? null : (
          <ActivityIndicator color={colors.primary} accessibilityLabel="Checking your payment" />
        )
      ) : (
        <>
          {transfer ? <BankTransfer payment={payment} onSent={setPayment} /> : null}
          {transfer ? null : (
            <>
              <View style={{ alignItems: "center" }}>
                {payment.receiptNumber ? (
                  <CircleCheck size={44} color={colors.primary} />
                ) : pending ? (
                  <Info size={44} color={colors.amber} />
                ) : (
                  <TriangleAlert size={44} color={colors.destructive} />
                )}
              </View>
              <PageHeader
                real
                title={
                  payment.receiptNumber
                    ? "Payment confirmed"
                    : pending
                      ? "Not confirmed yet"
                      : "This payment didn't go through"
                }
                subtitle={
                  payment.receiptNumber
                    ? undefined
                    : pending
                      ? "Finish paying in your browser, then come back here. If you've already paid, some banks take a few minutes, so please don't pay twice."
                      : "Nothing was confirmed. If money left your account, contact TakeHealth with the reference below."
                }
              />
            </>
          )}
          <Card
            title={payment.receiptNumber ? "Receipt" : "Details"}
            action={<Pill label={statusText(payment.status)} tone={statusTone(payment.status)} />}
          >
            <Row label="For" value={payment.description} />
            <Row label="Paid to" value={payment.seller?.name ?? "TakeHealth"} />
            <Row label="Amount" value={naira(payment.amountKobo)} />
            {payment.refundedKobo ? (
              <Row label="Refunded" value={naira(payment.refundedKobo)} />
            ) : null}
            <Row label="Date" value={whenText(payment.paidAt ?? payment.createdAt)} />
            <Row
              label="How"
              value={payment.byTransfer ? "Bank transfer to TakeHealth" : HOW[payment.method]}
            />
            {payment.receiptNumber ? (
              <Row label="Receipt number" value={payment.receiptNumber} />
            ) : null}
            <Row label="Reference" value={payment.reference} />
          </Card>
          {pending && (!transfer || transfer.proofSentAt) ? (
            <>
              {payment.checkoutUrl ? (
                <Button
                  title="Open the payment page"
                  onPress={() =>
                    void Linking.openURL(payment.checkoutUrl!).catch(() =>
                      toast("Couldn't open the payment page"),
                    )
                  }
                />
              ) : null}
              <Button
                title={transfer ? "Check again" : "I've paid, check again"}
                variant="outline"
                loading={checking}
                onPress={() => void check()}
              />
            </>
          ) : (
            <Button
              title="Bookings and payments"
              variant="outline"
              onPress={() => router.navigate("/care")}
            />
          )}
        </>
      )}
    </Screen>
  );
}
