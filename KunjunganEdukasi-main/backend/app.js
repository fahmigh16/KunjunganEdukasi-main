require('dotenv').config();

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET belum diatur di file .env');
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
const seedData = require('./seedData');
const migratePaymentV2 = require('./migrate_payment_v2');

const authRoutes = require('./routes/authRoutes');
const packageRoutes = require('./routes/packageRoutes');
const activityRoutes = require('./routes/activityRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const availabilityRoutes = require('./routes/availabilityRoutes');
const pimpinanRoutes = require('./routes/pimpinanRoutes');
const keuanganRoutes = require('./routes/keuanganRoutes');

const app = express();

// Increase JSON limit for file/image uploads (proof images)
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/pimpinan', pimpinanRoutes);
app.use('/api/keuangan', keuanganRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully.');

    // Auto-sync database models and seed initial data
    await sequelize.sync();
    await migratePaymentV2();
    console.log('Database models synchronized.');

    await seedData();

    app.listen(PORT, () => {
      console.log(`🚀 Polinela Booking Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Unable to connect or sync database:', err);
  }
};

startServer();
