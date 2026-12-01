import crypto from 'crypto';

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export default function adminAuth(req, res, next) {
  const providedPin = req.headers['x-admin-pin'];
  const expectedPin = process.env.ADMIN_PIN || '2026';

  if (!providedPin || !safeCompare(providedPin, expectedPin)) {
    return res.status(401).json({
      error: 'Không có quyền truy cập. Mã PIN quản trị không hợp lệ.',
    });
  }

  return next();
}
