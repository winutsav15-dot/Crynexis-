const { put } = require('@vercel/blob');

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
    const company = String(body.company || '').trim().slice(0, 200);
    const service = String(body.service || '').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 10000);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !service || !message) {
      return res.status(400).json({ error: 'Please complete all required fields with a valid email address.' });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return res.status(503).json({ error: 'Enquiry storage is temporarily unavailable.' });
    }

    const record = {
      name, email, company: company || null, service, message,
      receivedAt: new Date().toISOString(),
      source: 'CYRNEXIS website contact form',
      status: 'new'
    };
    const key = 'enquiries/' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + require('crypto').randomUUID() + '.json';
    const saved = await put(key, JSON.stringify(record), {
      access: 'private',
      addRandomSuffix: false,
      contentType: 'application/json',
      token: process.env.BLOB_READ_WRITE_TOKEN
    });

    return res.status(201).json({ ok: true, id: saved.pathname });
  } catch (error) {
    console.error('Contact enquiry failed:', error && error.message);
    return res.status(500).json({ error: 'We could not save your enquiry. Please try again later.' });
  }
};
