import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { BackHandler, Linking, Pressable, ScrollView, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Phone, Search, TriangleAlert } from "@/components/icons";
import { MatchCard, openFacility } from "@/components/facility";
import { Row, Screen } from "@/components/layout";
import {
  Button,
  Card,
  Chip,
  ChipSelect,
  EmptyState,
  Field,
  LinkText,
  Notice,
  PageHeader,
  Txt,
  Wrap,
} from "@/components/ui";
import { SYMPTOM_CATEGORIES, type SymptomCategory } from "@/data/mockData";
import type { AssessmentResult, MeasurementType } from "@/data/types";
import { formatDate } from "@/lib/format";
import { matchFacilities, needFromCategory } from "@/lib/matching";
import { MEASUREMENTS, MEASUREMENT_TYPES } from "@/lib/measurements";
import { isSample, latestMeasurements, store, useStore } from "@/lib/store";
import { createStyles, fonts, radius, useColors } from "@/theme";

/** Nigeria's national emergency number. */
const EMERGENCY_NUMBER = "112";
const call = () => void Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => {});

const STEPS = ["safety", "when", "severity", "followups", "history"] as const;
type Step = (typeof STEPS)[number];
type Stage = "category" | "emergency" | "results" | Step;

const WHEN = ["Today", "Within this week", "A few weeks ago", "Months ago or longer"].map(
  (value) => ({
    value,
    label: value,
  }),
);
const SEVERITY = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: String(i + 1) }));

