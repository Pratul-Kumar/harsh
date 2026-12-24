import nodemailer from 'nodemailer';
import { formatINR } from '@/lib/utils/format';
import type { Order } from '@/types/ecommerce';

const RESEND_API_URL = 'https://api.resend.com/emails';

export function isGmailConfigured(): boolean {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function isEmailConfigured(): boolean {
  return isGmailConfigured() || isResendConfigured();
}

async function sendViaGmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    return { ok: false, error: 'Gmail SMTP not configured.' };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: `LUMISOLE <${user}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gmail SMTP error',
    };
  }
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return { ok: false, error: 'Resend not configured.' };
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: text || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error sending email',
    };
  }
}

async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (isGmailConfigured()) {
    return sendViaGmail(params);
  }
  return sendViaResend(params);
}

function buildOrderItemsHtml(order: Order): string {
  return order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #E6DED1;color:#44372D;font-size:14px;">
          <strong>${item.productName}</strong><br/>
          <span style="color:#8B8175;font-size:12px;">${item.color} · ${item.size} × ${item.quantity}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #E6DED1;color:#44372D;font-size:14px;text-align:right;white-space:nowrap;">
          ${formatINR(item.unitPrice * item.quantity)}
        </td>
      </tr>`
    )
    .join('');
}

function buildCustomerHtml(order: Order): string {
  const addr = order.shippingAddress;
  return `
  <div style="background:#F5F1E9;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#44372D;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E6DED1;border-radius:10px;padding:32px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#C3A36B;font-weight:600;">LUMISOLE · Order Confirmation</p>
      <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:28px;font-weight:500;color:#44372D;">Thank you, ${order.customerName}.</h1>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#8B8175;">
        We have received your order <strong style="color:#44372D;">${order.orderNumber}</strong> and our team will prepare it for dispatch shortly.
      </p>

      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
        ${buildOrderItemsHtml(order)}
        <tr>
          <td style="padding:10px 0;color:#8B8175;font-size:13px;">Subtotal</td>
          <td style="padding:10px 0;color:#44372D;font-size:13px;text-align:right;">${formatINR(order.subtotal)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#8B8175;font-size:13px;">Shipping</td>
          <td style="padding:6px 0;color:#44372D;font-size:13px;text-align:right;">${order.shippingFee === 0 ? 'Complimentary' : formatINR(order.shippingFee)}</td>
        </tr>
        ${
          order.discountAmount > 0
            ? `<tr>
                <td style="padding:6px 0;color:#8C6D3F;font-size:13px;">Discount</td>
                <td style="padding:6px 0;color:#8C6D3F;font-size:13px;text-align:right;">-${formatINR(order.discountAmount)}</td>
              </tr>`
            : ''
        }
        <tr>
          <td style="padding:12px 0 0;border-top:1px solid #E6DED1;font-weight:600;font-size:15px;color:#44372D;">Total Payable (${order.paymentMethod.toUpperCase()})</td>
          <td style="padding:12px 0 0;border-top:1px solid #E6DED1;font-weight:600;font-size:15px;color:#44372D;text-align:right;">${formatINR(order.totalAmount)}</td>
        </tr>
      </table>

      <div style="background:#F5F1E9;border:1px solid #E6DED1;border-radius:8px;padding:16px;font-size:13px;line-height:1.6;color:#44372D;">
        <strong style="display:block;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#8B8175;margin-bottom:4px;">Delivery Address</strong>
        ${addr.houseFlat}, ${addr.street}<br/>
        ${addr.city}, ${addr.state} – ${addr.pinCode}<br/>
        Mobile: ${addr.mobile}
      </div>

      <p style="margin:24px 0 0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C3A36B;text-align:center;">Elegance in Every Step.</p>
    </div>
  </div>`;
}

function buildOwnerHtml(order: Order): string {
  const addr = order.shippingAddress;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lumisole-footwear.vercel.app';
  return `
  <div style="background:#F5F1E9;padding:28px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#44372D;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E6DED1;border-radius:10px;padding:28px;">
      <p style="margin:0 0 4px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C3A36B;font-weight:600;">New Store Order</p>
      <h2 style="margin:0 0 14px;font-family:Georgia,serif;font-size:26px;color:#44372D;">${order.orderNumber} · ${formatINR(order.totalAmount)}</h2>

      <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#44372D;">
        <strong>Customer:</strong> ${order.customerName}<br/>
        <strong>Email:</strong> ${order.customerEmail}<br/>
        <strong>Mobile:</strong> ${order.customerMobile}<br/>
        <strong>Payment:</strong> ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})<br/>
        <strong>Address:</strong> ${addr.houseFlat}, ${addr.street}, ${addr.city}, ${addr.state} – ${addr.pinCode}
      </p>

      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
        ${buildOrderItemsHtml(order)}
      </table>

      <a href="${siteUrl}/admin" style="display:inline-block;padding:12px 22px;background:#44372D;color:#F5F1E9;text-decoration:none;border-radius:7px;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;">
        Open Admin Console
      </a>
    </div>
  </div>`;
}

/**
 * Sends order confirmation email to the customer and alert email to the owner.
 * Prefers Gmail SMTP (works for any recipient without a custom domain), falls back to Resend.
 */
export async function sendOrderNotificationEmails(order: Order): Promise<{
  customerSent: boolean;
  ownerSent: boolean;
  provider: 'gmail' | 'resend' | 'none';
}> {
  if (!isEmailConfigured()) {
    return { customerSent: false, ownerSent: false, provider: 'none' };
  }

  const provider = isGmailConfigured() ? 'gmail' : 'resend';
  const rawOwners = process.env.OWNER_ORDER_EMAIL || process.env.GMAIL_USER || '';
  const ownerEmails = rawOwners
    .split(',')
    .map((e) => e.trim())
    .filter((e) => e.includes('@'));

  const [customerRes, ...ownerResults] = await Promise.all([
    sendEmail({
      to: order.customerEmail,
      subject: `LUMISOLE Order Confirmed — ${order.orderNumber}`,
      html: buildCustomerHtml(order),
    }),
    ...ownerEmails.map((ownerAddr) =>
      sendEmail({
        to: ownerAddr,
        subject: `New Order ${order.orderNumber} — ${formatINR(order.totalAmount)} (${order.customerName})`,
        html: buildOwnerHtml(order),
      })
    ),
  ]);

  if (!customerRes.ok) {
    console.error(`Customer email failed (${provider}):`, customerRes.error);
  }
  ownerResults.forEach((res, idx) => {
    if (!res.ok) {
      console.error(`Owner email failed (${provider}) for ${ownerEmails[idx]}:`, res.error);
    }
  });

  return {
    customerSent: customerRes.ok,
    ownerSent: ownerResults.some((r) => r.ok),
    provider,
  };
}
