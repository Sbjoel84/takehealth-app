import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { API_URL, ApiError, token } from "@/lib/api";

/** Receipts and documents, sent to and opened from the TakeHealth server. */

const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_BYTES = 5 * 1024 * 1024;
export const FILE_HINT = "JPG, PNG, WEBP or PDF, up to 5 MB.";

export interface PickedFile {
  fileName: string;
  mimeType: string;
  /** Base64. */
  data: string;
}

const remove = (item: File | Directory) => {
  try {
    if (item.exists) item.delete();
  } catch {
    // Already gone, or in use. The phone clears this folder itself.
  }
};

/** Asks for a file. Null when the person changes their mind; an ApiError when it can't be used. */
export async function pickFile(): Promise<PickedFile | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: TYPES, copyToCacheDirectory: true });
  const asset = picked.assets?.[0];
  if (picked.canceled || !asset) return null;
  const copy = new File(asset.uri);
  try {
    if (!TYPES.includes(asset.mimeType ?? "")) {
      throw new ApiError("Choose a JPG, PNG or WEBP image, or a PDF.", 400);
    }
    if ((asset.size ?? copy.size ?? 0) > MAX_BYTES) {
      throw new ApiError("Choose a file of 5 MB or smaller.", 413);
    }
    return { fileName: asset.name, mimeType: asset.mimeType!, data: await copy.base64() };
  } finally {
    // Health and payment files must not stay behind in the app's temporary storage.
    remove(copy);
  }
}

const opened = () => new Directory(Paths.cache, "opened-documents");

/** Removes documents that were downloaded to be looked at. */
export const clearOpenedFiles = () => remove(opened());

/** Downloads a document and lets the person choose an app to open it in. */
export async function openDocument(doc: { id: string; fileName: string; mimeType: string }) {
  clearOpenedFiles();
  const folder = opened();
  folder.create({ intermediates: true, idempotent: true });
  let file: File;
  try {
    file = await File.downloadFileAsync(
      `${API_URL}/api/me/documents/${encodeURIComponent(doc.id)}/file`,
      new File(folder, `${doc.id}-${doc.fileName}`),
      {
        headers: { Origin: "takehealth://", Authorization: `Bearer ${await token.get()}` },
        idempotent: true,
      },
    );
  } catch {
    throw new ApiError("Couldn't download this document. Check your connection and try again.", 0);
  }
  await Sharing.shareAsync(file.uri, { mimeType: doc.mimeType, dialogTitle: "Open document" });
}
