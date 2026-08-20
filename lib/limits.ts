export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 20_000;

export function assertUploadSize(file: File) {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`File is too large. Limit is ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))}MB.`);
  }
}

export function clampText(value: string, limit = MAX_TEXT_LENGTH) {
  return value.length > limit ? value.slice(0, limit) : value;
}
