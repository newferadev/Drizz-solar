import { env } from "../config/env.js";

const forest = "#0C3B2E";
const lime = "#C7F45B";
const paper = "#F7F5EE";
const charcoal = "#151A16";
const muted = "#5E665F";

const money = (value: number | string) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(value));

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const layout = (options: {
  preview: string;
  eyebrow?: string;
  title: string;
  body: string;
  cta?: { label: string; url: string };
  footer?: string;
}) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>${options.title}</title>
</head>
<body style="margin:0;padding:0;background:${paper};font-family:'Helvetica Neue',Arial,sans-serif;color:${charcoal};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${options.preview}</div>
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${paper};padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;background:#ffffff;border:1px solid #E3E1D8;border-radius:20px;overflow:hidden;">
        <tr>
          <td style="background:${forest};padding:24px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
              <td style="color:#ffffff;font-size:19px;font-weight:700;letter-spacing:-0.3px;">${env.BUSINESS_NAME}</td>
              <td align="right"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${lime};"></span></td>
            </tr></table>
          </td>
        </tr>
        <tr><td style="padding:36px 32px 8px;">
          ${options.eyebrow ? `<div style="font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:${forest};margin-bottom:12px;">${options.eyebrow}</div>` : ""}
          <h1 style="margin:0 0 18px;font-size:28px;line-height:1.18;letter-spacing:-0.8px;color:${charcoal};">${options.title}</h1>
          <div style="font-size:15px;line-height:1.7;color:${muted};">${options.body}</div>
        </td></tr>
        ${
          options.cta
            ? `<tr><td style="padding:20px 32px 36px;">
          <a href="${options.cta.url}" style="display:inline-block;background:${forest};color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 22px;border-radius:999px;">${options.cta.label}</a>
        </td></tr>`
            : `<tr><td style="height:28px;"></td></tr>`
        }
        <tr><td style="border-top:1px solid #E3E1D8;padding:20px 32px;background:#FBFAF6;font-size:12px;line-height:1.6;color:#7A817B;">
          ${options.footer ?? `Questions? Reply to this email or call ${env.BUSINESS_PHONE}.`}<br/>
          ${env.BUSINESS_NAME} · Lagos, Nigeria
        </td></tr>
      </table>
      <div style="font-size:11px;color:#8A908A;margin-top:16px;">You received this email because you contacted ${env.BUSINESS_NAME}.</div>
    </td></tr>
  </table>
