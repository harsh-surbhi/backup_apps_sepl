const nodemailer = require('nodemailer');
require('dotenv').config();

async function quickTest() {
  console.log('Quick SMTP Test...\n');
  
  const transporter = nodemailer.createTransport({
    host: 'smtp.office365.com',
    port: 587,
    secure: false,
    auth: {
      user: 'vikas@surbhi.net',
      pass: 'Temp@123'
    },
    debug: true,
    logger: true
  });

  try {
    console.log('Verifying connection...');
    await transporter.verify();
    console.log('✅ SMTP connection verified successfully!');
    
    console.log('\nSending test email...');
    const info = await transporter.sendMail({
      from: 'vikas@surbhi.net',
      to: 'vikas@surbhi.net',
      subject: 'SMTP Test',
      text: 'Test email from Easy Reminder'
    });
    
    console.log('✅ Email sent! Message ID:', info.messageId);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Code:', error.code);
  }
}

quickTest();
