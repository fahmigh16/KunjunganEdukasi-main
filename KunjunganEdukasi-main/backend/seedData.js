const bcrypt = require('bcrypt');
const { 
  User, 
  EducationalPackage, 
  Activity, 
  PaymentSetting, 
  AvailabilitySlot, 
  Booking, 
  BookingStatusHistory 
} = require('./models');

const seedData = async () => {
  try {
    console.log('Seeding initial data...');

    // 1. Seed Staff & User (Credentials loaded safely from .env)
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@polinela.ac.id';
    const adminRawPass = process.env.ADMIN_PASSWORD || 'admin123';
    const keuanganEmail = process.env.KEUANGAN_EMAIL || 'keuangan@polinela.ac.id';
    const keuanganRawPass = process.env.KEUANGAN_PASSWORD || 'keuangan123';
    const pimpinanEmail = process.env.PIMPINAN_EMAIL || 'pimpinan@polinela.ac.id';
    const pimpinanRawPass = process.env.PIMPINAN_PASSWORD || 'pimpinan123';
    const userRawPass = process.env.USER_PASSWORD || 'user123';

    const adminPassword = await bcrypt.hash(adminRawPass, 10);
    const keuanganPassword = await bcrypt.hash(keuanganRawPass, 10);
    const pimpinanPassword = await bcrypt.hash(pimpinanRawPass, 10);
    const userPassword = await bcrypt.hash(userRawPass, 10);

    // Seed or update Admin
    let adminUser = await User.findOne({ where: { email: adminEmail } });
    if (!adminUser) {
      adminUser = await User.create({
        name: 'Administrator Polinela',
        email: adminEmail,
        password: adminPassword,
        phone: '0852-6732-6913',
        institutionName: 'Unit Pengelola Bisnis Polinela',
        role: 'admin',
        isActive: true
      });
    }

    // Seed or ensure Keuangan Polinela
    let keuanganUser = await User.findOne({ where: { email: keuanganEmail } });
    if (!keuanganUser) {
      keuanganUser = await User.create({
        name: 'Keuangan UPB Polinela',
        email: keuanganEmail,
        password: keuanganPassword,
        phone: '0812-9876-5432',
        institutionName: 'Unit Pengelola Bisnis Polinela',
        role: 'keuangan',
        isActive: true
      });
    } else if (keuanganUser.role !== 'keuangan') {
      keuanganUser.role = 'keuangan';
      await keuanganUser.save();
    }

    // Seed or ensure Pimpinan UPB Polinela
    let pimpinanUser = await User.findOne({ where: { email: pimpinanEmail } });
    if (!pimpinanUser) {
      pimpinanUser = await User.create({
        name: 'Pimpinan UPB Polinela',
        email: pimpinanEmail,
        password: pimpinanPassword,
        phone: '0812-7788-9900',
        institutionName: 'Unit Pengelola Bisnis Polinela',
        role: 'pimpinan',
        isActive: true
      });
    } else if (pimpinanUser.role !== 'pimpinan') {
      pimpinanUser.role = 'pimpinan';
      await pimpinanUser.save();
    }

    const [demoUser] = await User.findOrCreate({
      where: { email: 'user@gmail.com' },
      defaults: {
        name: 'Budi Santoso (Guru SD)',
        email: 'user@gmail.com',
        password: userPassword,
        phone: '0812-3456-7890',
        institutionName: 'SD Negeri 1 Bandar Lampung',
        role: 'user',
        isActive: true
      }
    });

    // 2. Seed 2 Packages (min 20 anak, tepat 2 pilihan kegiatan)
    const [pkg1] = await EducationalPackage.findOrCreate({
      where: { slug: 'paket-edukasi-1' },
      defaults: {
        name: 'PAKET EDUKASI',
        slug: 'paket-edukasi-1',
        category: 'Paket Edukasi Polinela',
        shortDescription: 'Paket kunjungan edukasi interaktif untuk tepat 2 pilihan kegiatan di Politeknik Negeri Lampung.',
        description: 'Pengalaman belajar langsung melalui aktivitas unggulan di Politeknik Negeri Lampung. Harga Rp35.000/anak untuk 2 pilihan kegiatan.',
        duration: '180 Menit',
        price: 35000,
        minParticipants: 20,
        maxParticipants: 200,
        visitCount: 2,
        facilities: 'Pembimbing Polinela, Bahan Praktek, Area Edukasi, Spot Foto',
        isActive: true
      }
    });

    const [pkg2] = await EducationalPackage.findOrCreate({
      where: { slug: 'paket-edukasi-2' },
      defaults: {
        name: 'PAKET EDUKASI 2',
        slug: 'paket-edukasi-2',
        category: 'Paket Edukasi Polinela',
        shortDescription: 'Paket kunjungan edukasi lengkap dengan fasilitas tambahan untuk tepat 2 pilihan kegiatan.',
        description: 'Pengalaman belajar komprehensif di fasilitas laboratorium dan lahan praktek Polinela. Harga Rp40.000/anak untuk 2 pilihan kegiatan.',
        duration: '210 Menit',
        price: 40000,
        minParticipants: 20,
        maxParticipants: 200,
        visitCount: 2,
        facilities: 'Pembimbing Polinela, Bahan Praktek Premium, Sertifikat Peserta, Area Edukasi',
        isActive: false
      }
    });

    // 3. Seed 13 Activities (findOrCreate to preserve admin's active/inactive status and historical integrity)
    const activitiesList = [
      { name: 'Menanam Sayur', category: 'Pertanian', description: 'Belajar menanam sayur', iconName: 'Sprout', isActive: true, isAvailable: true },
      { name: 'Panen Sayur', category: 'Pertanian', description: 'Panen sayur', iconName: 'Scissors', isActive: true, isAvailable: true },
      { name: 'Panen Sayur Hidroponik', category: 'Perkebunan & Hidroponik', description: 'Panen sayur hidroponik', iconName: 'Droplets', isActive: true, isAvailable: true },
      { name: 'Menyemai Tanaman Hias', category: 'Pertanian', description: 'Menyemai tanaman hias', iconName: 'Seedling', isActive: true, isAvailable: true },
      { name: 'Membuat Roti', category: 'Pangan & Kreativitas', description: 'Membuat roti', iconName: 'ChefHat', isActive: true, isAvailable: true },
      { name: 'Mengemas Sayuran', category: 'Perkebunan & Hidroponik', description: 'Mengemas sayuran', iconName: 'PackageCheck', isActive: true, isAvailable: true },
      { name: 'Menangkap Ikan', category: 'Hewan & Perairan', description: 'Menangkap ikan', iconName: 'Fish', isActive: true, isAvailable: true },
      { name: 'Membuat Produk Olahan', category: 'Pangan & Kreativitas', description: 'Membuat produk olahan', iconName: 'Utensils', isActive: true, isAvailable: true },
      { name: 'Membuat Sabun', category: 'Pangan & Kreativitas', description: 'Membuat sabun', iconName: 'Sparkles', isActive: true, isAvailable: true },
      { name: 'Membuat Minuman Kopi', category: 'Pangan & Kreativitas', description: 'Membuat minuman kopi', iconName: 'Coffee', isActive: true, isAvailable: true },
      { name: 'Edukasi Tanaman Perkebunan', category: 'Perkebunan & Hidroponik', description: 'Edukasi tanaman perkebunan', iconName: 'Trees', isActive: true, isAvailable: true },
      { name: 'Memberi Makan Hewan', category: 'Hewan & Perairan', description: 'Memberi makan hewan', iconName: 'HeartHandshake', isActive: true, isAvailable: true },
      { name: 'Panen Telur Ayam', category: 'Hewan & Perairan', description: 'Panen telur ayam', iconName: 'Egg', isActive: true, isAvailable: true }
    ];

    for (const act of activitiesList) {
      await Activity.findOrCreate({
        where: { name: act.name },
        defaults: act
      });
    }

    // 4. Seed Official Payment Setting: BNI Rek BLU Polinela 7102525626 (Aturan Mutlak)
    let bniSetting = await PaymentSetting.findOne({ where: { bankName: 'BNI' } });
    if (!bniSetting) {
      bniSetting = await PaymentSetting.findOne({ where: { bankName: 'Bank BNI' } });
    }
    if (bniSetting) {
      bniSetting.bankName = 'BNI';
      bniSetting.accountName = 'Rek BLU Polinela';
      bniSetting.accountNumber = '7102525626';
      bniSetting.instructions = 'Transfer pembayaran registrasi awal sebesar Rp 100.000 ke rekening resmi Bank BNI a.n. Rek BLU Polinela (7102525626).';
      bniSetting.isActive = true;
      await bniSetting.save();
    } else {
      await PaymentSetting.create({
        bankName: 'BNI',
        accountName: 'Rek BLU Polinela',
        accountNumber: '7102525626',
        instructions: 'Transfer pembayaran registrasi awal sebesar Rp 100.000 ke rekening resmi Bank BNI a.n. Rek BLU Polinela (7102525626).',
        isActive: true
      });
    }

    // Deactivate non-BNI payment settings if any to enforce single official account
    await PaymentSetting.update(
      { isActive: false },
      { where: { bankName: { [require('sequelize').Op.ne]: 'BNI' } } }
    );

    // Sample booking seeding dinonaktifkan agar data transaksi tetap bersih saat restart server

    console.log('Seeding completed successfully!');
  } catch (err) {
    console.error('Error seeding data:', err);
  }
};

module.exports = seedData;
