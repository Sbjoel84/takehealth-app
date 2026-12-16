import { useState } from "react";
import { Switch, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BadgeCheck, Search, SlidersHorizontal } from "@/components/icons";
import { MatchCard } from "@/components/facility";
import { Screen, Sheet } from "@/components/layout";
import {
  Button,
  Chip,
  ChipSelect,
  EmptyState,
  Field,
  PageHeader,
  Txt,
  Wrap,
} from "@/components/ui";
import { SYMPTOM_CATEGORIES } from "@/data/mockData";
import { formatNgn } from "@/lib/format";
import {
  EMPTY_FILTERS,
  FACILITY_TYPE_LABELS,
  matchFacilities,
  needFromCategory,
  needFromFreeText,
  type MatchFilters,
} from "@/lib/matching";
import { store, useStore } from "@/lib/store";
import { useColors } from "@/theme";

type SearchState = { kind: "text"; text: string } | { kind: "category"; id: string } | null;

const DISTANCES = [null, 3, 5, 8, 10].map((value) => ({
  value,
  label: value == null ? "Any distance" : `Within ${value} km`,
}));
const COSTS = [null, 10000, 20000, 30000, 40000].map((value) => ({
  value,
  label: value == null ? "Any cost" : `Up to ${formatNgn(value)}`,
}));
const SWITCHES = [
  ["openNowOnly", "Open now"],
  ["verifiedOnly", "Verified listings only"],
  ["accessibleOnly", "Wheelchair accessible"],
] as const;

const countFilters = (f: MatchFilters) =>
  f.facilityTypes.length +
  (f.maxDistanceKm != null ? 1 : 0) +
  (f.maxCostNgn != null ? 1 : 0) +
  SWITCHES.filter(([key]) => f[key]).length;

export default function FindCare() {
  // `at` changes with every search sent from the home screen, even for the same words.
  const { q, at } = useLocalSearchParams<{ q?: string; at?: string }>();
  const { savedFacilities } = useStore();
  const [query, setQuery] = useState(q ?? "");
  const [search, setSearch] = useState<SearchState>(q ? { kind: "text", text: q } : null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The tab stays mounted, so pick up a new search when one arrives.
  const [lastAt, setLastAt] = useState(at);
  if (at !== lastAt) {
    setLastAt(at);
    if (q) {
      setQuery(q);
      setSearch({ kind: "text", text: q });
    }
  }

  const category =
    search?.kind === "category" ? SYMPTOM_CATEGORIES.find((c) => c.id === search.id) : undefined;
  const concern = category?.label ?? (search?.kind === "text" ? search.text : "");
  const results = search
    ? matchFacilities(
        category ? needFromCategory(category, concern) : needFromFreeText(concern),
        filters,
      )
    : null;
  const activeFilters = countFilters(filters);

  const submit = () => {
    const text = query.trim();
    setSearch(text ? { kind: "text", text } : null);
  };

  return (
    <Screen>
      <PageHeader
        title="Find care"
        subtitle="Search by concern, service, test or equipment. Clinical fit comes first."
      />

      <Button
        title="Verified facilities and booking"
        icon={BadgeCheck}
        variant="secondary"
        onPress={() => router.push("/directory")}
      />

      <View style={{ gap: 10 }}>
        <Field
          label="What do you need?"
          value={query}
          onChangeText={setQuery}
          placeholder="e.g. ECG, malaria test, antenatal"
          returnKeyType="search"
          onSubmitEditing={submit}
        />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button title="Search" icon={Search} style={{ flex: 1 }} onPress={submit} />
          <Button
            title={activeFilters ? `Filters (${activeFilters})` : "Filters"}
            icon={SlidersHorizontal}
            variant="outline"
            onPress={() => setFiltersOpen(true)}
          />
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Txt v="label">Or start from a concern</Txt>
        <Wrap>
          {SYMPTOM_CATEGORIES.map((c) => (
            <Chip
              key={c.id}
              label={c.label}
              active={category?.id === c.id}
              onPress={() => {
                setQuery("");
                setSearch({ kind: "category", id: c.id });
              }}
            />
          ))}
        </Wrap>
      </View>

      {results == null ? (
        <EmptyState
          icon={Search}
          title="Start with your concern"
          body="Facilities are ranked by how well they can treat it, then by distance."
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No facilities match those filters"
          body="Try a wider distance or a higher cost limit."
          action={
            <Button
              title="Clear filters"
              variant="secondary"
              onPress={() => setFilters(EMPTY_FILTERS)}
            />
          }
        />
      ) : (
        <View style={{ gap: 12 }}>
          <Txt v="strong">
            {results.length} {results.length === 1 ? "facility" : "facilities"} for “{concern}”
          </Txt>
          {results.map((r) => (
            <MatchCard
              key={r.facility.id}
              result={r}
              saved={savedFacilities.includes(r.facility.id)}
              onToggleSave={() => store.toggleSavedFacility(r.facility.id)}
            />
          ))}
          <Txt v="caption" style={{ textAlign: "center" }}>
            Distances are measured from the demo area (Yaba, Lagos), not your location.
          </Txt>
        </View>
      )}

      {filtersOpen ? (
        <FilterSheet
          filters={filters}
          onClose={() => setFiltersOpen(false)}
          onApply={(next) => {
            setFilters(next);
            setFiltersOpen(false);
          }}
        />
      ) : null}
    </Screen>
  );
}

function FilterSheet({
  filters,
  onApply,
  onClose,
}: {
  filters: MatchFilters;
  onApply: (f: MatchFilters) => void;
  onClose: () => void;
}) {
  const colors = useColors();
  const [draft, setDraft] = useState(filters);
  const toggleType = (type: string) =>
    setDraft({
      ...draft,
      facilityTypes: draft.facilityTypes.includes(type)
        ? draft.facilityTypes.filter((t) => t !== type)
        : [...draft.facilityTypes, type],
    });

  return (
    <Sheet open title="Filter facilities" onClose={onClose}>
      <View style={{ gap: 8 }}>
        <Txt v="label">Facility type</Txt>
        <Wrap>
          {Object.entries(FACILITY_TYPE_LABELS).map(([type, label]) => (
            <Chip
              key={type}
              role="checkbox"
              label={label}
              active={draft.facilityTypes.includes(type)}
              onPress={() => toggleType(type)}
            />
          ))}
        </Wrap>
      </View>
      <View style={{ gap: 8 }}>
        <Txt v="label">Distance</Txt>
        <ChipSelect
          options={DISTANCES}
          value={draft.maxDistanceKm}
          onChange={(maxDistanceKm) => setDraft({ ...draft, maxDistanceKm })}
        />
      </View>
      <View style={{ gap: 8 }}>
        <Txt v="label">Consultation cost</Txt>
        <ChipSelect
          options={COSTS}
          value={draft.maxCostNgn}
          onChange={(maxCostNgn) => setDraft({ ...draft, maxCostNgn })}
        />
      </View>
      <View style={{ gap: 10 }}>
        {SWITCHES.map(([key, label]) => (
          <View
            key={key}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              minHeight: 44,
            }}
          >
            <Txt v="label">{label}</Txt>
            <Switch
              accessibilityLabel={label}
              value={draft[key]}
              onValueChange={(value) => setDraft({ ...draft, [key]: value })}
              trackColor={{ true: colors.primary, false: colors.inputBorder }}
              thumbColor="#ffffff"
            />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button title="Reset" variant="outline" onPress={() => setDraft(EMPTY_FILTERS)} />
        <Button title="Show results" style={{ flex: 1 }} onPress={() => onApply(draft)} />
      </View>
    </Sheet>
  );
}
