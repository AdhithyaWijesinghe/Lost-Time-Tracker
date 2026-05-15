const functions = require("firebase-functions");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();

// Configure the email transport using SMTP
// You should set these environment variables using:
// firebase functions:config:set smtp.email="your-email@gmail.com" smtp.password="your-app-password"
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_EMAIL || functions.config().smtp.email,
    pass: process.env.SMTP_PASSWORD || functions.config().smtp.password,
  },
});

/**
 * Triggers when a new invitation is created in Firestore.
 */
exports.sendInvitationEmail = functions.firestore
    .document("invitations/{invitationId}")
    .onCreate(async (snap, context) => {
      const data = snap.data();
      const receiverEmail = data.receiverEmail;
      const senderName = data.senderName;

      console.log(`Sending invitation from ${senderName} to ${receiverEmail}`);

      const mailOptions = {
        from: `"Lost Time Tracker" <${process.env.SMTP_EMAIL || functions.config().smtp.email}>`,
        to: receiverEmail,
        subject: "You've been invited as an Accountability Partner!",
        html: `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #1A237E;">Hello!</h2>
          <p><strong>${senderName}</strong> has invited you to be their accountability partner on the <strong>Lost Time Tracker</strong> app.</p>
          <p>Accountability partners help each other stay focused, share progress, and achieve their productivity goals together.</p>
          <div style="margin: 30px 0; padding: 20px; background-color: #F3E5F5; border-radius: 10px;">
            <p style="margin: 0;">Join ${senderName} and start your journey towards better focus today!</p>
          </div>
          <p>If you don't have the app yet, you can download it from your app store.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
          <p style="font-size: 12px; color: #777;">Sent with ❤️ from the Lost Time Tracker Team</p>
        </div>
      `,
      };

      try {
        await transporter.sendMail(mailOptions);
        console.log("Email sent successfully");
        return {success: true};
      } catch (error) {
        console.error("Error sending email:", error);
        return {success: false, error: error.message};
      }
    });
