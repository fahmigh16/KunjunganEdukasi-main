// In-memory rate limiter for sensitive endpoints like staff login
const attempts = new Map();

module.exports = (maxAttempts = 5, windowMs = 15 * 60 * 1000) => (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress || 'unknown-ip';
  const now = Date.now();
  const record = attempts.get(ip) || { count: 0, firstAttempt: now };

  if (now - record.firstAttempt > windowMs) {
    record.count = 1;
    record.firstAttempt = now;
    attempts.set(ip, record);
    return next();
  }

  record.count += 1;
  attempts.set(ip, record);

  if (record.count > maxAttempts) {
    const minutesLeft = Math.ceil((windowMs - (now - record.firstAttempt)) / 60000);
    return res.status(429).json({
      message: `Terlalu banyak percobaan login gagal. Silakan coba kembali dalam ${minutesLeft} menit.`
    });
  }

  next();
};
