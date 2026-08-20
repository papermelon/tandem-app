import { strict as assert } from "node:assert";
import { test } from "node:test";

import { buildHandoverQR, parseHandoverQR, type HandoverPlaintext } from "./qr-handover.ts";

const plaintext: HandoverPlaintext = {
  recipient: {
    id: "recipient-mum",
    name: "Mum",
    age: 78,
    relationship: "Mother",
    country: "SG",
    avatar: "M",
    phone: "+65 9000 0000",
    context: "Recovering after a hip fracture",
    address: "Blk 123",
    careCircleId: "circle-mum",
    careProfile: {
      summary: "Needs help with medication",
      sections: [{ label: "Medication", value: "Twice daily" }]
    }
  },
  fromCircleLabel: "Rachel's circle",
  issuedAt: 1_760_000_000_000
};

test("a handover QR round-trips back to the original payload", async () => {
  const raw = await buildHandoverQR(plaintext);
  assert.ok(raw.startsWith("tandem://handover/v1?d="));
  assert.deepEqual(await parseHandoverQR(raw), plaintext);
});

test("each QR uses a fresh IV so ciphertexts differ", async () => {
  const [first, second] = await Promise.all([buildHandoverQR(plaintext), buildHandoverQR(plaintext)]);
  assert.notEqual(first, second);
  assert.deepEqual(await parseHandoverQR(second), plaintext);
});

test("non-Tandem codes are rejected", async () => {
  await assert.rejects(() => parseHandoverQR("https://example.com/scan?d=abc"), {
    message: "This QR code isn't a Tandem handover code."
  });
  await assert.rejects(() => parseHandoverQR("tandem://handover/v1"), {
    message: "This QR code isn't a Tandem handover code."
  });
});

function encodeEnvelope(envelope: Record<string, unknown>) {
  const json = Buffer.from(JSON.stringify(envelope)).toString("base64url");
  return `tandem://handover/v1?d=${json}`;
}

test("unsupported or incomplete envelopes are rejected", async () => {
  await assert.rejects(() => parseHandoverQR(encodeEnvelope({ v: 2, ciphertext: "a", iv: "b" })), {
    message: "Unsupported handover code version."
  });
  await assert.rejects(() => parseHandoverQR(encodeEnvelope({ v: 1, iv: "b" })), {
    message: "Unsupported handover code version."
  });
  await assert.rejects(() => parseHandoverQR(encodeEnvelope({ v: 1, ciphertext: "a" })), {
    message: "Unsupported handover code version."
  });
});

test("tampered ciphertext fails to decrypt", async () => {
  const raw = await buildHandoverQR(plaintext);
  const envelope = JSON.parse(
    Buffer.from(raw.slice(raw.indexOf("d=") + 2), "base64url").toString("utf8")
  ) as { ciphertext: string };

  const tampered = encodeEnvelope({
    ...envelope,
    ciphertext: `${envelope.ciphertext.slice(0, -4)}AAAA`
  });

  await assert.rejects(() => parseHandoverQR(tampered), {
    message: "Could not decrypt this handover code. It may be corrupt or from a different app."
  });
});
