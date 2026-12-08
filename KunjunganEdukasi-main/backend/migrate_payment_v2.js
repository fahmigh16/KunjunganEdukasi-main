'use strict';
const { sequelize } = require('./models');
const { DataTypes } = require('sequelize');

const migratePaymentV2 = async () => {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('Bookings');

  const columnsToAdd = {
    registrationFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 100000.00 },
    registrationInvoiceNo: { type: DataTypes.STRING, allowNull: true },
    registrationPaymentStatus: { type: DataTypes.STRING, defaultValue: 'UNPAID' },
    registrationPaymentDate: { type: DataTypes.STRING, allowNull: true },
    registrationProofUrl: { type: DataTypes.TEXT, allowNull: true },
    registrationSenderName: { type: DataTypes.STRING, allowNull: true },
    registrationBankName: { type: DataTypes.STRING, allowNull: true },
    registrationVerifiedById: { type: DataTypes.INTEGER, allowNull: true },
    registrationVerifiedByName: { type: DataTypes.STRING, allowNull: true },
    registrationVerifiedAt: { type: DataTypes.STRING, allowNull: true },
    registrationNotes: { type: DataTypes.TEXT, allowNull: true },

    locationInvoiceNo: { type: DataTypes.STRING, allowNull: true },
    actualStudentCount: { type: DataTypes.INTEGER, allowNull: true },
    actualPricePerStudent: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    actualTeacherCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    locationPaymentTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    locationPaymentStatus: { type: DataTypes.STRING, defaultValue: 'UNPAID' },
    locationPaymentDate: { type: DataTypes.STRING, allowNull: true },
    locationPaymentMethod: { type: DataTypes.STRING, allowNull: true },
    locationRecordedById: { type: DataTypes.INTEGER, allowNull: true },
    locationRecordedByName: { type: DataTypes.STRING, allowNull: true },
    locationRecordedAt: { type: DataTypes.STRING, allowNull: true },
    locationNotes: { type: DataTypes.TEXT, allowNull: true }
  };

  for (const [colName, colDef] of Object.entries(columnsToAdd)) {
    if (!table[colName]) {
      console.log(`Adding column ${colName} to Bookings table...`);
      await queryInterface.addColumn('Bookings', colName, colDef);
    }
  }

  // Backfill existing bookings if any
  const [existingBookings] = await sequelize.query(
    'SELECT id, bookingCode, createdAt, paymentStatus, registrationInvoiceNo FROM Bookings'
  );
  for (const b of existingBookings) {
    const regInv = `INV-REG-${(b.bookingCode || '').replace('POL-', '') || b.id}`;
    const updates = [];
    const replacements = { id: b.id };

    if (!table.registrationInvoiceNo || !b.registrationInvoiceNo) {
      updates.push('registrationInvoiceNo = :regInv');
      updates.push('registrationFee = :regFee');
      replacements.regInv = regInv;
      replacements.regFee = 100000.00;
    }

    if (b.paymentStatus === 'VERIFIED') {
      updates.push('registrationPaymentStatus = :regStatus');
      replacements.regStatus = 'VERIFIED';
    } else if (b.paymentStatus === 'SUBMITTED') {
      updates.push('registrationPaymentStatus = :regStatus');
      replacements.regStatus = 'SUBMITTED';
    } else {
      updates.push('registrationPaymentStatus = :regStatus');
      replacements.regStatus = 'UNPAID';
    }

    if (updates.length > 0) {
      await sequelize.query(`UPDATE Bookings SET ${updates.join(', ')} WHERE id = :id`, {
        replacements
      });
    }
  }

  console.log('Migration payment v2 completed successfully.');
};

if (require.main === module) {
  migratePaymentV2()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}

module.exports = migratePaymentV2;
