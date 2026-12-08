// In-memory rate limiter for sensitive endpoints like staff login (counts failed attempts only)
const attempts = new Map();

module.exports = (maxAttempts = 5, windowMs = 15 * 60 * 1000) => (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress || 'unknown-ip';
  const now = Date.now();
  let record = attempts.get(ip);

  if (record && now - record.firstAttempt > windowMs) {
    attempts.delete(ip);
    record = undefined;
  }

  if (record && record.count >= maxAttempts) {
    const minutesLeft = Math.ceil((windowMs - (now - record.firstAttempt)) / 60000);
    return res.status(429).json({
      message: `Terlalu banyak percobaan login gagal. Silakan coba kembali dalam ${minutesLeft} menit.`
    });
  }

  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      attempts.delete(ip);
    } else if (res.statusCode >= 400 && res.statusCode !== 429) {
      const currentNow = Date.now();
      const existing = attempts.get(ip);
      if (!existing || currentNow - existing.firstAttempt > windowMs) {
        attempts.set(ip, { count: 1, firstAttempt: currentNow });
      } else {
        existing.count += 1;
        attempts.set(ip, existing);
      }
    }
  });

  next();
};
