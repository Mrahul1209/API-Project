const nodemailer = require('nodemailer');

module.exports.sendRegisterAdminMail = (to, pass) => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_USER_PASS,
        }
    });

    const websiteURL = "https://rajdeep-codefolio.vercel.app";

    const mailOptions = {
        from: '"Security Team" <rajdeepex5270@gmail.com>',
        to: to,
        subject: 'Action Required: Your New Admin Account Details',
        text: `Welcome to the team! Your admin account has been created. Website: ${websiteURL}, Password: ${pass}. Please login and change your password immediately.`,
        html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; border: 1px solid #e0e0e0; padding: 30px; border-radius: 12px; max-width: 550px; color: #333; line-height: 1.6;">
        <h2 style="color: #1a73e8; margin-top: 0;">Welcome to the Admin Panel</h2>
        <p>Hello,</p>
        <p>An administrator account has been created for you. You can now access the dashboard using the credentials below:</p>
        
        <div style="background: #f8f9fa; border-left: 4px solid #1a73e8; padding: 20px; margin: 20px 0; border-radius: 4px;">
            <p style="margin: 5px 0;"><strong>Website:</strong> <a href="${websiteURL}" style="color: #1a73e8; text-decoration: none;">${websiteURL}</a></p>
            <p style="margin: 5px 0;"><strong>email:</strong> ${to}</p>
            <p style="margin: 5px 0;"><strong>Temporary Password:</strong> <span style="font-family: monospace; background: #eee; padding: 2px 6px; border-radius: 3px;">${pass}</span></p>
        </div>

        <div style="text-align: center; margin: 30px 0;">
            <a href="${websiteURL}" style="background-color: #1a73e8; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Login to Dashboard</a>
        </div>

        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
        
        <p style="font-size: 13px; color: #d93025; font-weight: bold;">
            Important Security Note:
        </p>
        <p style="font-size: 12px; color: #666;">
            For your security, you are required to change this temporary password immediately after your first login. Do not share these credentials with anyone.
        </p>
    </div>
    `
    };

    transporter.sendMail(mailOptions);
}

module.exports.sendEmail = (OTP, to) => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_USER_PASS,
        }
    });

    const mailOptions = {
        from: '"Security Team" <rajdeepex5270@gmail.com>',
        to: to,
        subject: 'Password Reset Request',
        text: `Your password reset OTP is: ${OTP}. This code expires in 10 minutes.`,
        html: `
        <div style="font-family: Arial, sans-serif; border: 1px solid #ddd; padding: 20px; border-radius: 10px; max-width: 500px;">
            <h2 style="color: #333;">Password Reset</h2>
            <p>We received a request to reset your password. Use the code below to proceed:</p>
            <div style="background: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #007bff; border-radius: 5px;">
                ${OTP}
            </div>
            <p style="font-size: 12px; color: #666; margin-top: 20px;">
                If you didn't request this, you can safely ignore this email. This code will expire shortly.
            </p>
        </div>
    `
    };

    transporter.sendMail(mailOptions);
}