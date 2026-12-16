import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { BookingSheet } from "@/components/booking";
import { BuyPlanSheet } from "@/components/buy-plan";
import { ChevronDown, CircleCheck, Search } from "@/components/icons";
import { Screen } from "@/components/layout";
import { Button, Card, EmptyState, Notice, Pill, Txt, Wrap } from "@/components/ui";
import {
  getProduct,
  priceText,
  productPlace,
  type ProductItem,
  type ProductPlan,
} from "@/data/products";
import { useLiveProducts } from "@/lib/catalog";
import { isSample, useStore } from "@/lib/store";
import { createStyles, fonts, radius, useColors } from "@/theme";

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useLiveProducts();
  const product = getProduct(id);
  const guest = isSample(useStore());
  const [buying, setBuying] = useState<ProductPlan | null>(null);
  const styles = useStyles();
  const [wanted, setWanted] = useState<{ name: string; price: string } | null>(null);

  if (!product) {
    return (
      <Screen back="Service">
        <EmptyState
          icon={Search}
          title="Service not found"
          body="It may no longer be offered."
          action={<Button title="See all services" onPress={() => router.navigate("/products")} />}
        />
      </Screen>
    );
  }

  const ask = (item: { name: string; price: string; period?: string }) =>
    setWanted({ name: item.name, price: priceText(item) });

  return (
    <Screen back={product.title}>
      <Image source={product.image} accessible={false} contentFit="cover" style={styles.hero} />
      <View style={{ gap: 6 }}>
        <Txt v="title">{product.title}</Txt>
        <Txt v="strong">{product.tagline}</Txt>
        <Txt v="muted">{product.description}</Txt>
      </View>
      {product.warning ? <Notice tone="warning">{product.warning}</Notice> : null}
      <Wrap>
        {product.highlights.map((h) => (
          <Pill key={h} label={h} />
        ))}
      </Wrap>

      <Txt v="section">Plans</Txt>
      {product.plans.map((plan) => (
        <Card key={plan.id} style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <Txt v="strong">{plan.name}</Txt>
            <Txt v="heading" style={styles.price}>
              {priceText(plan)}
            </Txt>
            <Txt v="muted">{plan.description}</Txt>
          </View>
          <Bullets items={plan.features} />
          {plan.live && !guest ? (
            <Button
              title="Buy this plan"
              accessibilityLabel={`Buy ${plan.name}`}
              onPress={() => setBuying(plan)}
            />
          ) : null}
          <Button
            title={plan.live && !guest ? "Ask about it first" : "Request this plan"}
            variant={plan.live && !guest ? "outline" : "primary"}
            accessibilityLabel={`Request ${plan.name}`}
            onPress={() => ask(plan)}
          />
        </Card>
      ))}

      {product.priceList.length ? (
        <>
          <Txt v="section">Single services and prices</Txt>
          {product.priceList.map((group) => (
            <Fold key={group.title} title={group.title}>
              {group.items.map((item) => (
                <PriceRow key={item.name} item={item} onRequest={() => ask(item)} />
              ))}
            </Fold>
          ))}
        </>
      ) : null}

      {product.info.length ? (
        <>
          <Txt v="section">More about this service</Txt>
          {product.info.map((s) => (
            <Fold key={s.title} title={s.title}>
              {s.content ? <Txt v="muted">{s.content}</Txt> : null}
              {s.bullets ? <Bullets items={s.bullets} /> : null}
            </Fold>
          ))}
        </>
      ) : null}

      <Txt v="caption">
        {guest
          ? "Nothing is paid for as a guest. Create an account to buy a plan."
          : "Plans are paid by bank transfer. For anything else, TakeHealth's team confirms the price when they contact you."}
      </Txt>

      {buying ? (
        <BuyPlanSheet product={product} plan={buying} onClose={() => setBuying(null)} />
      ) : null}
      {wanted ? (
        <BookingSheet
          facility={productPlace(product)}
          service={wanted}
          onClose={() => setWanted(null)}
        />
      ) : null}
    </Screen>
  );
}

function PriceRow({ item, onRequest }: { item: ProductItem; onRequest: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="strong">{item.name}</Txt>
        {item.description ? <Txt v="caption">{item.description}</Txt> : null}
        <Txt v="caption" style={styles.price}>
          {[priceText(item), item.duration].filter(Boolean).join(" · ")}
        </Txt>
      </View>
      <Button
        size="sm"
        variant="outline"
        title="Request"
        accessibilityLabel={`Request ${item.name}`}
        onPress={onRequest}
      />
    </View>
  );
}

function Bullets({ items }: { items: string[] }) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      {items.map((text) => (
        <View key={text} style={{ flexDirection: "row", gap: 8 }}>
          <CircleCheck size={17} color={colors.primary} style={{ marginTop: 1 }} />
          <Txt v="muted" style={{ flex: 1 }}>
            {text}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** A heading that opens to show its content. */
function Fold({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.fold}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.foldHeader}
      >
        <Txt v="strong" style={{ flex: 1 }}>
          {title}
        </Txt>
        <ChevronDown
          size={20}
          color={colors.mutedForeground}
          style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}
        />
      </Pressable>
      {open ? <View style={styles.foldBody}>{children}</View> : null}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  hero: { width: "100%", height: 190, borderRadius: radius.xl, backgroundColor: colors.muted },
  price: { fontFamily: fonts.bold, color: colors.primary },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  fold: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  foldHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  foldBody: { gap: 16, paddingHorizontal: 16, paddingBottom: 16 },
}));
