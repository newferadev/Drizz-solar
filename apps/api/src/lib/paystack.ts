import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

const baseUrl = "https://api.paystack.co";

export interface PaystackTransaction {
  id: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  channel?: string;
  paid_at?: string;
  gateway_response?: string;
  customer?: { email?: string };
  metadata?: Record<string, unknown>;
}

const requireKey = () => {
  if (!env.PAYSTACK_SECRET_KEY) {
    throw new Error("PAYSTACK_NOT_CONFIGURED");
  }
  return env.PAYSTACK_SECRET_KEY;
};

export async function initializePaystack(input: {
  email: string;
  amountNaira: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}) {
  const response = await fetch(`${baseUrl}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: Math.round(input.amountNaira * 100),
      reference: input.reference,
      callback_url: input.callbackUrl,
      currency: env.PAYSTACK_CURRENCY,
      metadata: input.metadata,
    }),
  });
  const json = (await response.json()) as {
    status: boolean;
    message: string;
    data?: { authorization_url: string; access_code: string; reference: string };
  };
  if (!response.ok || !json.status || !json.data) {
    throw new Error(json.message || "Paystack could not start this payment.");
  }
  return json.data;
}

export async function verifyPaystack(reference: string): Promise<PaystackTransaction> {
  const response = await fetch(`${baseUrl}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${requireKey()}` },
  });
  const json = (await response.json()) as { status: boolean; message: string; data?: PaystackTransaction };
  if (!response.ok || !json.status || !json.data) {
    throw new Error(json.message || "Could not verify this payment.");
  }
  return json.data;
}

export function validPaystackSignature(rawBody: Buffer | undefined, signature: string | undefined) {
  if (!rawBody || !signature || !env.PAYSTACK_SECRET_KEY) return false;
  const expected = createHmac("sha512", env.PAYSTACK_SECRET_KEY).update(rawBody).digest("hex");
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(signature);
  return expectedBuffer.length === receivedBuffer.length && timingSafeEqual(expectedBuffer, receivedBuffer);
}
