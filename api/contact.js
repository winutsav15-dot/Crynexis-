const { put } = require('@vercel/blob');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    if (body.website) return res.status(200).json({ ok: true });

    const name = String(body.name || '').trim().slice(0, 160);
    const email = String(body.email || '').trim().slice(0, 254);
    const phone = String(body.phone || '').trim().slice(0, 40);
    const company = String(body.company || '').trim().slice(0, 200);
    const service = String(body.service || '').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 10000);

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const validPhone = /^\+?[0-9().\s-]{7,40}$/.test(phone);
    if (!name || !validEmail || !validPhone || !service || !message) {
      return res.status(400).json({ error: 'Please provide your name, a valid email address, contact number, service and message.' });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return res.status(503).json({ error: 'Enquiry storage is temporarily unavailable.' });
    }

    const record = {
      name, email, phone, company: company || null, service, message,
      receivedAt: new Date().toISOString(),
      source: 'CYRNEXIS website contact form',
      status: 'new'
    };
    const key = 'enquiries/' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + crypto.randomUUID() + '.json';
    const saved = await put(key, JSON.stringify(record), {
      access: 'private',
      addRandomSuffix: false,
      contentType: 'application/json',
      token: process.env.BLOB_READ_WRITE_TOKEN
    });

    let emailNotification = 'not_configured';
    const gmailUser = process.env.GMAIL_USER;
    const gmailPassword = process.env.GMAIL_APP_PASSWORD;
    const enquiryTo = process.env.ENQUIRY_TO_EMAIL;

    if (gmailUser && gmailPassword && enquiryTo) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: gmailUser, pass: gmailPassword.replace(/\s/g, '') }
        });
        const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br>');
        await transporter.sendMail({
          from: 'CYRNEXIS Website <' + gmailUser + '>',
          to: enquiryTo,
          replyTo: email,
          subject: 'New CYRNEXIS enquiry: ' + service,
          text: [
            'New website enquiry',
            'Name: ' + name,
            'Email: ' + email,
            'Contact number: ' + phone,
            'Company: ' + (company || 'Not provided'),
            'Service: ' + service,
            '',
            message,
            '',
            'Saved enquiry: ' + saved.pathname
          ].join('\n'),
          html: '<h2>New CYRNEXIS website enquiry</h2>' +
            '<p><strong>Name:</strong> ' + escapeHtml(name) + '</p>' +
            '<p><strong>Email:</strong> ' + escapeHtml(email) + '</p>' +
            '<p><strong>Contact number:</strong> ' + escapeHtml(phone) + '</p>' +
            '<p><strong>Company:</strong> ' + escapeHtml(company || 'Not provided') + '</p>' +
            '<p><strong>Service:</strong> ' + escapeHtml(service) + '</p>' +
            '<p><strong>Message:</strong><br>' + safeMessage + '</p>' +
            '<p><strong>Stored record:</strong> ' + escapeHtml(saved.pathname) + '</p>'
        });
        emailNotification = 'sent';
      } catch (mailError) {
        emailNotification = 'failed';
        console.error('Enquiry email notification failed:', mailError && mailError.message);
      }
    }

    return res.status(201).json({ ok: true, id: saved.pathname, emailNotification });
  } catch (error) {
    console.error('Contact enquiry failed:', error && error.message);
    return res.status(500).json({ error: 'We could not save your enquiry. Please try again later.' });
  }
};
