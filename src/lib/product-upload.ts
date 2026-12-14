import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import {
  IMAGE_MAX_BYTES,
  VIDEO_MAX_BYTES,
  classifyMedia,
  safeOriginalName,
  storedExtension,
  type ProductMediaKind,
} from "@/lib/product-media";

export type UploadFileLike = {
  name: string;
  type: string;
  size: number;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

export function isUploadFileLike(value: unknown): value is UploadFileLike {
  if (!value || typeof value !== "object") return false;
  const file = value as Record<string, unknown>;
  return (
    typeof file.name === "string" &&
    typeof file.type === "string" &&
    typeof file.size === "number" &&
    typeof file.arrayBuffer === "function"
  );
}

function startsWith(bytes: Uint8Array, sig: number[]) {
  if (bytes.length < sig.length) return false;
  return sig.every((b, i) => bytes[i] === b);
}

function isJpeg(bytes: Uint8Array) {
  return startsWith(bytes, [0xff, 0xd8, 0xff]);
}

function isPng(bytes: Uint8Array) {
  return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

function isGif(bytes: Uint8Array) {
  return startsWith(bytes, [0x47, 0x49, 0x46, 0x38]);
}

function isWebp(bytes: Uint8Array) {
  return (
    bytes.length >= 12 &&
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

function isHeicLike(bytes: Uint8Array) {
  if (bytes.length < 12) return false;
  const box = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
  if (box !== "ftyp") return false;
  const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
  return ["heic", "heix", "hevc", "hevx", "mif1", "msf1", "heim", "heis"].includes(brand);
}

function looksLikeImage(bytes: Uint8Array) {
  return isJpeg(bytes) || isPng(bytes) || isGif(bytes) || isWebp(bytes);
}

export async function storeProductUpload(file: UploadFileLike) {
  const name = file.name || "upload.jpg";
  const mime = file.type || "";
  let kind = classifyMedia(name, mime);

  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length <= 0) {
    return { ok: false as const, error: "Пустой файл" };
  }

  // Phone photos often come as HEIC renamed to .jpg — browser won't show them.
  if (isHeicLike(bytes)) {
    const ext = name.toLowerCase();
    if (ext.endsWith(".jpg") || ext.endsWith(".jpeg") || mime.includes("jpeg") || mime.includes("jpg")) {
      return {
        ok: false as const,
        error:
          "Файл похож на HEIC, хотя расширение JPG. Сохраните фото как настоящий JPG/PNG или загрузите .heic",
      };
    }
    kind = "IMAGE";
  } else if (looksLikeImage(bytes)) {
    kind = "IMAGE";
  } else if (!kind) {
    return { ok: false as const, error: "Нужен файл изображения или видео (JPG, PNG, WebP, MP4 и др.)" };
  }

  // Prefer binary sniff over a mismatched MIME for JPEG.
  if (kind === "IMAGE" && !looksLikeImage(bytes) && !isHeicLike(bytes)) {
    // Allow uncommon formats (TIFF/BMP/AVIF) by extension/MIME, but reject obvious non-images labeled as jpg.
    const lower = name.toLowerCase();
    if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || mime.includes("jpeg")) {
      return {
        ok: false as const,
        error: "Файл с расширением JPG не является корректным JPEG",
      };
    }
  }

  const maxBytes = kind === "IMAGE" ? IMAGE_MAX_BYTES : VIDEO_MAX_BYTES;
  if (bytes.length > maxBytes) {
    const limit = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false as const,
      error: kind === "IMAGE" ? `Фото больше ${limit} МБ` : `Видео больше ${limit} МБ`,
    };
  }

  const resolvedKind = kind as ProductMediaKind;
  const ext = isJpeg(bytes)
    ? "jpg"
    : isPng(bytes)
      ? "png"
      : isWebp(bytes)
        ? "webp"
        : isGif(bytes)
          ? "gif"
          : storedExtension(name, mime, resolvedKind);

  const filename = `product-${resolvedKind === "IMAGE" ? "img" : "vid"}-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), bytes);

  return {
    ok: true as const,
    url: `/uploads/${filename}`,
    kind: resolvedKind,
    mimeType: (mime || (resolvedKind === "IMAGE" ? "image/jpeg" : "video/mp4")).slice(0, 120),
    originalName: safeOriginalName(name),
  };
}
