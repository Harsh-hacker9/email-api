import { Router } from 'express';
import { randomUUID } from 'crypto';
import nodemailer from 'nodemailer';
import Handlebars from 'handlebars';
import db from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// Helper to inject tracking
const injectTracking = (html: string, logId: string) => {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  
  // 1. Inject Open Pixel
  const pixelUrl = `${appUrl}/tracking/open/${logId}`;
  const pixelHtml = `<img src="${pixelUrl}" width="1" height="1" style="display:none;" />`;
  
  let trackedHtml = html;
  if (trackedHtml.includes('</body>')) {
    trackedHtml = trackedHtml.replace('</body>', `${pixelHtml}</body>`);
  } else {
    trackedHtml += pixelHtml;
  }

  // 2. Wrap Links (Simple Regex for href="http...")
  // Note: This is a basic implementation. A robust one would use a DOM parser.
  trackedHtml = trackedHtml.replace(/href=["'](http[^"']+)["']/g, (match, url) => {
    const trackingUrl = `${appUrl}/tracking/click/${logId}?url=${encodeURIComponent(url)}`;
    return `href="${trackingUrl}"`;
  });

  return trackedHtml;
};

// Helper to get transporter
const getTransporter = async (userId: string) => {
  const stmt = db.prepare('SELECT smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, email FROM users WHERE id = ?');
  const user = stmt.get(userId) as any;

  if (user && user.smtpHost && user.smtpUser && user.smtpPass) {
    return {
      transporter: nodemailer.createTransport({
        host: user.smtpHost,
        port: user.smtpPort,
        secure: !!user.smtpSecure,
        auth: {
          user: user.smtpUser,
          pass: user.smtpPass
        }
      }),
      from: user.email // Default from address
    };
  }

  // Fallback to Ethereal
  return {
    transporter: nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: {
        user: 'ethereal.user@ethereal.email',
        pass: 'ethereal.pass'
      }
    }),
    from: '"Enterprise Email" <no-reply@enterprise-email.com>'
  };
};

router.use(authenticate);

router.post('/send', async (req: AuthRequest, res) => {
  const { to, subject, body, templateId, variables } = req.body;
  const userId = req.user?.id;
  
  if (!to || (!body && !templateId)) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  let finalSubject = subject;
  let finalBody = body;

  try {
    if (templateId) {
      const stmt = db.prepare('SELECT * FROM templates WHERE id = ? AND userId = ?');
      const template = stmt.get(templateId, userId) as any;
      
      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }
      
      const templateDelegate = Handlebars.compile(template.body);
      finalBody = templateDelegate(variables || {});
      
      if (!finalSubject) {
        const subjectDelegate = Handlebars.compile(template.subject);
        finalSubject = subjectDelegate(variables || {});
      }
    }

    const logId = randomUUID();
    
    // Inject tracking
    const trackedBody = injectTracking(finalBody, logId);

    // Get transporter
    const { transporter, from } = await getTransporter(userId!);

    // Attempt to send email
    const info = await transporter.sendMail({
      from,
      to,
      subject: finalSubject,
      html: trackedBody,
    });

    const logStmt = db.prepare('INSERT INTO email_logs (id, userId, templateId, recipient, subject, status, provider, providerMessageId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    logStmt.run(logId, userId, templateId || null, to, finalSubject, 'sent', 'smtp', info.messageId);

    res.json({ success: true, messageId: info.messageId, logId });
  } catch (error) {
    console.error('Email send error:', error);
    
    const logId = randomUUID();
    const logStmt = db.prepare('INSERT INTO email_logs (id, userId, templateId, recipient, subject, status, provider) VALUES (?, ?, ?, ?, ?, ?, ?)');
    logStmt.run(logId, userId, templateId || null, to, finalSubject || 'No Subject', 'failed', 'smtp');
    
    res.status(500).json({ error: 'Failed to send email' });
  }
});

