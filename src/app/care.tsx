import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { CalendarCheck, FileText, Plus } from "@/components/icons";
import { SlotPicker } from "@/components/slots";
import { Row, Screen, Sheet } from "@/components/layout";
import { toast } from "@/components/toast";
import {
  Button,
  Card,
  ChipSelect,
  EmptyState,
  Field,
  LinkText,
  Notice,
  Pill,
  Txt,
  Wrap,
} from "@/components/ui";
import {
  CYCLES,
  dayText,
  market,
  naira,
  openCheckout,
  problemText,
  statusText,
  statusTone,
  useAction,
  useLoad,
  whenText,
  type Booking,
  type Cycle,
  type Insurer,
  type MyInsurance,
  type Payment,
  type Plan,
  type Quote,
  type Subscription,
} from "@/lib/market";
import { isSample, useStore } from "@/lib/store";
import { useColors } from "@/theme";

const TABS = [
  { value: "bookings", label: "Bookings" },
  { value: "payments", label: "Payments" },
  { value: "plan", label: "My plan" },
  { value: "insurance", label: "Insurance" },
];

/** A signed-in client's bookings, payments, plan and insurance: the same records as on the website. */
export default function Care() {
  const { tab: first } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState(TABS.some((t) => t.value === first) ? first! : "bookings");
  // Guests have made-up data and no account on the server.
  if (isSample(useStore())) return <Redirect href="/directory" />;
  return (
    <Screen back="Bookings and payments">
      <ChipSelect options={TABS} value={tab} onChange={setTab} />
      {tab === "bookings" ? (
        <Bookings />
      ) : tab === "payments" ? (
        <Payments />
      ) : tab === "plan" ? (
        <MyPlan />
      ) : (
        <Insurance />
      )}
    </Screen>
  );
}

function Loaded<T>({
  state,
  children,
}: {
  state: ReturnType<typeof useLoad<T>>;
  children: (data: T) => ReactNode;
}) {
  const colors = useColors();
  // Coming back from the payment page, or from another screen, shows the latest.
  const { reload } = state;
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  if (state.problem) {
    return (
      <Notice
        tone="error"
        action={
          <Button size="sm" variant="outline" title="Try again" onPress={() => void reload()} />
        }
      >
        {state.problem}
      </Notice>
    );
  }
  return state.data ? (
    <>{children(state.data)}</>
  ) : (
    <ActivityIndicator color={colors.primary} accessibilityLabel="Loading" />
  );
}

function Bookings() {
  const bookings = useLoad<{ data: Booking[] }>("/api/client/bookings");
  const { busy, run } = useAction();
  const [moving, setMoving] = useState<Booking | null>(null);
  const [slot, setSlot] = useState("");

  const cancel = (b: Booking) =>
    Alert.alert(
      "Cancel this booking?",
      b.paymentStatus === "PAID" && b.paymentMethod === "PLATFORM"
        ? "You paid through TakeHealth, so our team will review your refund."
        : undefined,
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Cancel booking",
          style: "destructive",
          onPress: () =>
            void run(async () => {
              await market.post(`/api/client/bookings/${b.id}/cancel`);
              toast("Booking cancelled");
              await bookings.reload();
            }),
        },
      ],
    );

  return (
    <Loaded state={bookings}>
      {({ data }) => (
        <>
          {data.length ? null : (
            <EmptyState
              icon={CalendarCheck}
              title="No bookings yet"
              body="Book a visit with a facility TakeHealth has verified."
              action={
                <Button
                  title="Find a facility"
                  variant="secondary"
                  onPress={() => router.push("/directory")}
                />
              }
            />
          )}
          {data.map((b) => {
            const open =
              ["PENDING", "CONFIRMED", "RESCHEDULED"].includes(b.status) &&
              Date.parse(b.scheduledAt) > Date.now();
            return (
              <Card key={b.id} style={{ gap: 10 }}>
                <View style={{ gap: 3 }}>
                  <Txt v="strong">{b.facilityService?.name ?? "Visit"}</Txt>
                  <Txt v="caption">{b.facility?.name}</Txt>
                  <Txt v="caption">{whenText(b.scheduledAt)}</Txt>
                  <Txt v="caption">
                    {naira(b.priceKobo)},{" "}
                    {b.paymentMethod === "PLATFORM" ? "through TakeHealth" : "at the facility"}
                    {b.paymentStatus ? `: ${statusText(b.paymentStatus).toLowerCase()}` : ""}
                  </Txt>
                  {b.cancelReason ? <Txt v="caption">{b.cancelReason}</Txt> : null}
                </View>
                <Pill label={statusText(b.status)} tone={statusTone(b.status)} />
                {open ? (
                  <View style={{ gap: 8 }}>
                    {b.paymentMethod === "PLATFORM" && b.paymentStatus === "UNPAID" ? (
                      <Button
                        size="sm"
                        title={`Pay ${naira(b.priceKobo)}`}
                        loading={busy}
                        onPress={() =>
                          void run(async () => {
                            const payment = await market.post<Payment>(
                              `/api/client/bookings/${b.id}/pay`,
                              { fromApp: true },
                            );
                            if (!(await openCheckout(payment))) await bookings.reload();
                          })
                        }
                      />
                    ) : null}
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <Button
                        size="sm"
                        variant="outline"
                        title="Change time"
                        style={{ flex: 1 }}
                        onPress={() => {
                          setSlot("");
                          setMoving(b);
                        }}
                      />
                      <Button
                        size="sm"
                        variant="destructiveGhost"
                        title="Cancel"
                        style={{ flex: 1 }}
                        onPress={() => cancel(b)}
                      />
                    </View>
                  </View>
                ) : null}
              </Card>
            );
          })}
          {moving?.facility && moving.facilityService ? (
            <Sheet open title="Choose another time" onClose={() => setMoving(null)}>
              <SlotPicker
                facilityId={moving.facility.id}
                serviceId={moving.facilityService.id}
                slot={slot}
                onSlot={setSlot}
              />
              <Button
                title="Move booking"
                disabled={!slot}
                loading={busy}
                onPress={() =>
                  void run(async () => {
                    await market.post(`/api/client/bookings/${moving.id}/reschedule`, {
                      scheduledAt: slot,
                    });
                    setMoving(null);
                    toast("New time sent to the facility");
                    await bookings.reload();
                  })
                }
              />
            </Sheet>
          ) : null}
        </>
      )}
    </Loaded>
  );
}

