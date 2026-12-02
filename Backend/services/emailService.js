import transporter from "../config/email.js";
import { createEmailTemplate } from "./emailTemplate.js";

export const sendNotificationEmail = async ({
  to,
  subject,
  title,
  customerName,
  message,
  highlight,
  buttonText,
  buttonLink,
}) => {

  const websiteUrl = "https://www.sabkoo.com";

  const result = await transporter.sendMail({

    from: `"Sabkoo" <${process.env.EMAIL_USER}>`,

    to,

    subject,

    // Plain text fallback
    text: `Hi ${customerName || "there"},

${message}

${highlight || ""}

${buttonText || "Shop Now"}:
${buttonLink || websiteUrl}

Happy Shopping!
Team Sabkoo

${websiteUrl}`,

    // HTML email design
    html: createEmailTemplate({
      title: title || subject,
      customerName,
      message,
      highlight,
      buttonText,
      buttonLink,
    }),

  });

  return result;
};
// Send signup and resend verification email
export const sendVerificationEmail = async ({
  email,
  verificationToken
}) => {

  const verificationLink =
    `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}&email=${encodeURIComponent(email)}`;

  return await transporter.sendMail({
    from: `"Sabkoo" <${process.env.EMAIL_USER}>`,

    to: email,

    subject: "Verify Your Sabkoo Account",

    text: `Welcome to Sabkoo!

Please verify your email address using the following link:

${verificationLink}

This link expires in 1 hour.

If you did not create this account, please ignore this email.

Team Sabkoo`,

    html: `
      <div style="
        background-color: #f4f7f7;
        padding: 24px 10px;
        font-family: Arial, sans-serif;
      ">

        <div style="
          max-width: 550px;
          margin: 0 auto;
          background-color: #ffffff;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #e5e7eb;
        ">

          <!-- LOGO SECTION -->
          <div style="
            text-align: center;
            background-color: #ffffff;
            padding: 25px 15px;
            border-bottom: 3px solid #10b8bd;
          ">

            <img
              src="${process.env.BRAND_LOGO_URL}"
              alt="Sabkoo"
              width="180"
              style="
                display: block;
                margin: 0 auto;
                max-width: 100%;
                height: auto;
              "
            />

            <p style="
              color: #767676;
              font-family: Arial, sans-serif;
              font-size: 8px;
              font-weight: 600;
              letter-spacing: 1px;
              margin: 0;
              line-height: 1.2;
              text-align: center;
            ">
              MARKETPLACE FOR COMMUNITY
            </p>

          </div>

          <!-- EMAIL CONTENT -->
          <div style="
            padding: 30px 24px;
            color: #172b3a;
            font-size: 15px;
            line-height: 1.7;
          ">

            <h2 style="
              text-align: center;
              color: #087f85;
              margin: 0 0 8px;
              font-size: 26px;
            ">
              Welcome to Sabkoo!
            </h2>

            <p style="
              text-align: center;
              color: #64748b;
              margin-bottom: 25px;
            ">
              Verify your email address
            </p>

            <p>Hi there,</p>

            <p>
              Thank you for joining Sabkoo, your
              destination for fashion and more.
            </p>

            <p>
              Please verify your email address to
              activate your account and start exploring.
            </p>

            <!-- VERIFY BUTTON -->
            <div style="
              text-align: center;
              margin: 30px 0;
            ">

              <a
                href="${verificationLink}"
                style="
                  background-color: #087f85;
                  color: #ffffff;
                  padding: 14px 32px;
                  text-decoration: none;
                  border-radius: 8px;
                  display: inline-block;
                  font-size: 16px;
                  font-weight: bold;
                "
              >
                Verify My Email
              </a>

            </div>

            <!-- EXPIRY MESSAGE -->
            <div style="
              background-color: #e8f7f7;
              border-left: 4px solid #10b8bd;
              padding: 12px 15px;
              border-radius: 5px;
              font-size: 14px;
            ">
              This verification link expires in
              <strong>1 hour.</strong>
            </div>

            <p style="
              color: #64748b;
              font-size: 13px;
              margin-top: 25px;
            ">
              If you did not create this account,
              please ignore this email.
            </p>

            <p>
              Best regards,<br />
              <strong>Team Sabkoo</strong>
            </p>

          </div>

          <!-- EMAIL FOOTER -->
          <div style="
            background-color: #f4f7f7;
            border-top: 2px solid #10b8bd;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #64748b;
          ">

            <p style="margin: 0 0 5px;">
              <a
                href="https://www.sabkoo.com"
                style="
                  color: #087f85;
                  text-decoration: none;
                  font-weight: bold;
                "
              >
                www.sabkoo.com
              </a>
            </p>

            <p style="margin: 0 0 5px;">
              &copy; ${new Date().getFullYear()}
              Sabkoo. All rights reserved.
            </p>

            <p style="margin: 0;">
              Fashion for Everyone.
            </p>

          </div>

        </div>

      </div>
    `
  });
};
