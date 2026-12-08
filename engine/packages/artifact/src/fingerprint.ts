import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";

export async function sha256File(path: string): Promise<string> {
  return await new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(path);

    stream.on("error", reject);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
  });
}

/** Normalize an independently supplied exact SHA-256, without changing stored identity. */
export function normalizeArtifactSha256(value: unknown): string {
  if (typeof value !== "string") throw new Error("Expected exact SHA-256.");
  const digest = value.replace(/^sha256:/i, "").toLowerCase();
  if (digest.length !== 64 || !/^[a-f0-9]{64}$/.test(digest)) {
    throw new Error("Expected exact SHA-256.");
  }
  return digest;
}

export function artifactIdFromFingerprint(fingerprint: string): string {
  if (!/^[a-f0-9]{64}$/i.test(fingerprint)) {
    throw new Error("Artifact fingerprint must be a SHA-256 hex digest.");
  }

  return `art_${fingerprint.slice(0, 16).toLowerCase()}`;
}
