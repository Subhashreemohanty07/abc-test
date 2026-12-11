
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";
import transporter from "../config/email.js";
import { sendVerificationEmail } from "../services/emailService.js";

const router = express.Router();

// Verification configuration
const VERIFICATION_EXPIRY = 60 * 60 * 1000;
const ACCOUNT_EXPIRY = 7 * 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN = 60 * 1000;


// ==================================================
// SIGNUP API
// ==================================================

router.post("/signup", async (req, res) => {
  try {
    const {
      name,
      email,
      mobile,
      password,
      role,
      storeName,
      businessAddress,
      city,
      state,
      postalCode
    } = req.body;

    // 1. Validate common required fields
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Please fill in all required fields"
      });
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    // 2. Validate role
    const allowedRoles = ["customer", "vendor"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Please select a valid account type"
      });
    }

    // 3. Validate mobile number
    if (
      typeof mobile !== "string" ||
      !mobile.trim()
    ) {
      return res.status(400).json({
        message: "Mobile number is required"
      });
    }

    if (!/^[0-9]{10}$/.test(mobile.trim())) {
      return res.status(400).json({
        message: "Please enter a valid 10-digit mobile number"
      });
    }

    // 4. Validate password
    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters"
      });
    }

    // 5. Validate vendor details
    if (role === "vendor") {
      const businessFields = [
        storeName,
        businessAddress,
        city,
        state,
        postalCode
      ];

      if (
        businessFields.some(
          field =>
            typeof field !== "string" ||
            !field.trim()
        )
      ) {
        return res.status(400).json({
          message: "Please fill in all required business details"
        });
      }
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 6. Check whether email already exists
    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        code: "EMAIL_ALREADY_REGISTERED",
        message:
          "Email already registered. Please sign in or request a new verification link if your account is not verified."
      });
    }

    // 7. Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 8. Generate verification token
    const verificationToken = crypto
      .randomBytes(32)
      .toString("hex");

    // 9. Hash verification token
    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    // 10. Set expiry dates
    const now = new Date();

    // Verification link expires after 1 hour
    const verificationExpires = new Date(
      now.getTime() + VERIFICATION_EXPIRY
    );

    // Unverified account expires after 7 days
    const accountExpiresAt = new Date(
      now.getTime() + ACCOUNT_EXPIRY
    );

    // 11. Save user in MongoDB
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      mobile: mobile.trim(),
      password: hashedPassword,
      role: role,

      isVerified: false,

      emailVerificationToken: hashedVerificationToken,
      emailVerificationExpires: verificationExpires,

      accountExpiresAt: accountExpiresAt,
      lastVerificationEmailSentAt: now,

      // Save vendor details only for vendors
      ...(role === "vendor" && {
        vendorDetails: {
          storeName: storeName.trim(),
          businessAddress: businessAddress.trim(),
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          status: "pending"
        }
      })
    });

    // 12. Send verification email
    try {
      await sendVerificationEmail({
        email: normalizedEmail,
        verificationToken
      });

    } catch (emailError) {

      // Delete only the newly created unverified account
      await User.deleteOne({
        _id: user._id,
        isVerified: false,
        emailVerificationToken: hashedVerificationToken
      });

      console.error(
        "Email sending failed:",
        emailError
      );

      return res.status(500).json({
        message:
          "Unable to send verification email. Please try again."
      });
    }

    // 13. Send success response
    return res.status(201).json({
      code: "VERIFICATION_REQUIRED",
      message:
        "Registration successful! Please check your inbox and spam folder to verify your email. The verification link is valid for 1 hour."
    });

  } catch (error) {

    if (error.code === 11000) {
      return res.status(409).json({
        code: "EMAIL_ALREADY_REGISTERED",
        message:
          "Email already registered. Please sign in or request a new verification link if your account is not verified."
      });
    }

    console.error("Signup error:", error);

    return res.status(500).json({
      message: "Server error during signup"
    });
  }
});


// ==================================================
// VERIFY EMAIL API
// ==================================================

