const { User } = require('../models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, institutionName } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'Mohon lengkapi seluruh field pendaftaran.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Format email tidak valid.' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Kata sandi minimal 6 karakter.' });
    }

    const existingUser = await User.findOne({ where: { email: normalizedEmail } });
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
      process.env.JWT_SECRET,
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
      process.env.JWT_SECRET,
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

    // Hanya role staff (admin, keuangan, & pimpinan) yang diizinkan
    if (!['admin', 'keuangan', 'pimpinan'].includes(user.role)) {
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
      process.env.JWT_SECRET,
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

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ message: 'Nama lengkap wajib diisi.' });
      }
      user.name = trimmedName;
    }
    if (phone !== undefined) {
      const trimmedPhone = String(phone).trim();
      if (!trimmedPhone) {
        return res.status(400).json({ message: 'Nomor telepon wajib diisi.' });
      }
      user.phone = trimmedPhone;
    }
    if (institutionName !== undefined) {
      user.institutionName = String(institutionName).trim();
    }

    await user.save();
    res.json({
      message: 'Profil berhasil diperbarui.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        institutionName: user.institutionName,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Gagal memperbarui profil.' });
  }
};

// Ganti Password Pengguna (Pengunjung / Semua Akun Terautentikasi)
exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: 'Kata sandi lama dan kata sandi baru wajib diisi.' });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'Kata sandi baru minimal 6 karakter.' });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Akun tidak ditemukan.' });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Kata sandi lama tidak sesuai.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Kata sandi berhasil diperbarui.' });
  } catch (err) {
    console.error('Change user password error:', err);
    res.status(500).json({ message: 'Gagal memperbarui kata sandi.' });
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
    if (Number(req.params.id) === Number(req.user.id)) {
      return res.status(400).json({ message: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });

    user.isActive = !user.isActive;
    await user.save();
    res.json({
      message: `Status pengguna berhasil diperbarui menjadi ${user.isActive ? 'Aktif' : 'Non-aktif'}.`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        institutionName: user.institutionName,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Gagal memperbarui status pengguna.' });
  }
};

// Create User Account (Pimpinan & Admin)
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, phone, institutionName, role } = req.body;
    const trimmedName = String(name || '').trim();
    const trimmedEmail = String(email || '').toLowerCase().trim();
    const validRoles = ['user', 'admin', 'keuangan', 'pimpinan'];
    const targetRole = validRoles.includes(role) ? role : 'user';

    if (!trimmedName || !trimmedEmail || !password) {
      return res.status(400).json({ message: 'Nama, email, dan kata sandi wajib diisi.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Kata sandi minimal 6 karakter.' });
    }

    const existing = await User.findOne({ where: { email: trimmedEmail } });
    if (existing) {
      return res.status(400).json({ message: 'Email sudah terdaftar. Gunakan email lain.' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const created = await User.create({
      name: trimmedName,
      email: trimmedEmail,
      password: hashedPassword,
      phone: String(phone || '').trim(),
      institutionName: String(institutionName || '').trim(),
      role: targetRole,
      isActive: true
    });

    res.status(201).json({
      message: `Akun "${created.name}" berhasil ditambahkan.`,
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        phone: created.phone,
        institutionName: created.institutionName,
        role: created.role,
        isActive: created.isActive
      }
    });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ message: 'Gagal menambahkan akun pengguna.' });
  }
};

// Update User Account (Pimpinan & Admin)
exports.updateUser = async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const user = await User.findByPk(targetId);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });

    const { name, phone, institutionName, role, password } = req.body;
    const validRoles = ['user', 'admin', 'keuangan', 'pimpinan'];

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) return res.status(400).json({ message: 'Nama lengkap wajib diisi.' });
      user.name = trimmedName;
    }
    if (phone !== undefined) user.phone = String(phone).trim();
    if (institutionName !== undefined) user.institutionName = String(institutionName).trim();

    if (role !== undefined && validRoles.includes(role)) {
      if (targetId === Number(req.user.id) && role !== user.role) {
        return res.status(400).json({ message: 'Anda tidak dapat mengubah role akun Anda sendiri.' });
      }
      user.role = role;
    }

    if (password && String(password).trim()) {
      if (String(password).length < 6) {
        return res.status(400).json({ message: 'Kata sandi baru minimal 6 karakter.' });
      }
      user.password = await bcrypt.hash(String(password), 10);
    }

    await user.save();
    res.json({
      message: `Akun "${user.name}" berhasil diperbarui.`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        institutionName: user.institutionName,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ message: 'Gagal memperbarui akun pengguna.' });
  }
};

// Delete User Account (Pimpinan & Admin)
exports.deleteUser = async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === Number(req.user.id)) {
      return res.status(400).json({ message: 'Anda tidak dapat menghapus akun Anda sendiri.' });
    }

    const user = await User.findByPk(targetId);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });

    const { Booking, Notification } = require('../models');
    // Pertahankan data historis booking untuk pelaporan, cukup lepas tautan userId
    await Booking.update({ userId: null }, { where: { userId: targetId } });
    await Notification.destroy({ where: { userId: targetId } });

    const deletedName = user.name;
    await user.destroy();

    res.json({ message: `Akun "${deletedName}" berhasil dihapus.` });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ message: 'Gagal menghapus akun pengguna.' });
  }
};
