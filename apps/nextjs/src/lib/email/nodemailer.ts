import { createTransport } from "nodemailer";

import { env } from "~/env";

export const transporter = createTransport({
  auth: {
    pass: env.EMAIL_PASS,
    user: env.EMAIL_USER,
  },
  connectionTimeout: 10_000,
  host: "smtp.gmail.com",
  // Not `service: "gmail"`, which means port 465: hosts such as Hetzner block
  // it on the way out, and every email times out. 587 upgrades to TLS.
  port: 587,
  requireTLS: true,
});