router.post("/verify-email", async (req, res) => {
  try {
    const { email, token } = req.body;

    // 1. Validate required fields
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof token !== "string" ||
      !token.trim()
    ) {
      return res.status(400).json({
        message: "Email and verification token are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Hash received verification token
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const now = new Date();

    // 3. Verify account atomically
    const user = await User.findOneAndUpdate(
      {
        email: normalizedEmail,
        isVerified: false,

        role: {
          $in: ["customer", "vendor"]
        },

        emailVerificationToken: hashedToken,

        emailVerificationExpires: {
          $gt: now
        },

        $or: [
          {
            accountExpiresAt: null
          },
          {
            accountExpiresAt: {
              $gt: now
            }
          }
        ]
      },
      {
        $set: {
          isVerified: true,
          emailVerificationToken: null,
          emailVerificationExpires: null,
          accountExpiresAt: null,
          lastVerificationEmailSentAt: null
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    // 4. Invalid or expired verification link
    if (!user) {
      return res.status(400).json({
        code: "INVALID_OR_EXPIRED_VERIFICATION",
        message:
          "This verification link is invalid or has expired. Please request a new verification link or sign in if already verified."
      });
    }

    // 5. Success response
    return res.status(200).json({
      message:
        "Email verified successfully! You can now sign in."
    });

  } catch (error) {

    console.error(
      "Email verification error:",
      error
    );

    return res.status(500).json({
      message:
        "Server error during email verification"
    });
  }
});


// ==================================================
// RESEND VERIFICATION EMAIL API
// ==================================================

router.post("/resend-verification", async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Validate email
    if (
      typeof email !== "string" ||
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Generic response to protect account privacy
    const successMessage =
      "If an eligible unverified account exists, a verification email will be sent. Please check your inbox and spam folder. Please wait at least 60 seconds before requesting another link.";

    const now = new Date();

    // 2. Calculate cooldown time
    const cooldownTime = new Date(
      now.getTime() - RESEND_COOLDOWN
    );

    // 3. Generate new verification token
    const verificationToken = crypto
      .randomBytes(32)
      .toString("hex");

    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    // 4. Set new link expiry to 1 hour
    const verificationExpires = new Date(
      now.getTime() + VERIFICATION_EXPIRY
    );

    // 5. Atomically update verification token
    // Return previous document for recovery if email fails
    const user = await User.findOneAndUpdate(
      {
        email: normalizedEmail,
        isVerified: false,

        role: {
          $in: ["customer", "vendor"]
        },

        $and: [
          {
            $or: [
              {
                accountExpiresAt: null
              },
              {
                accountExpiresAt: {
                  $gt: now
                }
              }
            ]
          },
          {
            $or: [
              {
                lastVerificationEmailSentAt: null
              },
              {
                lastVerificationEmailSentAt: {
                  $lte: cooldownTime
                }
              }
            ]
          }
        ]
      },
      {
        $set: {
          emailVerificationToken: hashedVerificationToken,
          emailVerificationExpires: verificationExpires,
          lastVerificationEmailSentAt: now
        }
      },
      {
        returnDocument: "before",
        runValidators: true
      }
    );

    // Account does not exist, is verified,
    // has expired, or is in cooldown
    if (!user) {
      return res.status(200).json({
        message: successMessage
      });
    }

    // 6. Send new verification email
    try {

      await sendVerificationEmail({
        email: user.email,
        verificationToken
      });

    } catch (emailError) {

      console.error(
        "Resend verification email failed:",
        emailError
      );

      // Restore previous verification token if
      // this request's token is still current
      await User.updateOne(
        {
          _id: user._id,
          isVerified: false,
          emailVerificationToken: hashedVerificationToken
        },
        {
          $set: {
            emailVerificationToken:
              user.emailVerificationToken ?? null,

            emailVerificationExpires:
              user.emailVerificationExpires ?? null
          }
        }
      );
    }

    // 7. Generic success response
    return res.status(200).json({
      message: successMessage
    });

  } catch (error) {

    console.error(
      "Resend verification error:",
      error
    );

    return res.status(500).json({
      message:
        "Unable to process verification request"
    });
  }
});


// ==================================================
// SIGNIN API
// ==================================================

router.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validate input
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Please enter email and password"
      });
    }

    // 2. Find user
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    // 3. Check whether user exists
    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // 4. Compare password
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // 5. Check email verification
    if (!user.isVerified) {

      // Check whether unverified account has expired
      if (
        user.accountExpiresAt &&
        user.accountExpiresAt.getTime() <= Date.now()
      ) {
        return res.status(403).json({
          code: "ACCOUNT_EXPIRED",
          message:
            "Your unverified account has expired. Please register again after automatic account removal."
        });
      }

      return res.status(403).json({
        code: "EMAIL_NOT_VERIFIED",
        message:
          "Please verify your email before signing in. You can request a new verification link if the previous link has expired."
      });
    }

    // 6. Generate JWT token
    const token = jwt.sign(
      {
        userId: user._id.toString()
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "30d"
      }
    );

    // 7. Success response
    return res.status(200).json({
      message: "Signin successful",
      token: token,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        vendorDetails: user.vendorDetails
      }
    });

  } catch (error) {

    console.error("Signin error:", error);

    return res.status(500).json({
      message: "Server error during signin"
    });
  }
});