</body>
</html>`;

const panel = (rows: Array<[string, string]>) => `
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#F7F5EE;border:1px solid #E3E1D8;border-radius:14px;margin:22px 0;">
    ${rows
      .map(
        ([label, value], index) => `<tr>
      <td style="padding:${index === 0 ? "16px" : "8px"} 16px 8px;font-size:12px;color:#7A817B;">${label}</td>
      <td align="right" style="padding:${index === 0 ? "16px" : "8px"} 16px 8px;font-size:13px;color:${charcoal};font-weight:600;">${value}</td>
    </tr>`,
      )
      .join("")}
    <tr><td style="height:8px;"></td></tr>
  </table>`;

export const welcomeEmail = (name: string): EmailContent => ({
  subject: `Welcome to ${env.BUSINESS_NAME}`,
  html: layout({
    preview: "Your customer account is ready.",
    eyebrow: "Welcome",
    title: `Hello ${name}, your energy journey starts here.`,
    body: `<p style="margin:0 0 14px;">Your ${env.BUSINESS_NAME} account is ready. You can track enquiries, review quotations, follow your installation, and reach our support team from one place.</p>
    <p style="margin:0;">We will also ask you to verify your email address so we can keep your account secure.</p>`,
    cta: { label: "Open your portal", url: `${env.WEB_URL}/portal` },
  }),
  text: `Welcome to ${env.BUSINESS_NAME}, ${name}. Open your portal: ${env.WEB_URL}/portal`,
});

export const verificationEmail = (name: string, token: string): EmailContent => ({
  subject: "Verify your email address",
  html: layout({
    preview: "Confirm your email to secure your account.",
    eyebrow: "One quick step",
    title: `Confirm your email, ${name}.`,
    body: `<p style="margin:0 0 14px;">Click the button below to verify your email address. The link expires in 24 hours.</p>
    <p style="margin:0;">If you did not create this account, you can ignore this email.</p>`,
    cta: { label: "Verify email", url: `${env.WEB_URL}/verify-email?token=${token}` },
  }),
  text: `Verify your email: ${env.WEB_URL}/verify-email?token=${token}`,
});

export const resetPasswordEmail = (name: string, token: string): EmailContent => ({
  subject: "Reset your password",
  html: layout({
    preview: "Use this secure link to reset your password.",
    eyebrow: "Account security",
    title: `Reset your password, ${name}.`,
    body: `<p style="margin:0 0 14px;">We received a request to reset your password. This link expires in 30 minutes and can be used once.</p>
    <p style="margin:0;">If you did not ask for this, no action is needed. Your password stays the same.</p>`,
    cta: { label: "Choose a new password", url: `${env.WEB_URL}/reset-password?token=${token}` },
  }),
  text: `Reset your password: ${env.WEB_URL}/reset-password?token=${token}`,
});

export const enquiryCustomerEmail = (name: string, reference: string, needs: string): EmailContent => ({
  subject: `We received your request — ${reference}`,
  html: layout({
    preview: "Your request is with our team.",
    eyebrow: "Request received",
    title: `Thank you, ${name}.`,
    body: `<p style="margin:0 0 14px;">Your request is with our team. We will review it and contact you to confirm the next step. A site assessment may be needed before we finalize a design.</p>
    ${panel([
      ["Reference", reference],
      ["Property", needs],
      ["Next step", "A member of our team will contact you"],
    ])}
    <p style="margin:0;">Keep this reference for any conversation with us.</p>`,
    cta: { label: "View the calculator again", url: `${env.WEB_URL}/calculator` },
  }),
  text: `Thank you ${name}. Your request ${reference} is with our team.`,
});

export const enquiryAdminEmail = (input: {
  name: string;
  reference: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  propertyType: string;
  budget?: string | null;
}): EmailContent => ({
  subject: `New enquiry — ${input.reference}`,
  html: layout({
    preview: "A new enquiry needs a first response.",
    eyebrow: "New enquiry",
    title: "A new enquiry needs attention.",
    body: `<p style="margin:0 0 14px;">A customer submitted a request from the website.</p>
    ${panel([
      ["Reference", input.reference],
      ["Customer", input.name],
      ["Phone", input.phone],
      ["Email", input.email],
      ["Location", `${input.city}, ${input.state}`],
      ["Property", input.propertyType],
      ["Budget", input.budget ?? "Not stated"],
    ])}`,
    cta: { label: "Open the admin console", url: `${env.WEB_URL}/admin/enquiries` },
  }),
  text: `New enquiry ${input.reference} from ${input.name} (${input.phone}).`,
});

export const quotationEmail = (name: string, reference: string, total: number, url: string): EmailContent => ({
  subject: `Your quotation is ready — ${reference}`,
  html: layout({
    preview: "Review your solar proposal.",
    eyebrow: "Quotation ready",
    title: `Your proposal is ready, ${name}.`,
    body: `<p style="margin:0 0 14px;">We prepared a quotation for your solar system. Review the equipment, payment terms and validity date in your secure proposal page.</p>
    ${panel([
      ["Quotation", reference],
      ["Estimated total", money(total)],
      ["Action", "Review and respond"],
    ])}
    <p style="margin:0;">We confirm the final design after we check your site.</p>`,
    cta: { label: "Review quotation", url },
  }),
  text: `Your quotation ${reference} is ready. Total ${money(total)}. Review: ${url}`,
});

export const inspectionEmail = (input: {
  name: string;
  reference: string;
  date: string;
  time: string;
  address: string;
  approved: boolean;
}): EmailContent => ({
  subject: input.approved ? `Site inspection confirmed — ${input.reference}` : `Inspection request received — ${input.reference}`,
  html: layout({
    preview: input.approved ? "Your inspection is confirmed." : "We received your inspection request.",
    eyebrow: "Site inspection",
    title: input.approved ? "Your inspection is confirmed." : "Your inspection request is in.",
    body: `<p style="margin:0 0 14px;">Hello ${input.name}, ${
      input.approved
        ? "our team will visit at the time below. Please make the site and main power point accessible."
        : "our team will review the date and confirm it with you."
    }</p>
    ${panel([
      ["Reference", input.reference],
      ["Date", input.date],
      ["Time", input.time],
      ["Address", input.address],
    ])}`,
    cta: { label: "Open your portal", url: `${env.WEB_URL}/login` },
  }),
  text: `Inspection ${input.reference}: ${input.date}, ${input.time}.`,
});

export const paymentEmail = (input: {
  name: string;
  reference: string;
  amount: number;
  purpose: string;
  invoiceNumber?: string | null;
}): EmailContent => ({
  subject: `Payment received — ${money(input.amount)}`,
  html: layout({
    preview: "Your payment is confirmed.",
    eyebrow: "Payment confirmed",
    title: "We received your payment.",
    body: `<p style="margin:0 0 14px;">Thank you, ${input.name}. We have confirmed your payment and added it to your account.</p>
    ${panel([
      ["Reference", input.reference],
      ["Amount", money(input.amount)],
      ["Purpose", input.purpose],
      ...(input.invoiceNumber ? ([["Invoice", input.invoiceNumber]] as Array<[string, string]>) : []),
    ])}`,
    cta: { label: "View payment history", url: `${env.WEB_URL}/portal/payments` },
  }),
  text: `Payment of ${money(input.amount)} received. Reference ${input.reference}.`,
});

export const projectUpdateEmail = (input: {
  name: string;
  project: string;
  status: string;
  progress: number;
  url: string;
}): EmailContent => ({
  subject: `Project update — ${input.project}`,
  html: layout({
    preview: `Your installation is now ${input.progress}% complete.`,
    eyebrow: "Project update",
    title: `${input.project} has moved forward.`,
    body: `<p style="margin:0 0 14px;">Hello ${input.name}, your installation is now at <strong>${input.progress}%</strong>. The current stage is <strong>${input.status.replaceAll("_", " ")}</strong>.</p>
    <p style="margin:0;">Open your portal to see the latest milestone and site notes.</p>`,
    cta: { label: "Track your project", url: input.url },
  }),
  text: `${input.project}: ${input.status} (${input.progress}%). ${input.url}`,
});

export const supportUpdateEmail = (input: { name: string; reference: string; status: string; subject: string }): EmailContent => ({
  subject: `Support ticket updated — ${input.reference}`,
  html: layout({
    preview: "Your support ticket has an update.",
    eyebrow: "Support update",
    title: "Your ticket has an update.",
    body: `<p style="margin:0 0 14px;">Hello ${input.name}, the status of <strong>${input.subject}</strong> is now <strong>${input.status.replaceAll("_", " ")}</strong>.</p>
    <p style="margin:0;">You can read the full conversation in your portal.</p>`,
    cta: { label: "View ticket", url: `${env.WEB_URL}/portal/support` },
  }),
  text: `Ticket ${input.reference} is ${input.status}.`,
});

const itemRows = (items: Array<{ name: string; quantity: number; total: number }>) => `
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#F7F5EE;border:1px solid #E3E1D8;border-radius:14px;margin:22px 0;">
    ${items
      .map(
        (item) => `<tr>
      <td style="padding:10px 16px;font-size:13px;color:${charcoal};">${item.quantity} × ${item.name}</td>
      <td align="right" style="padding:10px 16px;font-size:13px;color:${charcoal};font-weight:600;">${money(item.total)}</td>
    </tr>`,
      )
      .join("")}
    <tr><td style="height:8px;"></td></tr>
  </table>`;

export const marketplaceInvoiceEmail = (input: {
  name: string;
  orderReference: string;
  invoiceNumber: string;
  amount: number;
  paidAt: string;
  items: Array<{ name: string; quantity: number; total: number }>;
}): EmailContent => ({
  subject: `Your invoice and payment confirmation — ${input.orderReference}`,
  html: layout({
    preview: "Your marketplace order is paid. Your invoice is ready.",
    eyebrow: "Payment confirmed",
    title: `Thank you, ${input.name}. Your order is paid.`,
    body: `<p style="margin:0 0 14px;">We received your payment for order <strong>${input.orderReference}</strong>. Your invoice is below. You can also download it from your portal.</p>
    ${panel([
      ["Invoice number", input.invoiceNumber],
      ["Order", input.orderReference],
      ["Amount paid", money(input.amount)],
      ["Paid on", input.paidAt],
      ["Status", "Paid"],
    ])}
    ${itemRows(input.items)}
    <p style="margin:0;">Our team will contact you to confirm delivery.</p>`,
    cta: { label: "View your invoice", url: `${env.WEB_URL}/portal/invoices` },
  }),
  text: `Payment confirmed for ${input.orderReference}. Invoice ${input.invoiceNumber}. Amount ${money(input.amount)}. View: ${env.WEB_URL}/portal/invoices`,
});

export const marketplacePaidAdminEmail = (input: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderReference: string;
  invoiceNumber: string;
  amount: number;
  items: Array<{ name: string; quantity: number; total: number }>;
}): EmailContent => ({
  subject: `Marketplace order paid — ${input.orderReference}`,
  html: layout({
    preview: "A customer paid for a marketplace order.",
    eyebrow: "Payment confirmed",
    title: "A marketplace order is paid.",
    body: `<p style="margin:0 0 14px;">Paystack confirmed the payment. Please prepare the order for delivery.</p>
    ${panel([
      ["Order", input.orderReference],
      ["Invoice", input.invoiceNumber],
      ["Customer", input.customerName],
      ["Phone", input.customerPhone],
      ["Email", input.customerEmail],
      ["Amount paid", money(input.amount)],
    ])}
    ${itemRows(input.items)}`,
    cta: { label: "Open orders", url: `${env.WEB_URL}/admin/orders` },
  }),
  text: `Order ${input.orderReference} is paid. Invoice ${input.invoiceNumber}. Amount ${money(input.amount)}. ${env.WEB_URL}/admin/orders`,
});

export const warrantyEmail = (input: { name: string; equipment: string; expires: string }): EmailContent => ({
  subject: `Warranty registered — ${input.equipment}`,
  html: layout({
    preview: "Your equipment warranty is on file.",
    eyebrow: "Warranty",
    title: "Your warranty is registered.",
    body: `<p style="margin:0 0 14px;">Hello ${input.name}, we added the manufacturer warranty for <strong>${input.equipment}</strong> to your account.</p>
    ${panel([
      ["Equipment", input.equipment],
      ["Expires", input.expires],
      ["Cover", "Manufacturer terms apply"],
    ])}
    <p style="margin:0;">Warranty claims are checked against the manufacturer's terms and the serial number on the equipment.</p>`,
    cta: { label: "View warranties", url: `${env.WEB_URL}/portal/warranties` },
  }),
  text: `${input.equipment} warranty registered. Expires ${input.expires}.`,
});
