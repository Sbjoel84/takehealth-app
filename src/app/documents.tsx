import { useState } from "react";
import { Alert, View } from "react-native";
import { Redirect } from "expo-router";
import { FileText, Plus } from "@/components/icons";
import { Screen, Sheet } from "@/components/layout";
import { Loaded } from "@/components/loaded";
import { toast } from "@/components/toast";
import {
  Button,
  Card,
  ChipSelect,
  EmptyState,
  Field,
  PageHeader,
  Pill,
  Txt,
} from "@/components/ui";
import { FILE_HINT, openDocument, pickFile, type PickedFile } from "@/lib/files";
import { dayText, market, useAction, useLoad } from "@/lib/market";
import { isSample, useStore } from "@/lib/store";

interface ClientDocument {
  id: string;
  title: string;
  type: string;
  fileName: string;
  mimeType: string;
  uploadedByClient: boolean;
  verifiedAt: string | null;
  createdAt: string;
}

const TYPES = [
  { value: "MEDICAL_RECORD", label: "Medical record" },
  { value: "LAB_RESULT", label: "Lab result" },
  { value: "PRESCRIPTION", label: "Prescription" },
  { value: "INSURANCE_DOC", label: "Insurance" },
  { value: "ID_VERIFICATION", label: "ID" },
  { value: "CONSENT_FORM", label: "Consent form" },
  { value: "PHOTO", label: "Photo" },
  { value: "OTHER", label: "Other" },
];

/** The same documents as in the website's client portal. */
export default function Documents() {
  const state = useStore();
  const sample = isSample(state);
  const documents = useLoad<{ data: ClientDocument[] }>(sample ? null : "/api/me/documents");
  const { busy, run } = useAction();
  const [adding, setAdding] = useState(false);
  if (sample) return <Redirect href="/my-health" />;

  const remove = (d: ClientDocument) =>
    Alert.alert(`Remove ${d.title}?`, "TakeHealth's team will no longer see it.", [
      { text: "Keep it", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          void run(async () => {
            await market.remove(`/api/me/documents/${d.id}`);
            toast("Document removed");
            await documents.reload();
          }),
      },
    ]);

  return (
    <Screen back="Documents">
      <PageHeader
        title="Your documents"
        subtitle="Files you've sent TakeHealth, and files the team has shared with you."
      />
      {state.registration === "APPROVED" ? (
        <Button title="Add a document" icon={Plus} onPress={() => setAdding(true)} />
      ) : (
        <Txt v="muted">You can add documents once your registration is approved.</Txt>
      )}
      <Loaded state={documents}>
        {({ data }) =>
          data.length ? (
            data.map((d) => {
              const unchecked = d.uploadedByClient && !d.verifiedAt;
              return (
                <Card key={d.id} style={{ gap: 10 }}>
                  <View style={{ gap: 3 }}>
                    <Txt v="strong">{d.title}</Txt>
                    <Txt v="caption">
                      {TYPES.find((t) => t.value === d.type)?.label ?? "Document"} ·{" "}
                      {dayText(d.createdAt)}
                    </Txt>
                  </View>
                  <Pill
                    label={
                      unchecked
                        ? "Waiting to be checked"
                        : d.uploadedByClient
                          ? "Accepted"
                          : "From TakeHealth"
                    }
                    tone={unchecked ? "amber" : "primary"}
                  />
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button
                      size="sm"
                      variant="outline"
                      title="Open"
                      accessibilityLabel={`Open ${d.title}`}
                      style={{ flex: 1 }}
                      disabled={busy}
                      onPress={() => void run(() => openDocument(d))}
                    />
                    {unchecked ? (
                      <Button
                        size="sm"
                        variant="destructiveGhost"
                        title="Remove"
                        accessibilityLabel={`Remove ${d.title}`}
                        style={{ flex: 1 }}
                        disabled={busy}
                        onPress={() => remove(d)}
                      />
                    ) : null}
                  </View>
                </Card>
              );
            })
          ) : (
            <EmptyState
              icon={FileText}
              title="No documents yet"
              body="Lab results, prescriptions and other files will appear here."
            />
          )
        }
      </Loaded>
      {adding ? (
        <AddDocument
          onClose={() => setAdding(false)}
          onAdded={() => {
            setAdding(false);
            void documents.reload();
          }}
        />
      ) : null}
    </Screen>
  );
}

function AddDocument({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("MEDICAL_RECORD");
  const [file, setFile] = useState<PickedFile | null>(null);
  const [problem, setProblem] = useState("");
  const { busy, run } = useAction();

  const choose = () =>
    void run(async () => {
      const picked = await pickFile();
      if (picked) setFile(picked);
    });
  const send = () => {
    if (!title.trim() || !file) {
      setProblem(title.trim() ? "Choose a file to send." : "Enter a title.");
      return;
    }
    setProblem("");
    void run(async () => {
      await market.post("/api/me/documents", { title: title.trim(), type, ...file });
      toast("Document sent to TakeHealth");
      onAdded();
    });
  };

  return (
    <Sheet open title="Add a document" onClose={onClose}>
      <Field
        label="Title"
        value={title}
        onChangeText={setTitle}
        maxLength={200}
        placeholder="e.g. Blood test, March"
        error={problem || null}
      />
      <View style={{ gap: 8 }}>
        <Txt v="label">What is it?</Txt>
        <ChipSelect options={TYPES} value={type} onChange={setType} />
      </View>
      <Button
        title={file ? "Choose another file" : "Choose a file"}
        variant="outline"
        disabled={busy}
        onPress={choose}
      />
      <Txt v="caption">{file ? file.fileName : FILE_HINT}</Txt>
      <Button title="Send document" loading={busy} onPress={send} />
    </Sheet>
  );
}
