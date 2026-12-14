export const PRODUCT_MEDIA_KINDS = ["IMAGE", "VIDEO"] as const;

export type ProductMediaKind = (typeof PRODUCT_MEDIA_KINDS)[number];

export type ProductMediaDTO = {
  id: string;
  kind: ProductMediaKind;
  url: string;
  mimeType: string;
  originalName: string;
  sortOrder: number;
};

export type ProductMediaInput = {
  url: string;
  kind: ProductMediaKind;
  mimeType?: string;
  originalName?: string;
};

export const IMAGE_MAX_BYTES = 25 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 80 * 1024 * 1024;
export const MAX_GALLERY_IMAGES = 40;
export const MAX_GALLERY_VIDEOS = 20;

const IMAGE_EXT = new Set([
  "jpg",
  "jpeg",
  "jpe",
  "jfif",
  "png",
  "gif",
  "webp",
  "avif",
  "bmp",
  "tif",
  "tiff",
  "heic",
  "heif",
  "ico",
  "jp2",
  "jxl",
]);

const VIDEO_EXT = new Set([
  "mp4",
  "m4v",
  "webm",
  "mov",
  "qt",
  "avi",
  "mkv",
  "ogv",
  "ogg",
  "3gp",
  "3g2",
  "mpeg",
  "mpg",
  "mpe",
  "m2v",
  "wmv",
  "flv",
  "ts",
  "mts",
  "m2ts",
]);

const INLINE_VIDEO_EXT = new Set(["mp4", "m4v", "webm", "ogg", "ogv", "mov", "qt"]);

const BLOCKED_EXT = new Set([
  "svg",
  "svgz",
  "html",
  "htm",
  "xhtml",
  "js",
  "mjs",
  "cjs",
  "xml",
  "php",
  "exe",
  "bat",
  "cmd",
  "sh",
  "pdf",
]);

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/bmp": "bmp",
  "image/tiff": "tiff",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/jxl": "jxl",
  "image/jp2": "jp2",
  "image/x-icon": "ico",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "video/ogg": "ogv",
  "video/x-msvideo": "avi",
  "video/x-matroska": "mkv",
  "video/3gpp": "3gp",
  "video/mpeg": "mpeg",
  "video/x-flv": "flv",
  "video/x-ms-wmv": "wmv",
};

export function extensionOf(name: string) {
  const base = name.split(/[/\\?#]/).pop() || "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return "";
  return base
    .slice(dot + 1)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function mimeTypeOf(mime: string) {
  return mime.toLowerCase().split(";")[0]?.trim() || "";
}

export function classifyMedia(name: string, mime: string): ProductMediaKind | null {
  const ext = extensionOf(name);
  const type = mimeTypeOf(mime);
  if (BLOCKED_EXT.has(ext) || type === "image/svg+xml" || type.includes("svg")) return null;

  if (ext) {
    if (VIDEO_EXT.has(ext)) return type.startsWith("image/") ? null : "VIDEO";
    if (IMAGE_EXT.has(ext)) return type.startsWith("video/") ? null : "IMAGE";
  }

  if (type.startsWith("image/")) return "IMAGE";
  if (type.startsWith("video/")) return "VIDEO";
  return null;
}

export function storedExtension(name: string, mime: string, kind: ProductMediaKind) {
  const ext = extensionOf(name);
  if (ext && !BLOCKED_EXT.has(ext) && (IMAGE_EXT.has(ext) || VIDEO_EXT.has(ext))) return ext;
  const fromMime = MIME_EXT[mimeTypeOf(mime)];
  if (fromMime) return fromMime;
  return kind === "IMAGE" ? "jpg" : "mp4";
}

export function kindFromUrl(url: string): ProductMediaKind | null {
  return classifyMedia(url.split("?")[0]?.split("#")[0] || url, "");
}

export function videoPlaysInline(url: string) {
  const ext = extensionOf(url);
  return INLINE_VIDEO_EXT.has(ext);
}

export function safeOriginalName(name: string) {
  const base = (name.split(/[/\\]/).pop() || "").replace(/[\u0000-\u001f]/g, "").trim();
  return base.slice(0, 180);
}

export function sanitizeMediaUrl(raw: string) {
  const url = raw.trim();
  if (!url || url.length > 2000) return null;
  if (url.startsWith("/")) {
    if (url.startsWith("//") || url.includes("..") || url.includes("\\") || url.includes("\0")) {
      return null;
    }
    if (!/^\/[A-Za-z0-9._~/-]+$/.test(url)) return null;
    return url;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeProductMedia(input: ProductMediaInput[]) {
  const images: ProductMediaInput[] = [];
  const videos: ProductMediaInput[] = [];

  for (const item of input) {
    const url = sanitizeMediaUrl(item.url);
    if (!url) return { ok: false as const, error: "Некорректная ссылка на файл" };
    if (item.kind !== "IMAGE" && item.kind !== "VIDEO") {
      return { ok: false as const, error: "Неизвестный тип файла" };
    }
    const fromUrl = kindFromUrl(url);
    if (fromUrl && fromUrl !== item.kind) {
      return { ok: false as const, error: "Тип файла не совпадает со ссылкой" };
    }
    const row: ProductMediaInput = {
      url,
      kind: item.kind,
      mimeType: (item.mimeType || "").slice(0, 120),
      originalName: safeOriginalName(item.originalName || ""),
    };
    if (item.kind === "IMAGE") images.push(row);
    else videos.push(row);
  }

  if (images.length > MAX_GALLERY_IMAGES) {
    return { ok: false as const, error: `Не больше ${MAX_GALLERY_IMAGES} фото в галерее` };
  }
  if (videos.length > MAX_GALLERY_VIDEOS) {
    return { ok: false as const, error: `Не больше ${MAX_GALLERY_VIDEOS} видео` };
  }

  return { ok: true as const, items: [...images, ...videos] };
}

export function coverFromMedia(items: ProductMediaInput[]) {
  return items.find((item) => item.kind === "IMAGE")?.url ?? null;
}

export function catalogAssetUrl(url: string | null) {
  if (!url) return null;
  if (url.startsWith("/products/")) return url.replace(/\.(png|jpe?g)$/i, ".webp");
  return url;
}