router.post('/send-bulk', async (req: AuthRequest, res) => {
  const { templateId, subject } = req.body;
  const userId = req.user?.id;

  if (!templateId) {
    return res.status(400).json({ error: 'Template ID required' });
  }

  try {
    // Get template
    const stmt = db.prepare('SELECT * FROM templates WHERE id = ? AND userId = ?');
    const template = stmt.get(templateId, userId) as any;
    
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // Get all subscribers
    const subStmt = db.prepare('SELECT email, name FROM subscribers WHERE userId = ? AND status = "active"');
    const subscribers = subStmt.all(userId) as any[];

    if (subscribers.length === 0) {
      return res.status(400).json({ error: 'No active subscribers found' });
    }

    // Get transporter
    const { transporter, from } = await getTransporter(userId!);

    // Send emails (in a real app, this would be queued)
    let sentCount = 0;
    const templateDelegate = Handlebars.compile(template.body);
    const subjectDelegate = Handlebars.compile(template.subject);

    for (const sub of subscribers) {
      const finalBody = templateDelegate({ name: sub.name, email: sub.email });
      const finalSubject = subjectDelegate({ name: sub.name, email: sub.email });

      try {
        const logId = randomUUID();
        const trackedBody = injectTracking(finalBody, logId);

        const info = await transporter.sendMail({
          from,
          to: sub.email,
          subject: finalSubject,
          html: trackedBody,
        });

        const logStmt = db.prepare('INSERT INTO email_logs (id, userId, templateId, recipient, subject, status, provider, providerMessageId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        logStmt.run(logId, userId, templateId, sub.email, finalSubject, 'sent', 'smtp', info.messageId);
        sentCount++;
      } catch (err) {
        console.error(`Failed to send to ${sub.email}`, err);
        const logId = randomUUID();
        const logStmt = db.prepare('INSERT INTO email_logs (id, userId, templateId, recipient, subject, status, provider) VALUES (?, ?, ?, ?, ?, ?, ?)');
        logStmt.run(logId, userId, templateId, sub.email, finalSubject, 'failed', 'smtp');
      }
    }

    res.json({ success: true, count: sentCount, total: subscribers.length });
  } catch (error) {
    console.error('Bulk send error:', error);
    res.status(500).json({ error: 'Failed to process bulk send' });
  }
});

router.get('/logs', (req: AuthRequest, res) => {
  const stmt = db.prepare('SELECT * FROM email_logs WHERE userId = ? ORDER BY createdAt DESC LIMIT 50');
  const logs = stmt.all(req.user?.id);
  res.json(logs);
});

router.get('/stats', (req: AuthRequest, res) => {
  const userId = req.user?.id;
  const { startDate, endDate, templateId } = req.query;

  let dateFilter = '';
  const params: any[] = [userId];

  if (startDate) {
    dateFilter += ' AND createdAt >= ?';
    params.push(startDate);
  }
  if (endDate) {
    dateFilter += ' AND createdAt <= ?';
    params.push(endDate);
  }
  if (templateId) {
    dateFilter += ' AND templateId = ?';
    params.push(templateId);
  }
  
  const totalStmt = db.prepare(`SELECT COUNT(*) as count FROM email_logs WHERE userId = ?${dateFilter}`);
  const total = (totalStmt.get(...params) as any).count;
  
  const sentStmt = db.prepare(`SELECT COUNT(*) as count FROM email_logs WHERE userId = ? AND status = "sent"${dateFilter}`);
  const sent = (sentStmt.get(...params) as any).count;
  
  const failedStmt = db.prepare(`SELECT COUNT(*) as count FROM email_logs WHERE userId = ? AND status = "failed"${dateFilter}`);
  const failed = (failedStmt.get(...params) as any).count;

  const openedStmt = db.prepare(`SELECT COUNT(*) as count FROM email_logs WHERE userId = ? AND status = "opened"${dateFilter}`);
  const opened = (openedStmt.get(...params) as any).count;

  const clickedStmt = db.prepare(`SELECT COUNT(*) as count FROM email_logs WHERE userId = ? AND status = "clicked"${dateFilter}`);
  const clicked = (clickedStmt.get(...params) as any).count;
  
  // Generate chart data based on range
  const chartData = [];
  
  // Default to last 7 days if no range specified, or calculate days between start/end
  let days = 7;
  let start = new Date();
  start.setDate(start.getDate() - 6);

  if (startDate && endDate) {
    const s = new Date(String(startDate));
    const e = new Date(String(endDate));
    const diffTime = Math.abs(e.getTime() - s.getTime());
    days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    start = s;
  }

  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    
    // For chart, we need to filter by specific day AND the other filters (templateId)
    let chartParams = [userId, dateStr];
    let chartFilter = ' AND date(createdAt) = ?';
    
    if (templateId) {
      chartFilter += ' AND templateId = ?';
      chartParams.push(String(templateId));
    }

    const daySentStmt = db.prepare(`SELECT COUNT(*) as count FROM email_logs WHERE userId = ? AND status = 'sent'${chartFilter}`);
    const daySent = (daySentStmt.get(...chartParams) as any).count;
    
    const dayFailedStmt = db.prepare(`SELECT COUNT(*) as count FROM email_logs WHERE userId = ? AND status = 'failed'${chartFilter}`);
    const dayFailed = (dayFailedStmt.get(...chartParams) as any).count;

    const dayOpenedStmt = db.prepare(`SELECT COUNT(*) as count FROM email_logs WHERE userId = ? AND status = 'opened'${chartFilter}`);
    const dayOpened = (dayOpenedStmt.get(...chartParams) as any).count;
    
    chartData.push({
      name: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      sent: daySent,
      failed: dayFailed,
      opened: dayOpened
    });
  }
  
  res.json({ total, sent, failed, opened, clicked, chartData });
});

export default router;
