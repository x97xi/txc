import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const DEFAULT_CLOUD_NAME = "demo";
const UPLOAD_PRESET = "privacy_unsigned";

let cachedCloud: string | null = null;

export async function getCloudName(): Promise<string> {
  if (cachedCloud) return cachedCloud;
  try {
    const snap = await getDoc(doc(db, "settings", "cloudinary"));
    if (snap.exists()) {
      const cn = (snap.data().cloudName || "").trim();
      if (cn) {
        cachedCloud = cn;
        return cn;
      }
    }
  } catch {}
  return DEFAULT_CLOUD_NAME;
}

export function clearCloudNameCache() {
  cachedCloud = null;
}

export async function uploadToCloudinary(file: File): Promise<string> {
  const cloudName = await getCloudName();
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(url, { method: "POST", body: fd });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Upload failed: ${err}`);
  }
  const data = await res.json();
  return data.secure_url as string;
}
