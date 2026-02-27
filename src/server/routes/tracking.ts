import { Router } from 'express';
import db from '../db';

const router = Router();

// 1x1 Transparent GIF
const PIXEL = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

router.get('/open/:logId', (req, res) => {
  const { logId } = req.params;
  
  try {
    const stmt = db.prepare('UPDATE email_logs SET openedAt = CURRENT_TIMESTAMP, status = "opened" WHERE id = ? AND openedAt IS NULL');
    stmt.run(logId);
  } catch (error) {
    console.error('Tracking error:', error);
  }

  res.writeHead(200, {
    'Content-Type': 'image/gif',
    'Content-Length': PIXEL.length,
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  });
  res.end(PIXEL);
});

router.get('/click/:logId', (req, res) => {
  const { logId } = req.params;
  const { url } = req.query;

  if (!url || typeof url !== 'string') {
    return res.status(400).send('Invalid URL');
  }

  try {
    const stmt = db.prepare('UPDATE email_logs SET clickedAt = CURRENT_TIMESTAMP, status = "clicked" WHERE id = ?');
    stmt.run(logId);
  } catch (error) {
    console.error('Tracking error:', error);
  }

  res.redirect(url);
});

export default router;
