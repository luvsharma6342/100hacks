import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
console.log("This is Resend API key", process.env.RESEND_API_KEY);

export async function sendVerificationEmail(
  email: string,
  token: string
) {
  const verifyUrl =
    `${process.env.NEXT_PUBLIC_APP_URL}/api/verify-email?token=${token}`;
  console.log("This is verify URL", verifyUrl);

  const response = await resend.emails.send({
    from: "100hacks <onboarding@resend.dev>",
    to: email,
    subject: "Verify your email",
    html: `
      <h2>Welcome to 100hacks 🚀</h2>

      <p>Click below to verify your email.</p>

      <a href="${verifyUrl}">
        Verify Email
      </a>

      <p>This link expires in 24 hours.</p>
    `,
  });

  console.log(response);
}