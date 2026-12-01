const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));

export const createEmailTemplate = ({
  title,
  customerName,
  message,
  highlight,
  buttonText,
  buttonLink,
}) => {
  const websiteUrl = "https://www.sabkoo.com";

  return `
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

          <a href="${websiteUrl}"
             style="text-decoration: none;">

            <img
              src="${escapeHtml(process.env.BRAND_LOGO_URL)}"
              alt="Sabkoo"
              width="180"
              style="
                display: block;
                margin: 0 auto;
                max-width: 100%;
                height: auto;
                border: 0;
              "
            />

          </a>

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
            margin: 0 0 25px;
            font-size: 24px;
          ">
            ${escapeHtml(title)}
          </h2>

          <p>
            Hi ${escapeHtml(customerName || "there")},
          </p>

          <p>
            ${escapeHtml(message).replace(/\n/g, "<br />")}
          </p>

          <!-- HIGHLIGHT SECTION -->
          ${highlight ? `
            <div style="
              background-color: #e8f7f7;
              border-left: 4px solid #10b8bd;
              padding: 14px 15px;
              border-radius: 5px;
              margin: 20px 0;
              font-size: 14px;
            ">
              ${escapeHtml(highlight)}
            </div>
          ` : ""}

          <!-- ACTION BUTTON -->
          <div style="
            text-align: center;
            margin: 30px 0;
          ">

            <a
              href="${escapeHtml(buttonLink || websiteUrl)}"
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
              ${escapeHtml(buttonText || "Shop Now")}
            </a>

          </div>

          <p>
            Happy Shopping!<br />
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

          <p style="margin: 0 0 8px;">
            <a
              href="${websiteUrl}"
              style="
                color: #087f85;
                font-size: 14px;
                font-weight: bold;
                text-decoration: none;
              "
            >
              www.sabkoo.com
            </a>
          </p>

          <p style="margin: 0 0 5px;">
            Fashion for Everyone.
          </p>

          <p style="margin: 0;">
            &copy; ${new Date().getFullYear()}
            Sabkoo. All rights reserved.
          </p>

        </div>

      </div>

    </div>
  `;
};