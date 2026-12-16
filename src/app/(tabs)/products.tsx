import { useState } from "react";
import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { ChevronRight, Search } from "@/components/icons";
import { openProduct } from "@/components/facility";
import { Screen } from "@/components/layout";
import { Button, EmptyState, Field, PageHeader, Txt } from "@/components/ui";
import { searchProducts, startingPrice, type Product } from "@/data/products";
import { useLiveProducts } from "@/lib/catalog";
import { createStyles, fonts, radius, useColors } from "@/theme";

export default function Products() {
  const [query, setQuery] = useState("");
  useLiveProducts();
  const found = searchProducts(query);
  return (
    <Screen>
      <PageHeader real title="Products" subtitle="TakeHealth's services, plans and prices." />
      <Field
        label="Search services"
        value={query}
        onChangeText={setQuery}
        placeholder="e.g. massage, braces, physio"
        returnKeyType="search"
        autoCorrect={false}
      />
      {found.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
      {found.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No services found"
          body="Try a shorter word, or look through the full list."
          action={
            <Button title="Show all services" variant="secondary" onPress={() => setQuery("")} />
          }
        />
      ) : null}
    </Screen>
  );
}

function ProductCard({ product: p }: { product: Product }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${p.title}. ${startingPrice(p)}`}
      onPress={() => openProduct(p.id)}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.secondary }]}
    >
      <Image source={p.image} accessible={false} contentFit="cover" style={styles.image} />
      <View style={styles.body}>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt v="strong" style={{ fontSize: 16 }}>
            {p.title}
          </Txt>
          <Txt v="caption">{p.tagline}</Txt>
          <Txt v="caption" style={{ fontFamily: fonts.bold, color: colors.primary }}>
            {startingPrice(p)} · {p.plans.length} plans
          </Txt>
        </View>
        <ChevronRight size={20} color={colors.mutedForeground} />
      </View>
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  card: {
    overflow: "hidden",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  image: { width: "100%", height: 130, backgroundColor: colors.muted },
  body: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
}));
