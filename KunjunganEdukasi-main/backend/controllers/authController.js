const { User } = require('../models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, institutionName } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'Mohon lengkapi seluruh field pendaftaran.' });
    }

    const existingUser = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email sudah terdaftar. Silakan gunakan email lain atau login.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      phone,
      institutionName: institutionName || '',
      role: 'user',
      isActive: true
    });

    const token = jwt.sign(
      { id: newUser.id, role: newUser.role, email: newUser.email },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Pendaftaran berhasil.',
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        institutionName: newUser.institutionName,
        role: newUser.role
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Gagal melakukan pendaftaran. Silakan coba lagi.' });
  }
};

// Login Pengunjung (Public Portal)
// Aturan: Akun staff (Admin & Keuangan) TIDAK BISA login lewat portal pengunjung
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      return res.status(400).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    // Blokir akun staff login di halaman pengunjung tanpa membocorkan eksistensi akun
    if (user.role === 'admin' || user.role === 'keuangan' || user.role === 'pimpinan') {
      return res.status(400).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Akun Anda sedang dinonaktifkan. Silakan hubungi admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login berhasil.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        institutionName: user.institutionName,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Gagal melakukan login. Silakan coba lagi.' });
  }
};

// Login Khusus Staff (Admin & Keuangan Polinela)
// Aturan: Akun pengunjung TIDAK BISA login lewat portal staff
exports.staffLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      return res.status(400).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    // Hanya role staff (admin & keuangan) yang diizinkan
    if (user.role !== 'admin' && user.role !== 'keuangan') {
      return res.status(400).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Akun staff Anda dinonaktifkan. Hubungi Administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login staff berhasil.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        institutionName: user.institutionName,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Staff login error:', err);
    res.status(500).json({ message: 'Gagal melakukan login staff. Silakan coba lagi.' });
  }
};

// Fitur Ganti Password Khusus Akun Staff
exports.changeStaffPassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: 'Password lama dan password baru wajib diisi.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password baru minimal harus 6 karakter.' });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Akun tidak ditemukan.' });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Password lama tidak sesuai.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password berhasil diperbarui.' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ message: 'Gagal memperbarui password.' });
  }
};

exports.me = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil data pengguna.' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, institutionName } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (institutionName !== undefined) user.institutionName = institutionName;

    await user.save();
    res.json({ message: 'Profil berhasil diperbarui.', user });
  } catch (err) {
    res.status(500).json({ message: 'Gagal memperbarui profil.' });
  }
};

// Admin User Management
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']]
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil daftar pengguna.' });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });

    user.isActive = !user.isActive;
    await user.save();
    res.json({ message: `Status pengguna berhasil diperbarui menjadi ${user.isActive ? 'Aktif' : 'Non-aktif'}.`, user });
  } catch (err) {
    res.status(500).json({ message: 'Gagal memperbarui status pengguna.' });
  }
};
