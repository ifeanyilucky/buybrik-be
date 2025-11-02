import nodemailer from "nodemailer";
import { EmailServiceInterface, EmailOptions } from "../types";

class EmailService implements EmailServiceInterface {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env["EMAIL_HOST"],
      port: parseInt(process.env["EMAIL_PORT"] || "587"),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env["EMAIL_USER"],
        pass: process.env["EMAIL_PASS"],
      },
    });
  }

  async sendOTPEmail(
    email: string,
    otp: string,
    type: string
  ): Promise<boolean> {
    const subject = this.getOTPSubject(type);
    const html = this.getOTPEmailTemplate(otp, type);

    return await this.sendEmail({
      to: email,
      subject,
      html,
    });
  }

  async sendPasswordResetEmail(
    email: string,
    resetToken: string
  ): Promise<boolean> {
    const resetUrl = `${process.env["FRONTEND_URL"]}/reset-password?token=${resetToken}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset Request</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #0077B6; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background: #0077B6; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
          </div>
          <div class="content">
            <p>Hello,</p>
            <p>You have requested to reset your password for your BuyBrik account.</p>
            <p>Click the button below to reset your password:</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p>${resetUrl}</p>
            <div class="warning">
              <strong>Security Notice:</strong>
              <ul>
                <li>This link will expire in 1 hour</li>
                <li>If you didn't request this password reset, please ignore this email</li>
                <li>Never share this link with anyone</li>
              </ul>
            </div>
            <p>Best regards,<br>The BuyBrik Team</p>
          </div>
          <div class="footer">
            <p>This is an automated email. Please do not reply to this message.</p>
            <p>&copy; 2024 BuyBrik. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail({
      to: email,
      subject: "Password Reset Request - BuyBrik",
      html,
    });
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error("Email service connection test failed:", error);
      return false;
    }
  }

  private async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env["EMAIL_FROM"],
        to: options.to,
        subject: options.subject,
        html: options.html,
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`Email sent successfully to ${options.to}`);
      return true;
    } catch (error) {
      console.error("Error sending email:", error);
      return false;
    }
  }

  private getOTPSubject(type: string): string {
    const subjects: { [key: string]: string } = {
      email_verification: "Email Verification - BuyBrik",
      phone_verification: "Phone Verification - BuyBrik",
      password_reset: "Password Reset OTP - BuyBrik",
      login: "Login Verification - BuyBrik",
    };
    return subjects[type] || "Verification Code - BuyBrik";
  }

  private getOTPEmailTemplate(otp: string, type: string): string {
    const titles: { [key: string]: string } = {
      email_verification: "Email Verification",
      phone_verification: "Phone Verification",
      password_reset: "Password Reset",
      login: "Login Verification",
    };

    const title = titles[type] || "Verification";
    const description = this.getOTPDescription(type);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title} - BuyBrik</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #0077B6; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .otp-code { font-size: 32px; font-weight: bold; text-align: center; padding: 20px; background: white; border: 2px solid #0077B6; border-radius: 10px; margin: 20px 0; letter-spacing: 5px; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${title}</h1>
          </div>
          <div class="content">
            <p>Hello,</p>
            <p>${description}</p>
            <p>Your verification code is:</p>
            <div class="otp-code">${otp}</div>
            <p>Enter this code in the app to complete the verification process.</p>
            <div class="warning">
              <strong>Security Notice:</strong>
              <ul>
                <li>This code will expire in ${
                  process.env["OTP_EXPIRE_MINUTES"] || "10"
                } minutes</li>
                <li>Never share this code with anyone</li>
                <li>If you didn't request this code, please ignore this email</li>
              </ul>
            </div>
            <p>Best regards,<br>The BuyBrik Team</p>
          </div>
          <div class="footer">
            <p>This is an automated email. Please do not reply to this message.</p>
            <p>&copy; 2024 BuyBrik. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private getOTPDescription(type: string): string {
    const descriptions: { [key: string]: string } = {
      email_verification:
        "Thank you for signing up with BuyBrik! Please verify your email address to complete your registration.",
      phone_verification:
        "Please verify your phone number to complete your account setup.",
      password_reset:
        "You have requested to reset your password. Use the code below to create a new password.",
      login: "Please enter the verification code to complete your login.",
    };
    return (
      descriptions[type] ||
      "Please use the verification code below to complete the process."
    );
  }
}

export default new EmailService();
