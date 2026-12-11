import nodemailer from "nodemailer";
import type { Mailbox } from "./types";

export interface SendResult {
  ok: boolean;
  error?: string;
  messageId?: string;
}

/** Sends one real email through the mailbox's SMTP credentials. */
export async function sendViaSMTP(
  mailbox: Mailbox,
  to: string,
  subject: string,
  body: string
): Promise<SendResult> {
  if (!mailbox.smtp?.host || !mailbox.smtp?.user || !mailbox.smtp?.pass) {
    return { ok: false, error: `No SMTP credentials stored for ${mailbox.email}` };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: mailbox.smtp.host,
      port: mailbox.smtp.port || 587,
      secure: mailbox.smtp.port === 465,
      auth: { user: mailbox.smtp.user, pass: mailbox.smtp.pass },
    });
    const info = await transporter.sendMail({
      from: `"${mailbox.email.split("@")[0]}" <${mailbox.smtp.user}>`,
      to,
      subject,
      text: body,
    });
    return { ok: true, messageId: info.messageId };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.slice(0, 300) : "SMTP send failed" };
  }
}

/** Real SMTP credential check used when connecting a mailbox. */
export async function verifySMTP(mailbox: Mailbox): Promise<SendResult> {
  if (!mailbox.smtp?.host || !mailbox.smtp?.user || !mailbox.smtp?.pass) {
    return { ok: false, error: "Missing host, user or password" };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: mailbox.smtp.host,
      port: mailbox.smtp.port || 587,
      secure: mailbox.smtp.port === 465,
      auth: { user: mailbox.smtp.user, pass: mailbox.smtp.pass },
    });
    await transporter.verify();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.slice(0, 300) : "SMTP verify failed" };
  }
}
