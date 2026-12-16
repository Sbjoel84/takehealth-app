import { View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Copy } from "@/components/icons";
import { Row } from "@/components/layout";
import { toast } from "@/components/toast";
import { Button, Card, Notice, PageHeader, Txt } from "@/components/ui";
import { FILE_HINT, pickFile } from "@/lib/files";
import { market, naira, useAction, whenText, type Payment } from "@/lib/market";

/** One detail to type into a banking app, with a button that copies it. */
function CopyRow({ label, value, copy = value }: { label: string; value: string; copy?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 }}>
      <View style={{ flex: 1 }}>
        <Txt v="caption">{label}</Txt>
        <Txt v="heading" accessibilityRole="text" selectable>
          {value}
        </Txt>
      </View>
      <Button
        size="sm"
        variant="outline"
        icon={Copy}
        title="Copy"
        accessibilityLabel={`Copy ${label.toLowerCase()}`}
        onPress={() =>
          void Clipboard.setStringAsync(copy).then(
            () => toast(`${label} copied`),
            () => toast("Couldn't copy. Please type it instead."),
          )
        }
      />
    </View>
  );
}

/** TakeHealth's account, and where to send the receipt. A person at TakeHealth confirms the money. */
export function BankTransfer({
  payment: p,
  onSent,
}: {
  payment: Payment;
  onSent: (payment: Payment) => void;
}) {
  const { busy, run } = useAction();
  const t = p.transfer!;
  const waiting = p.status === "PENDING" && !!t.proofSentAt;

  if (p.status === "MISMATCH") {
    return (
      <PageHeader
        real
        title="The amount didn't match"
        subtitle={`The money we received isn't the price of this payment. Please contact TakeHealth with the reference ${p.reference}, and we'll put it right.`}
      />
    );
  }

  const send = () =>
    void run(async () => {
      const file = await pickFile();
      if (!file) return;
      onSent(
        await market.post<Payment>(
          `/api/client/payments/${encodeURIComponent(p.reference)}/receipt`,
          file,
        ),
      );
      toast("Receipt sent. We'll check your payment.");
    });

  return (
    <>
      <PageHeader
        real
        title={waiting ? "We're checking your payment" : "Pay by bank transfer"}
        subtitle={
          waiting
            ? `We got your receipt on ${whenText(t.proofSentAt!)}. We'll confirm it once the money reaches our account, so please don't pay again.`
            : "Transfer the exact amount to this account, then send your receipt."
        }
      />
      {waiting ? null : (
        <>
          {t.declinedBecause ? (
            <Notice tone="error">We couldn't confirm your payment: {t.declinedBecause}</Notice>
          ) : null}
          <Card>
            <CopyRow label="Amount" value={naira(p.amountKobo)} copy={String(p.amountKobo / 100)} />
            <CopyRow label="Account number" value={t.accountNumber} />
            <Row label="Bank" value={t.bankName} />
            <Row label="Account name" value={t.accountName} />
            <CopyRow label="Reference" value={p.reference} />
            <Txt v="caption">
              Put the reference in the transfer's description, so we can find your payment.
            </Txt>
          </Card>
          <Notice>
            If this is for a visit, send the receipt as soon as you've paid. We hold your time for a
            short while only.
          </Notice>
        </>
      )}
      <Button
        title={waiting ? "Send a different receipt" : "I've paid, send my receipt"}
        variant={waiting ? "outline" : "primary"}
        loading={busy}
        onPress={send}
      />
      <Txt v="caption">{FILE_HINT}</Txt>
    </>
  );
}
