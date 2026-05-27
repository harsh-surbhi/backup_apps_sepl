const { EmailClient } = require("@azure/communication-email");

const connectionString = "endpoint=https://seplapplicationcs.india.communication.azure.com/;accesskey=2GbetrdPsfH8Fj9CwC3zwklAbj69qb4ID6xaqwiA44F4hh3vrY45JQQJ99CBACULyCpJJZdHAAAAAZCS1S5h";
const emailClient = new EmailClient(connectionString);

async function testEmail() {
  try {
    console.log("🧪 Testing email with resource ID format...");
    
    const emailMessage = {
      senderAddress: "DoNotReply@8440f168-0975-4783-9ad9-30e90e82f119.azurecomm.net",
      content: {
        subject: "Test Email",
        plainText: "Hello, this is a test email!",
        html: "<html><body><h1>Test Email</h1><p>This is a test email from Azure!</p></body></html>"
      },
      recipients: {
        to: [
          {
            email: "vikas@surbhi.net",
            displayName: "Vikas"
          }
        ]
      }
    };

    console.log("📧 Sending email...");
    const poller = await emailClient.beginSendMail(emailMessage);
    const result = await poller.pollUntilDone();
    
    console.log("✅ Email sent successfully!");
    console.log("Message ID:", result);
  } catch (err) {
    console.error("❌ Error sending email:", err.message);
    if (err.details) {
      console.error("Details:", err.details);
    }
  }
}

testEmail();
