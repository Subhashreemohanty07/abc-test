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