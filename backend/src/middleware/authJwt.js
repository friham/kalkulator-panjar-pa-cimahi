import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET || 'pa-cimahi-panjar-kp-ilham-2026';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, message: 'Token autentikasi diperlukan.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Sesi login telah berakhir atau token tidak valid.' });
  }
}
