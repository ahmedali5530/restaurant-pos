/** Max binary/image upload size in bytes. Override via VITE_MAX_UPLOAD_BYTES (default 500 KB). */
export const MAX_UPLOAD_BYTES =
  Number(import.meta.env.VITE_MAX_UPLOAD_BYTES) || 500 * 1024;

/** Max CSV import file size in bytes. Override via VITE_MAX_CSV_UPLOAD_BYTES (default 2 MB). */
export const MAX_CSV_UPLOAD_BYTES =
  Number(import.meta.env.VITE_MAX_CSV_UPLOAD_BYTES) || 2 * 1024 * 1024;

/** Max smart/AI import upload (images, PDF, Excel). Override via VITE_MAX_IMPORT_UPLOAD_BYTES (default 10 MB). */
export const MAX_IMPORT_UPLOAD_BYTES =
  Number(import.meta.env.VITE_MAX_IMPORT_UPLOAD_BYTES) || 10 * 1024 * 1024;

/**
 * Formats a byte count for display (e.g. 512000 → "500 KB").
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${Number.isInteger(kb) ? kb : kb.toFixed(1)} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`;
};

/**
 * Throws if the file exceeds MAX_UPLOAD_BYTES.
 */
export const assertFileWithinLimit = (
  file: File,
  maxBytes: number = MAX_UPLOAD_BYTES
): void => {
  if (file.size > maxBytes) {
    throw new Error(
      `File exceeds the maximum size of ${formatFileSize(maxBytes)}.`
    );
  }
};

/**
 * Downloads an ArrayBuffer as a file
 * @param arrayBuffer - The ArrayBuffer or string (base64) to download
 * @param filename - The name of the file to download
 * @param mimeType - The MIME type of the file (default: 'application/octet-stream')
 */
export const downloadArrayBuffer = (
  arrayBuffer: ArrayBuffer | string,
  filename: string,
  mimeType: string = 'application/octet-stream'
) => {
  const buffer = toArrayBuffer(arrayBuffer);
  const blob = new Blob([buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * MIME types that are safe to hand to the browser's inline viewer from a
 * same-origin Blob URL. Anything else (notably text/html and image/svg+xml,
 * which can execute script on the app origin) is forced to a download.
 */
const INLINE_VIEWABLE_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/bmp',
  'text/plain',
]);

/**
 * Opens an ArrayBuffer in a new browser tab (PDFs/images render inline via
 * the browser's own viewer, which has its own download/print controls)
 * instead of forcing an immediate download. Call must happen synchronously
 * inside the click handler or popup blockers will block the new tab; the
 * object URL is revoked after a delay so the new tab has time to load it.
 *
 * The MIME type comes from the uploaded file, so it is treated as untrusted:
 * only known-safe types render inline, everything else is served as
 * application/octet-stream (a download) to prevent stored XSS on the app
 * origin via an uploaded HTML/SVG file.
 */
export const viewArrayBufferInNewTab = (
  arrayBuffer: ArrayBuffer | string,
  mimeType: string = 'application/octet-stream'
) => {
  const buffer = toArrayBuffer(arrayBuffer);
  const safeMimeType = INLINE_VIEWABLE_MIME_TYPES.has(mimeType)
    ? mimeType
    : 'application/octet-stream';
  const blob = new Blob([buffer], { type: safeMimeType });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

/**
 * Converts binary data from SurrealDB (Uint8Array, ArrayBuffer, number[],
 * Node Buffer-like, base64 string) to Uint8Array.
 */
export const toUint8Array = (value: unknown): Uint8Array => {
  if (value instanceof Uint8Array) {
    return value;
  }
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value);
  }
  if (ArrayBuffer.isView(value)) {
    const view = value as ArrayBufferView;
    return new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  }
  if (typeof value === 'string') {
    const binaryString = atob(value);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }
  // JSON / idb round-trips sometimes yield number[] or Buffer-shaped objects.
  if (Array.isArray(value) && value.every((n) => typeof n === 'number')) {
    return Uint8Array.from(value);
  }
  if (value && typeof value === 'object') {
    const obj = value as { data?: unknown; type?: unknown };
    if (
      Array.isArray(obj.data) &&
      obj.data.every((n) => typeof n === 'number')
    ) {
      return Uint8Array.from(obj.data as number[]);
    }
    // JSON.stringify(Uint8Array) → { "0": n, "1": n, ... } (gateway snapshot).
    const keys = Object.keys(obj);
    if (
      keys.length > 0 &&
      keys.every((k) => /^\d+$/.test(k)) &&
      keys.every((k) => typeof (obj as Record<string, unknown>)[k] === 'number')
    ) {
      const arr = keys
        .map((k) => Number(k))
        .sort((a, b) => a - b)
        .map((k) => (obj as Record<number, number>)[k]);
      return Uint8Array.from(arr);
    }
  }
  throw new Error('Invalid value type for binary conversion');
};

/**
 * Converts a value that might be ArrayBuffer or string to ArrayBuffer
 */
export const toArrayBuffer = (value: ArrayBuffer | Uint8Array | string): ArrayBuffer => {
  if (value instanceof ArrayBuffer) {
    return value;
  }
  if (value instanceof Uint8Array) {
    return toUint8Array(value).buffer.slice(
      value.byteOffset,
      value.byteOffset + value.byteLength
    ) as ArrayBuffer;
  }
  if (typeof value === 'string') {
    return <ArrayBuffer>toUint8Array(value).buffer;
  }
  throw new Error('Invalid value type for ArrayBuffer conversion');
};

/**
 * Attempts to detect the MIME type from file content or uses a default
 * @param arrayBuffer - The ArrayBuffer or string (base64) to analyze
 * @param defaultMimeType - Default MIME type if detection fails
 */
export const detectMimeType = (
  arrayBuffer: ArrayBuffer | Uint8Array | string,
  defaultMimeType: string = 'application/octet-stream'
): string => {
  const buffer = arrayBuffer instanceof Uint8Array
    ? arrayBuffer.buffer.slice(arrayBuffer.byteOffset, arrayBuffer.byteOffset + arrayBuffer.byteLength)
  : toArrayBuffer(arrayBuffer);
  // Check for common file signatures
  const bytes = new Uint8Array(buffer.slice(0, 4));
  
  // PDF
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return 'application/pdf';
  }
  
  // PNG
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
    return 'image/png';
  }
  
  // JPEG
  if (bytes[0] === 0xFF && bytes[1] === 0xD8) {
    return 'image/jpeg';
  }
  
  // GIF
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return 'image/gif';
  }
  
  // ZIP
  if (bytes[0] === 0x50 && bytes[1] === 0x4B && (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07)) {
    return 'application/zip';
  }

  if (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46    // F
  ) {
    return "image/webp";
  }
  
  return defaultMimeType;
};

