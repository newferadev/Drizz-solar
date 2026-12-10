import { Resend } from "resend";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import type { EmailContent } from "./templates.js";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export async function sendEmail(to: string | string[], template: string, content: EmailContent) {
  const recipients = Array.isArray(to) ? to : [to];
  const primary = recipients[0];
  if (!primary) return;

  if (!resend) {
    if (env.NODE_ENV !== "production") {
      console.info(`[email:dev] ${template} → ${recipients.join(", ")} · ${content.subject}`);
    }
    await prisma.emailLog
      .create({ data: { to: recipients.join(","), template, subject: content.subject, status: "SKIPPED" } })
      .catch(() => undefined);
    return;
  }

  try {
    const result = await resend.emails.send({
      from: env.EMAIL_FROM,
      to: recipients,
      subject: content.subject,
      html: content.html,
      text: content.text,
    });
    await prisma.emailLog.create({
      data: {
        to: recipients.join(","),
        template,
        subject: content.subject,
        status: result.error ? "FAILED" : "SENT",
        providerId: result.data?.id,
        error: result.error?.message,
      },
    });
  } catch (error) {
    console.error("Email delivery failed", error);
    await prisma.emailLog
      .create({
        data: {
          to: recipients.join(","),
          template,
          subject: content.subject,
          status: "FAILED",
          error: error instanceof Error ? error.message : "Unknown error",
        },
      })
      .catch(() => undefined);
  }
}

export const notifyAdmin = async (template: string, content: EmailContent) => {
  const to = env.ADMIN_NOTIFICATION_EMAIL || env.BUSINESS_EMAIL;
  if (to) await sendEmail(to, template, content);
};

export const sendToCustomer = sendEmail;