// ==================================================
// FORGOT PASSWORD API
// ==================================================

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Validate email
    if (
      typeof email !== "string" ||
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    // 2. Find user
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    // Generic response for security
    const successMessage =
      "If a verified account exists with this email, a password reset link will be sent. Please check your inbox and spam folder. If your account is not verified, request a new verification link.";

    if (!user || !user.isVerified) {
      return res.status(200).json({
        message: successMessage
      });
    }

    // 3. Generate reset token
    const resetToken = crypto
      .randomBytes(32)
      .toString("hex");

    // 4. Hash reset token
    const hashedResetToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // 5. Password reset link expires in 15 minutes
    user.resetPasswordToken = hashedResetToken;

    user.resetPasswordExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await user.save();

    // 6. Create password reset link
    const resetLink =
      `${process.env.CLIENT_URL}/reset-password?token=${resetToken}&email=${encodeURIComponent(user.email)}`;

    // 7. Send reset email
    try {

      await transporter.sendMail({
        from: `"Sabkoo" <${process.env.EMAIL_USER}>`,

        to: user.email,

        subject: "Reset Your Sabkoo Password",

        text: `We received a request to reset your Sabkoo password.

Reset your password using this link:

${resetLink}

This link expires in 15 minutes.

If you did not request a password reset, please ignore this email.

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
                  Reset Your Password
                </h2>

                <p style="
                  text-align: center;
                  color: #64748b;
                  margin-bottom: 25px;
                ">
                  Secure your Sabkoo account
                </p>

                <p>Hi there,</p>

                <p>
                  We received a request to reset
                  your Sabkoo account password.
                </p>

                <p>
                  Click the button below to create
                  a new password.
                </p>

                <!-- RESET BUTTON -->
                <div style="
                  text-align: center;
                  margin: 30px 0;
                ">

                  <a
                    href="${resetLink}"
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
                    Reset Password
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
                  This password reset link expires in
                  <strong>15 minutes.</strong>
                </div>

                <p style="
                  color: #64748b;
                  font-size: 13px;
                  margin-top: 25px;
                ">
                  If you did not request a password reset,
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

    } catch (emailError) {

      // Clear only the failed request's reset token
      await User.updateOne(
        {
          _id: user._id,
          resetPasswordToken: hashedResetToken
        },
        {
          $set: {
            resetPasswordToken: null,
            resetPasswordExpires: null
          }
        }
      );

      console.error(
        "Reset email failed:",
        emailError
      );
    }

    // 8. Generic response
    return res.status(200).json({
      message: successMessage
    });

  } catch (error) {

    console.error(
      "Forgot password error:",
      error
    );

    return res.status(500).json({
      message:
        "Server error during password reset request"
    });
  }
});


// ==================================================
// RESET PASSWORD API
// ==================================================

router.post("/reset-password", async (req, res) => {
  try {
    const {
      email,
      token,
      newPassword
    } = req.body;

    // 1. Validate required fields
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof token !== "string" ||
      !token.trim() ||
      typeof newPassword !== "string" ||
      !newPassword
    ) {
      return res.status(400).json({
        message:
          "Email, token and new password are required"
      });
    }

    // 2. Validate password length
    if (newPassword.length < 8) {
      return res.status(400).json({
        message:
          "Password must contain at least 8 characters"
      });
    }

    // 3. Hash received reset token
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // 4. Hash new password
    const hashedPassword = await bcrypt.hash(
      newPassword,
      10
    );

    // 5. Update password atomically
    const user = await User.findOneAndUpdate(
      {
        email: email.trim().toLowerCase(),
        isVerified: true,

        resetPasswordToken: hashedToken,

        resetPasswordExpires: {
          $gt: new Date()
        }
      },
      {
        $set: {
          password: hashedPassword,
          resetPasswordToken: null,
          resetPasswordExpires: null
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    // 6. Invalid or expired reset link
    if (!user) {
      return res.status(400).json({
        code: "INVALID_OR_EXPIRED_RESET",
        message:
          "Invalid or expired password reset link. Please request a new link."
      });
    }

    // 7. Success response
    return res.status(200).json({
      message:
        "Password reset successful! Please sign in with your new password."
    });

  } catch (error) {

    console.error(
      "Reset password error:",
      error
    );

    return res.status(500).json({
      message:
        "Server error while resetting password"
    });
  }
});


// ==================================================
// PROTECTED PROFILE API
// ==================================================

router.get("/profile", authMiddleware, async (req, res) => {
  try {

    const user = await User.findById(
      req.user.userId
    ).select(
      "name email mobile role vendorDetails"
    );

    // Check whether user exists
    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    // Return profile
    return res.status(200).json({
      message: "Profile fetched successfully",

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        vendorDetails: user.vendorDetails
      }
    });

  } catch (error) {

    console.error("Profile error:", error);

    return res.status(500).json({
      message:
        "Server error while fetching profile"
    });
  }
});

export default router;
