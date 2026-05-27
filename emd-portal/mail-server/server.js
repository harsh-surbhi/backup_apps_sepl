const express = require('express');
const { SMTPServer } = require('smtp-server');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

// Store emails in memory and persist to file
let emails = [];
const emailsFile = path.join(__dirname, 'emails.json');

// Load existing emails
if (fs.existsSync(emailsFile)) {
  try {
    emails = JSON.parse(fs.readFileSync(emailsFile, 'utf8'));
  } catch (e) {
    console.log('No previous emails found');
  }
}

// SMTP Server - accepts all emails
const smtpServer = new SMTPServer({
  logger: true,
  secure: false,
  disableSTARTTLS: true,
  
  onConnect(session, callback) {
    console.log('Client connected from', session.remoteAddress);
    callback(); // Accept the connection
  },

  onAuth(session, username, password, callback) {
    console.log('Client authenticated:', username);
    // Accept all auth attempts for local testing
    callback(null, { user: username });
  },

  onMailFrom(address, session, callback) {
    console.log('Mail from:', address.address);
    callback(); // Accept the sender
  },

  onRcptTo(address, session, callback) {
    console.log('Recipient:', address.address);
    callback(); // Accept the recipient
  },

  onData(stream, session, callback) {
    // Collect the raw email data
    let rawEmail = '';
    
    stream.on('data', chunk => {
      rawEmail += chunk.toString();
    });

    stream.on('end', () => {
      // Parse email headers and body
      const [headerSection, ...bodySection] = rawEmail.split('\r\n\r\n');
      const headers = {};
      
      headerSection.split('\r\n').forEach(line => {
        const [key, ...value] = line.split(': ');
        if (key && value.length > 0) {
          headers[key.toLowerCase()] = value.join(': ');
        }
      });

      const emailRecord = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        from: session.user || headers.from || 'Unknown',
        to: session.user ? headers.to : 'local@localhost',
        subject: headers.subject || '(No Subject)',
        body: bodySection.join('\r\n\r\n') || rawEmail,
        raw: rawEmail
      };

      // Add to in-memory store
      emails.unshift(emailRecord);
      
      // Keep last 100 emails
      if (emails.length > 100) {
        emails.pop();
      }

      // Persist to file
      fs.writeFileSync(emailsFile, JSON.stringify(emails, null, 2));

      console.log('Email received:', {
        from: emailRecord.from,
        to: emailRecord.to,
        subject: emailRecord.subject
      });

      callback(); // Accept the email
    });

    stream.on('error', err => {
      console.error('Stream error:', err);
      callback(err);
    });
  },

  onClose(session) {
    console.log('Client disconnected');
  }
});

// Start SMTP server on port 1025
const smtpPort = 1025;
smtpServer.listen(smtpPort, 'localhost', () => {
  console.log(`📧 SMTP Server running on localhost:${smtpPort}`);
  console.log('   Use these credentials in your app:');
  console.log('   Host: localhost');
  console.log('   Port: 1025');
  console.log('   Auth: Not required');
});

// REST API for viewing emails
const app = express();
app.use(cors());

app.get('/api/emails', (req, res) => {
  res.json(emails);
});

app.get('/api/emails/:id', (req, res) => {
  const email = emails.find(e => e.id == req.params.id);
  if (email) {
    res.json(email);
  } else {
    res.status(404).json({ error: 'Email not found' });
  }
});

app.delete('/api/emails/:id', (req, res) => {
  const index = emails.findIndex(e => e.id == req.params.id);
  if (index > -1) {
    emails.splice(index, 1);
    fs.writeFileSync(emailsFile, JSON.stringify(emails, null, 2));
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Email not found' });
  }
});

app.delete('/api/emails', (req, res) => {
  emails = [];
  fs.writeFileSync(emailsFile, JSON.stringify(emails, null, 2));
  res.json({ success: true, message: 'All emails cleared' });
});

const webPort = 3005;
app.listen(webPort, () => {
  console.log(`🌐 Web UI running on http://localhost:${webPort}`);
  console.log(`   Open browser: http://localhost:${webPort}/mail`);
});

// Serve the web UI
app.use(express.static('public'));

// Create public folder if it doesn't exist
if (!fs.existsSync('public')) {
  fs.mkdirSync('public');
}