function Payments() {
  const payments = useLoad<{ data: Payment[] }>("/api/client/payments");
  return (
    <Loaded state={payments}>
      {({ data }) =>
        data.length ? (
          data.map((p) => (
            <Card key={p.reference} style={{ gap: 8 }}>
              <Txt v="strong">{p.description}</Txt>
              <Txt v="caption">
                {naira(p.amountKobo)}, {dayText(p.paidAt ?? p.createdAt)}
              </Txt>
              <Pill label={statusText(p.status)} tone={statusTone(p.status)} />
              <LinkText
                title={p.receiptNumber ? "Receipt" : "Details"}
                onPress={() =>
                  router.push({
                    pathname: "/payment/[reference]",
                    params: { reference: p.reference },
                  })
                }
              />
            </Card>
          ))
        ) : (
          <EmptyState
            icon={FileText}
            title="No payments yet"
            body="Payments you make through TakeHealth and receipts appear here."
          />
        )
      }
    </Loaded>
  );
}

function MyPlan() {
  const current = useLoad<{ subscription: Subscription | null }>("/api/client/subscription");
  const plans = useLoad<{ data: Plan[] }>("/api/directory/plans?audience=CLIENT");
  const [cycle, setCycle] = useState<Cycle>("MONTHLY");
  const [buying, setBuying] = useState<Plan | null>(null);
  const { busy, run } = useAction();
  return (
    <>
      <Loaded state={current}>
        {({ subscription: s }) =>
          s ? (
            <Card
              title={`${s.plan.name} plan`}
              action={<Pill label={statusText(s.status)} tone={statusTone(s.status)} />}
            >
              <Row
                label={s.status === "GRACE" ? "Ended on" : "Paid until"}
                value={dayText(s.currentPeriodEnd)}
              />
              {s.status === "GRACE" ? (
                <Row label="Benefits stop on" value={dayText(s.graceEndsAt)} />
              ) : null}
              {s.nextPlan ? <Row label="At the next renewal" value={s.nextPlan.name} /> : null}
              <Txt v="caption" style={{ marginVertical: 8 }}>
                {s.cancelAtPeriodEnd
                  ? "This plan stops when the paid period ends."
                  : "We remind you before it ends. Nothing is charged until you renew it yourself."}
              </Txt>
              <Button
                size="sm"
                variant="outline"
                loading={busy}
                title={s.cancelAtPeriodEnd ? "Keep my plan" : "Stop at the end of the period"}
                onPress={() =>
                  void run(async () => {
                    await market.post("/api/client/subscription/cancel", {
                      cancel: !s.cancelAtPeriodEnd,
                    });
                    await current.reload();
                  })
                }
              />
            </Card>
          ) : (
            <Notice>
              You have no plan. Finding facilities and booking visits doesn't need one.
            </Notice>
          )
        }
      </Loaded>
      <Loaded state={plans}>
        {({ data }) =>
          data.some((p) => p.prices.length) ? (
            <>
              <ChipSelect options={CYCLES} value={cycle} onChange={setCycle} />
              {data.map((p) => {
                const price = p.prices.find((x) => x.cycle === cycle);
                return price ? (
                  <Card key={p.id} style={{ gap: 8 }}>
                    <Txt v="heading">{p.name}</Txt>
                    {p.description ? <Txt v="muted">{p.description}</Txt> : null}
                    <Txt v="strong">{naira(price.amountKobo)}</Txt>
                    {p.entitlements
                      .filter((e) => e.limit !== 0)
                      .map((e) => (
                        <Txt key={e.key} v="caption">
                          {e.limit == null ? e.label : `${e.label}: ${e.limit}`}
                        </Txt>
                      ))}
                    <Button
                      size="sm"
                      title={
                        p.id === current.data?.subscription?.plan.id ? "Renew" : `Choose ${p.name}`
                      }
                      disabled={!current.data}
                      onPress={() => setBuying(p)}
                    />
                  </Card>
                ) : null;
              })}
              {data.some((p) => p.prices.some((x) => x.cycle === cycle)) ? null : (
                <Txt v="muted">No plan is sold for this period.</Txt>
              )}
            </>
          ) : (
            <Txt v="muted">Plans aren't on sale yet.</Txt>
          )
        }
      </Loaded>
      {buying ? (
        <BuySheet
          plan={buying}
          cycle={cycle}
          onClose={() => setBuying(null)}
          onDone={current.reload}
        />
      ) : null}
    </>
  );
}

