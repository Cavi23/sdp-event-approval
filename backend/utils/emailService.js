const nodemailer = require('nodemailer');

// Dynamic Ethereal account creation for development
const getTransporter = async () => {
    let testAccount = await nodemailer.createTestAccount();
    
    return nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false, 
        auth: {
            user: testAccount.user, 
            pass: testAccount.pass
        }
    });
};

const sendVerificationEmail = async (email, token) => {
    const url = `http://localhost:3005/verify-email?token=${token}`;
    const transporter = await getTransporter();
    
    const mailOptions = {
        from: '"Campus Event Approval" <noreply@campusevent.com>',
        to: email,
        subject: 'Verify Your Account - Campus Event Approval',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; borderRadius: 10px;">
                <h2 style="color: #4f8cff; text-align: center;">Welcome to Campus Event Approval</h2>
                <p>Hello,</p>
                <p>Thank you for registering. Please verify your account by clicking the button below:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${url}" style="background-color: #4f8cff; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Verify Account</a>
                </div>
                <p>If the button doesn't work, copy and paste this link into your browser:</p>
                <p style="word-break: break-all; color: #636e72;">${url}</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="font-size: 12px; color: #95a5a6; text-align: center;">This is an automated system message. Please do not reply.</p>
            </div>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log("📧 Email sent: %s", info.messageId);
        console.log("🔗 Preview URL: %s", nodemailer.getTestMessageUrl(info));
        return info;
    } catch (error) {
        console.error("❌ Email failed:", error);
        throw error;
    }
};

const sendPasswordResetEmail = async (email, token) => {
    const url = `http://localhost:3005/reset-password?token=${token}&email=${encodeURIComponent(email)}`;
    const transporter = await getTransporter();
    
    const mailOptions = {
        from: '"Campus Event Approval" <noreply@campusevent.com>',
        to: email,
        subject: 'Reset Your Password - Campus Event Approval',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; borderRadius: 10px;">
                <h2 style="color: #4f8cff; text-align: center;">Password Reset Request</h2>
                <p>Hello,</p>
                <p>We received a request to reset your password. Click the button below to choose a new one:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${url}" style="background-color: #e74c3c; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
                </div>
                <p>This link will expire in 1 hour.</p>
                <p>If you did not request this, please ignore this email.</p>
                <p style="word-break: break-all; color: #636e72;">${url}</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="font-size: 12px; color: #95a5a6; text-align: center;">This is an automated system message. Please do not reply.</p>
            </div>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log("📧 Reset Email sent: %s", info.messageId);
        console.log("🔗 Preview URL: %s", nodemailer.getTestMessageUrl(info));
        return info;
    } catch (error) {
        console.error("❌ Reset Email failed:", error);
        throw error;
    }
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
