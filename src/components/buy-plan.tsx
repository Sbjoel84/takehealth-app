import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Sheet } from "@/components/layout";
import { Button, ChipSelect, Notice, Txt } from "@/components/ui";
import { priceText, type Product, type ProductPlan } from "@/data/products";
import { market, useAction } from "@/lib/market";

/** Orders one of TakeHealth's own plans. The server sets the price. */
export function BuyPlanSheet({
  product,
  plan,
  onClose,
}: {
  product: Product;
  plan: ProductPlan;
  onClose: () => void;
}) {
  const options = plan.live?.options ?? [];
  const [choice, setChoice] = useState(options[0]?.name ?? "");
  const option = options.find((o) => o.name === choice);
  const { busy, run } = useAction();

  const order = () =>
    void run(async () => {
      await market.post("/api/app/plan-orders", {
        serviceId: product.id,
        planId: plan.live!.planId,
        ...(option ? { option: option.name } : {}),
      });
      onClose();
      router.push("/orders");
    });

  return (
    <Sheet open title="Buy this plan" onClose={onClose}>
      <View style={{ gap: 2 }}>
        <Txt v="strong">{plan.name}</Txt>
        <Txt v="muted">{product.title}</Txt>
        <Txt v="heading">{option ? option.priceText : priceText(plan)}</Txt>
      </View>
      {options.length ? (
        <View style={{ gap: 8 }}>
          <Txt v="label">Choose a size</Txt>
          <ChipSelect
            options={options.map((o) => ({ value: o.name, label: o.name }))}
            value={choice}
            onChange={setChoice}
          />
          {option ? <Txt v="muted">{option.includes}</Txt> : null}
        </View>
      ) : null}
      <Notice>
        Next you'll see TakeHealth's bank details. Make the transfer, then send your receipt. Your
        plan starts once the team has checked it.
      </Notice>
      <Button title="Place order" loading={busy} onPress={order} />
    </Sheet>
  );
}