const KIND: Record<Quote["kind"], string> = {
  NEW: "Starts as soon as payment is confirmed.",
  RENEWAL: "Adds another period after the one you have.",
  UPGRADE:
    "Starts as soon as payment is confirmed. What is left of your current plan is taken off.",
  CHANGE_AT_RENEWAL:
    "Your current plan runs until it ends. This one takes over when you next renew.",
  KEEP: "You keep the plan you have.",
};

function BuySheet({
  plan,
  cycle,
  onClose,
  onDone,
}: {
  plan: Plan;
  cycle: Cycle;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const { busy, run } = useAction();
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const body = { planId: plan.id, cycle, ...(code.trim() ? { discountCode: code.trim() } : {}) };
  const price = () =>
    run(async () => {
      setProblem(null);
      setQuote(null);
      try {
        setQuote(await market.post<Quote>("/api/client/subscription/quote", body));
      } catch (e) {
        setProblem(problemText(e));
      }
    });
  return (
    <Sheet open title={`${plan.name} plan`} onClose={onClose}>
      <Field
        label="Discount code (optional)"
        value={code}
        autoCapitalize="characters"
        onChangeText={(v) => {
          setCode(v);
          // The price shown must always be for the code typed.
          setQuote(null);
        }}
      />
      {problem ? <Notice tone="error">{problem}</Notice> : null}
      {quote ? (
        <Card>
          {quote.creditKobo ? (
            <Row label="Left on your current plan" value={`−${naira(quote.creditKobo)}`} />
          ) : null}
          {quote.discountKobo ? (
            <Row label="Discount" value={`−${naira(quote.discountKobo)}`} />
          ) : null}
          <Row label="To pay now" value={naira(quote.totalKobo)} />
          <Row label="Runs" value={`${dayText(quote.startsAt)} to ${dayText(quote.endsAt)}`} />
          <Txt v="caption">{KIND[quote.kind]}</Txt>
        </Card>
      ) : null}
      {quote ? (
        <Button
          title={quote.totalKobo ? `Pay ${naira(quote.totalKobo)}` : "Confirm"}
          loading={busy}
          onPress={() =>
            void run(async () => {
              const { payment } = await market.post<{ payment: Payment | null }>(
                "/api/client/subscription",
                { ...body, fromApp: true },
              );
              onClose();
              if (!(await openCheckout(payment))) {
                toast("Your plan is updated");
                await onDone();
              }
            })
          }
        />
      ) : (
        <Button title="See the price" loading={busy} onPress={() => void price()} />
      )}
    </Sheet>
  );
}

function Insurance() {
  const mine = useLoad<{ data: MyInsurance[] }>("/api/client/insurance");
  const insurers = useLoad<{ data: Insurer[] }>("/api/directory/insurers");
  const [adding, setAdding] = useState<Insurer | null>(null);
  const { run } = useAction();
  return (
    <>
      <Loaded state={mine}>
        {({ data }) => (
          <>
            {data.map((i) => (
              <Card
                key={i.id}
                title={i.partner.name}
                action={<Pill label={statusText(i.status)} tone={statusTone(i.status)} />}
              >
                <Row label="Member number" value={i.memberNumber} />
                <Row label="Name on the policy" value={i.holderName} />
                <Row label="Plan" value={i.plan?.name} />
                <Row label="Valid until" value={i.validUntil ? dayText(i.validUntil) : null} />
                {i.reviewNote ? <Txt v="caption">{i.reviewNote}</Txt> : null}
                {i.eligibility.map((e) => (
                  <Row
                    key={e.id}
                    label={`${e.service}, ${e.facility.name}`}
                    value={statusText(e.status)}
                  />
                ))}
                {i.claims.map((c) => (
                  <Row
                    key={c.id}
                    label={`Claim ${c.reference}`}
                    value={`${naira(c.approvedKobo ?? c.amountKobo)}, ${statusText(c.status).toLowerCase()}`}
                  />
                ))}
                <Button
                  size="sm"
                  variant="destructiveGhost"
                  title="Remove"
                  accessibilityLabel={`Remove ${i.partner.name}`}
                  onPress={() =>
                    Alert.alert(`Remove your ${i.partner.name} insurance?`, undefined, [
                      { text: "Keep it", style: "cancel" },
                      {
                        text: "Remove",
                        style: "destructive",
                        onPress: () =>
                          void run(async () => {
                            await market.remove(`/api/client/insurance/${i.id}`);
                            await mine.reload();
                          }),
                      },
                    ])
                  }
                />
              </Card>
            ))}
            <Txt v="section">Add your insurance</Txt>
            <Loaded state={insurers}>
              {({ data: all }) => {
                const left = all.filter((x) => !data.some((i) => i.partner.id === x.id));
                return left.length ? (
                  <Wrap>
                    {left.map((x) => (
                      <Button
                        key={x.id}
                        size="sm"
                        variant="outline"
                        icon={Plus}
                        title={x.name}
                        onPress={() => setAdding(x)}
                      />
                    ))}
                  </Wrap>
                ) : (
                  <Txt v="muted">
                    {all.length
                      ? "You've added every insurer on TakeHealth."
                      : "No insurers have joined TakeHealth yet."}
                  </Txt>
                );
              }}
            </Loaded>
          </>
        )}
      </Loaded>
      {adding ? (
        <InsuranceSheet insurer={adding} onClose={() => setAdding(null)} onSaved={mine.reload} />
      ) : null}
    </>
  );
}

function InsuranceSheet({
  insurer,
  onClose,
  onSaved,
}: {
  insurer: Insurer;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { profile } = useStore();
  const [memberNumber, setMemberNumber] = useState("");
  const [holderName, setHolderName] = useState(profile.fullName);
  const [planId, setPlanId] = useState<string | null>(null);
  const { busy, run } = useAction();
  return (
    <Sheet open title={insurer.name} onClose={onClose}>
      <Notice>The insurer checks these details before they count.</Notice>
      <Field
        label="Member number"
        value={memberNumber}
        onChangeText={setMemberNumber}
        autoCapitalize="characters"
      />
      <Field label="Name on the policy" value={holderName} onChangeText={setHolderName} />
      {insurer.plans.length ? (
        <View style={{ gap: 8 }}>
          <Txt v="label">Plan</Txt>
          <ChipSelect
            options={[
              { value: null as string | null, label: "I'm not sure" },
              ...insurer.plans.map((p) => ({ value: p.id as string | null, label: p.name })),
            ]}
            value={planId}
            onChange={setPlanId}
          />
        </View>
      ) : null}
      <Button
        title="Save"
        loading={busy}
        disabled={!memberNumber.trim() || !holderName.trim()}
        onPress={() =>
          void run(async () => {
            await market.put("/api/client/insurance", {
              partnerId: insurer.id,
              planId,
              memberNumber: memberNumber.trim(),
              holderName: holderName.trim(),
            });
            onClose();
            toast("Sent to the insurer to confirm");
            await onSaved();
          })
        }
      />
    </Sheet>
  );
}
