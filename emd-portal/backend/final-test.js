const nodemailer = require('nodemailer');

async function finalTest() {
  console.log('Testing with exact credentials provided...\n');
  
  const config = {
    host: 'smtp.office365.com',
    port: 587,
    secure: false,
    auth: {
      user: 'vikas@surbhi.net',
      pass: 'Temp@123'
    }
  };
  
  console.log('Configuration:');
  console.log('- Host:', config.host);
  console.log('- Port:', config.port);
  console.log('- User:', config.auth.user);
  console.log('- Pass:', config.auth.pass.replace(/./g, '*'));
  console.log('- Encryption: STARTTLS\n');

  const transporter = nodemailer.createTransport(config);

  try {
    console.log('Attempting connection...');
    await transporter.verify();
    console.log('\n✅ SUCCESS! SMTP connection verified!');
    
    console.log('\nSending test email...');
    const info = await transporter.sendMail({
      from: 'vikas@surbhi.net',
      to: 'vikas@surbhi.net',
      subject: 'Test Email - Easy Reminder',
      html: '<h2>✅ Email Working!</h2><p>Your SMTP configuration is working correctly.</p>'
    });
    
    console.log('✅ Email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('\nCheck your inbox at: vikas@surbhi.net');
    
  } catch (error) {
    console.error('\n❌ FAILED:', error.message);
    console.error('\nThis error means:');
    console.error('→ Office 365 is blocking authentication for vikas@surbhi.net');
    console.error('→ You need to enable "Authenticated SMTP" in Office 365 admin settings');
    console.error('→ OR verify the password is correct');
    console.error('\nPlease contact your Office 365 administrator to:');
    console.error('1. Enable SMTP AUTH for this mailbox');
    console.error('2. OR verify the password is: Temp@123');
  }
}

finalTest();
