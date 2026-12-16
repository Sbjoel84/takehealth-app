import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, View } from "react-native";
import { router } from "expo-router";
import * as Location from "expo-location";
import { Building2, LocateFixed, Map, Search } from "@/components/icons";
import { FacilityMap } from "@/components/facility-map";
import { Screen } from "@/components/layout";
import { toast } from "@/components/toast";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Notice,
  PageHeader,
  Pill,
  Txt,
  Wrap,
} from "@/components/ui";
import {
  naira,
  query,
  useLoad,
  type DirectoryMeta,
  type LiveFacility,
  type Paged,
} from "@/lib/market";
import { useColors } from "@/theme";

const NO_FILTERS = {
  q: "",
  place: "",
  category: "",
  openNow: false,
  lat: "",
  lng: "",
  radiusKm: "",
  page: 1,
};

/** Every facility TakeHealth has verified. Open to anyone, signed in or not. */
export default function Directory() {
  const colors = useColors();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [q, setQ] = useState("");
  const [place, setPlace] = useState("");
  const [map, setMap] = useState(false);
  const [locating, setLocating] = useState(false);
  const meta = useLoad<DirectoryMeta>("/api/directory/meta");
  const results = useLoad<Paged<LiveFacility>>(
    `/api/directory/facilities${query({ ...filters, limit: map ? 100 : 20 })}`,
  );
  const set = (changes: Partial<typeof filters>) => setFilters({ ...filters, page: 1, ...changes });
  const open = (id: string) => router.push({ pathname: "/directory/[id]", params: { id } });

  const near = async () => {
    if (filters.lat) return set({ lat: "", lng: "", radiusKm: "" });
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return toast("Allow location, or type a place instead");
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      // About 100 metres: close enough to sort by distance, without sending an exact position.
      set({ lat: coords.latitude.toFixed(3), lng: coords.longitude.toFixed(3), radiusKm: "25" });
    } catch {
      toast("Couldn't find your location. Type a place instead.");
    } finally {
      setLocating(false);
    }
  };

  const list = results.data?.data ?? [];
  return (
    <Screen back="Verified facilities">
      <PageHeader
        real
        title="Find a facility"
        subtitle="TakeHealth checks the registration and licences of every facility here."
      />
      <View style={{ gap: 10 }}>
        <Field
          label="Facility or service"
          value={q}
          onChangeText={setQ}
          placeholder="e.g. dental check-up"
          returnKeyType="search"
          onSubmitEditing={() => set({ q: q.trim(), place: place.trim() })}
        />
        <Field
          label="Place"
          value={place}
          onChangeText={setPlace}
          placeholder="City, area or state"
          returnKeyType="search"
          onSubmitEditing={() => set({ q: q.trim(), place: place.trim() })}
        />
        <Button
          title="Search"
          icon={Search}
          onPress={() => set({ q: q.trim(), place: place.trim() })}
        />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button
            title={filters.lat ? "Near me: on" : "Near me"}
            icon={LocateFixed}
            size="sm"
            variant={filters.lat ? "primary" : "outline"}
            loading={locating}
            style={{ flex: 1 }}
            onPress={() => void near()}
          />
          <Button
            title={map ? "Show list" : "Show map"}
            icon={Map}
            size="sm"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => setMap(!map)}
          />
        </View>
      </View>
      <Wrap>
        <Chip
          role="checkbox"
          label="Open now"
          active={filters.openNow}
          onPress={() => set({ openNow: !filters.openNow })}
        />
        {meta.data?.categories.map((c) => (
          <Chip
            key={c.code}
            label={c.name}
            active={filters.category === c.code}
            onPress={() => set({ category: filters.category === c.code ? "" : c.code })}
          />
        ))}
      </Wrap>

      {results.problem ? (
        <Notice
          tone="error"
          action={
            <Button
              size="sm"
              variant="outline"
              title="Try again"
              onPress={() => void results.reload()}
            />
          }
        >
          {results.problem}
        </Notice>
      ) : results.loading ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Loading" />
      ) : !list.length ? (
        <EmptyState
          icon={Search}
          title="No facilities match yet"
          body="Try another place or fewer filters. Facilities appear here once their documents are verified."
          action={
            <Button
              title="Clear search"
              variant="secondary"
              onPress={() => {
                setQ("");
                setPlace("");
                setFilters(NO_FILTERS);
              }}
            />
          }
        />
      ) : map ? (
        <FacilityMap facilities={list} site={meta.data?.website ?? "about:blank"} onOpen={open} />
      ) : (
        <View style={{ gap: 12 }}>
          {list.map((f) => (
            <Pressable
              key={f.id}
              accessibilityRole="link"
              accessibilityLabel={f.name}
              onPress={() => open(f.id)}
            >
              <Card style={{ gap: 6 }}>
                <Wrap>
                  <Pill label="Verified" tone="primary" />
                  <Pill
                    label={f.openNow ? "Open now" : "Closed now"}
                    tone={f.openNow ? "soft" : "muted"}
                  />
                </Wrap>
                <Txt v="heading">{f.name}</Txt>
                <Txt v="caption">{f.type ?? f.category?.name}</Txt>
                <Txt v="caption">
                  {[f.address, f.city, f.state].filter(Boolean).join(", ")}
                  {f.distanceKm != null ? ` (${f.distanceKm} km)` : ""}
                </Txt>
                <Txt v="muted" numberOfLines={2}>
                  {f.services.map((s) => `${s.name}: ${naira(s.priceKobo)}`).join(", ")}
                </Txt>
              </Card>
            </Pressable>
          ))}
          {results.data!.meta.totalPages > 1 ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Button
                size="sm"
                variant="outline"
                title="Back"
                accessibilityLabel="Previous page"
                disabled={filters.page <= 1}
                onPress={() => set({ page: filters.page - 1 })}
              />
              <Txt v="caption">
                Page {filters.page} of {results.data!.meta.totalPages}
              </Txt>
              <Button
                size="sm"
                variant="outline"
                title="Next"
                accessibilityLabel="Next page"
                disabled={filters.page >= results.data!.meta.totalPages}
                onPress={() => set({ page: filters.page + 1 })}
              />
            </View>
          ) : null}
        </View>
      )}

      {meta.data ? (
        <Card style={{ gap: 10 }}>
          <Txt v="heading">Run a health or wellness facility?</Txt>
          <Txt v="muted">
            Register on the TakeHealth website, where you can upload your documents. The same
            sign-in works there.
          </Txt>
          <Button
            title="Register your facility"
            icon={Building2}
            variant="secondary"
            onPress={() =>
              void Linking.openURL(`${meta.data!.website}/partner`).catch(() =>
                toast("Couldn't open the website"),
              )
            }
          />
        </Card>
      ) : null}
    </Screen>
  );
}