export default function Assessment() {
  const styles = useStyles();
  const colors = useColors();
  const state = useStore();
  const { assessment, measurements, savedFacilities } = state;
  const [view, setView] = useState<Stage>("category");
  const [category, setCategory] = useState<SymptomCategory | null>(null);
  const [redFlag, setRedFlag] = useState("");
  const [startedWhen, setStartedWhen] = useState("");
  const [severity, setSeverity] = useState(0);
  const [followUps, setFollowUps] = useState<Record<string, string>>({});
  const [history, setHistory] = useState("");
  const [attached, setAttached] = useState<MeasurementType[]>([]);

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [view]);

  const latest = latestMeasurements(measurements);
  const available = MEASUREMENT_TYPES.filter((t) => latest[t]);

  const start = (c: SymptomCategory) => {
    setCategory(c);
    setRedFlag("");
    setStartedWhen("");
    setSeverity(0);
    setFollowUps({});
    setHistory("");
    setAttached([]);
    setView("safety");
  };

  const back = useCallback(() => {
    const i = STEPS.indexOf(view as Step);
    setView(view === "emergency" ? "safety" : i > 0 ? STEPS[i - 1]! : "category");
  }, [view]);

  // Android's back button steps back through the questions before leaving the tab.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (view === "category") return false;
        back();
        return true;
      });
      return () => sub.remove();
    }, [view, back]),
  );

  const finish = () => {
    if (!category) return;
    const urgent = severity >= 8;
    const result: AssessmentResult = {
      id: `asmt-${Date.now()}`,
      answers: {
        concern: category.label,
        category: category.id,
        startedWhen,
        severity,
        followUps,
        relevantHistory: history.trim(),
        measurementsUsed: attached,
      },
      need: {
        ...needFromCategory(category, category.label),
        urgency: urgent ? "urgent" : "routine",
      },
      triageNote: urgent
        ? "Your answers suggest you should be seen soon. Call ahead to confirm same-day capacity, and get emergency help if things get worse."
        : "These facilities match your concern. If things get worse or you feel unsafe, don't wait for a booking.",
      createdAt: new Date().toISOString(),
    };
    store.saveAssessment(result);
    setView("results");
  };

  if (view === "results" && assessment) {
    return (
      <Screen scrollRef={scroll}>
        <PageHeader title="Your matches" />
        <Notice tone={assessment.need.urgency === "urgent" ? "warning" : "info"}>
          {assessment.triageNote}
        </Notice>
        {isSample(state) ? null : (
          <Txt v="caption">
            TakeHealth's team reviews your answers, but nobody watches them as they come in. In an
            emergency, call {EMERGENCY_NUMBER}.
          </Txt>
        )}
        <Card title="Your answers">
          <Row label="Concern" value={assessment.answers.concern} />
          <Row label="Started" value={assessment.answers.startedWhen} />
          <Row label="Severity" value={`${assessment.answers.severity} out of 10`} />
          {SYMPTOM_CATEGORIES.find((c) => c.id === assessment.answers.category)?.followUps.map(
            (q) => (
              <Row key={q.id} label={q.question} value={assessment.answers.followUps[q.id]} />
            ),
          )}
          <Row label="Notes" value={assessment.answers.relevantHistory || "None"} />
        </Card>
        {matchFacilities(assessment.need)
          .slice(0, 4)
          .map((m) => (
            <MatchCard
              key={m.facility.id}
              result={m}
              saved={savedFacilities.includes(m.facility.id)}
              onToggleSave={() => store.toggleSavedFacility(m.facility.id)}
            />
          ))}
        <Button
          title="Prepare a visit summary"
          variant="secondary"
          onPress={() => router.push("/summary")}
        />
        <Button
          title="Start a new assessment"
          variant="outline"
          onPress={() => setView("category")}
        />
        <Txt v="caption" style={{ textAlign: "center" }}>
          Matching uses demo rules. It is not a diagnosis and doesn't replace medical advice.
        </Txt>
      </Screen>
    );
  }

  if (view === "emergency") {
    return (
      <Screen scrollRef={scroll}>
        <View style={styles.emergency}>
          <TriangleAlert size={32} color={colors.destructive} />
          <Txt v="title">Get emergency care now</Txt>
          <Txt>You selected “{redFlag}”. Don't wait for a routine booking.</Txt>
          <Button
            title={`Call ${EMERGENCY_NUMBER}`}
            icon={Phone}
            variant="destructive"
            onPress={call}
          />
          <Txt>
            If you can't get through, go to the nearest hospital emergency department. Take someone
            with you, and bring your medicines list and any recent results.
          </Txt>
        </View>
        <Button
          title="See a 24-hour hospital (demo listing)"
          variant="outline"
          onPress={() => openFacility("fac-001")}
        />
        <Button title="I chose this by mistake" variant="ghost" onPress={() => setView("safety")} />
        <Txt v="caption" style={{ textAlign: "center" }}>
          This is a demo safety check. The finished app must use clinically approved emergency
          rules.
        </Txt>
      </Screen>
    );
  }

  if (view === "category" || !category) {
    return (
      <Screen scrollRef={scroll}>
        <PageHeader
          title="What's troubling you?"
          subtitle="Pick the closest area. A few questions will match you to the right facilities."
        />
        <Notice
          tone="warning"
          action={<LinkText title={`Call ${EMERGENCY_NUMBER}`} onPress={call} />}
        >
          If someone's life is in danger, call {EMERGENCY_NUMBER} now instead of using this
          assessment.
        </Notice>
        <View style={styles.grid}>
          {SYMPTOM_CATEGORIES.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={`${c.label}, ${c.specialty}`}
              onPress={() => start(c)}
              style={({ pressed }) => [
                styles.tile,
                pressed && { backgroundColor: colors.secondary },
              ]}
            >
              <Txt style={{ fontSize: 26, lineHeight: 34 }}>{c.emoji}</Txt>
              <Txt v="strong">{c.label}</Txt>
              <Txt v="caption">{c.specialty}</Txt>
            </Pressable>
          ))}
        </View>
        {assessment ? (
          <Card
            title="Last assessment"
            action={<LinkText title="View matches" onPress={() => setView("results")} />}
          >
            <Txt v="muted">
              {assessment.answers.concern} · {formatDate(assessment.createdAt)}
            </Txt>
          </Card>
        ) : null}
        <EmptyState
          icon={Search}
          title="Not sure where it fits?"
          body="Search by a service, test or type of equipment instead."
          action={
            <Button
              title="Open Find care"
              variant="secondary"
              onPress={() => router.navigate("/find-care")}
            />
          }
        />
      </Screen>
    );
  }

  const question = (
    title: string,
    children: ReactNode,
    next?: { ready: boolean; label?: string; go: () => void },
  ) => {
    const number = STEPS.indexOf(view as Step) + 1;
    return (
      <Screen scrollRef={scroll}>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <LinkText title="Back" onPress={back} />
            <Txt v="caption">
              {category.label} · {number} of {STEPS.length}
            </Txt>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: STEPS.length, now: number }}
            style={styles.track}
          >
            <View style={[styles.fill, { width: `${(number / STEPS.length) * 100}%` }]} />
          </View>
        </View>
        <Txt v="title" style={{ fontSize: 21, lineHeight: 29 }}>
          {title}
        </Txt>
        {children}
        {next ? (
          <Button title={next.label ?? "Continue"} disabled={!next.ready} onPress={next.go} />
        ) : null}
      </Screen>
    );
  };

  switch (view) {
    case "safety":
      return question(
        "First, is any of this happening now?",
        <View style={{ gap: 10 }}>
          {category.redFlags.map((flag) => (
            <Pressable
              key={flag}
              accessibilityRole="button"
              onPress={() => {
                setRedFlag(flag);
                setView("emergency");
              }}
              style={({ pressed }) => [styles.flag, pressed && { opacity: 0.7 }]}
            >
              <TriangleAlert size={20} color={colors.destructive} />
              <Txt style={{ flex: 1, fontFamily: fonts.semibold }}>{flag}</Txt>
            </Pressable>
          ))}
          <Button title="None of these" onPress={() => setView("when")} />
        </View>,
      );
    case "when":
      return question(
        "When did it start?",
        <ChipSelect options={WHEN} value={startedWhen} onChange={setStartedWhen} />,
        { ready: !!startedWhen, go: () => setView("severity") },
      );
    case "severity":
      return question(
        "How severe is it right now?",
        <View style={{ gap: 10 }}>
          <Txt v="muted">1 is very mild and 10 is the worst you can imagine.</Txt>
          <ChipSelect options={SEVERITY} value={severity} onChange={setSeverity} />
          {severity >= 8 ? (
            <Notice tone="warning">We'll rank facilities that are open now higher.</Notice>
          ) : null}
        </View>,
        { ready: severity > 0, go: () => setView("followups") },
      );
    case "followups":
      return question(
        "A little more detail",
        <View style={{ gap: 20 }}>
          {category.followUps.map((q) => (
            <View key={q.id} style={{ gap: 10 }}>
              <Txt v="strong">{q.question}</Txt>
              <ChipSelect
                options={q.chips.map((value) => ({ value, label: value }))}
                value={followUps[q.id] ?? ""}
                onChange={(value) => setFollowUps({ ...followUps, [q.id]: value })}
              />
            </View>
          ))}
        </View>,
        { ready: category.followUps.every((q) => followUps[q.id]), go: () => setView("history") },
      );
    case "history":
      return question(
        "Anything the clinician should know?",
        <View style={{ gap: 20 }}>
          <Field
            label="History or notes (optional)"
            value={history}
            onChangeText={setHistory}
            multiline
            placeholder="e.g. similar pain last year"
          />
          {available.length ? (
            <View style={{ gap: 10 }}>
              <Txt v="label">Readings to include with this assessment</Txt>
              <Wrap>
                {available.map((t) => (
                  <Chip
                    key={t}
                    role="checkbox"
                    label={MEASUREMENTS[t].label}
                    active={attached.includes(t)}
                    onPress={() =>
                      setAttached(
                        attached.includes(t) ? attached.filter((x) => x !== t) : [...attached, t],
                      )
                    }
                  />
                ))}
              </Wrap>
            </View>
          ) : null}
        </View>,
        { ready: true, label: "See my matches", go: finish },
      );
    default:
      return null;
  }
}

const useStyles = createStyles((colors) => ({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: {
    flexGrow: 1,
    flexBasis: "45%",
    gap: 4,
    padding: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  flag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
    backgroundColor: colors.destructiveSoft,
  },
  emergency: {
    gap: 14,
    padding: 20,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
    backgroundColor: colors.destructiveSoft,
  },
}));
