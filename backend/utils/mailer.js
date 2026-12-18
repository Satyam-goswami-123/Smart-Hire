const nodemailer = require("nodemailer");

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendOtpEmail(toEmail, otpCode) {
  if (!isSmtpConfigured()) {
    const err = new Error(
      "SMTP is not configured. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in backend/.env."
    );
    err.code = "SMTP_NOT_CONFIGURED";
    throw err;
  }

  const transporter = createTransporter();
  const fromAddress = process.env.SMTP_FROM || `SmartHire AI <${process.env.SMTP_USER}>`;

  await transporter.sendMail({
    from: fromAddress,
    to: toEmail,
    subject: `${otpCode} is your SmartHire AI verification code`,
    text: `Your SmartHire AI verification code is: ${otpCode}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 12px; background: #FFFFFF;">
        <h2 style="margin: 0 0 12px; color: #111827; font-size: 20px;">Verify your SmartHire AI email</h2>
        <p style="margin: 0 0 20px; color: #4B5563; font-size: 14px; line-height: 1.5;">
          Enter the 6-digit verification code below to complete your sign-in:
        </p>
        <div style="background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 10px; padding: 16px; text-align: center; margin-bottom: 20px;">
          <span style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #1D4ED8;">${otpCode}</span>
        </div>
        <p style="margin: 0; color: #6B7280; font-size: 12.5px;">
          This code expires in 10 minutes. Do not share it with anyone.
        </p>
      </div>
    `,
  });
}

module.exports = { sendOtpEmail, isSmtpConfigured };
