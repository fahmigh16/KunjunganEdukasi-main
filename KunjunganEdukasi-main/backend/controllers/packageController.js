const { EducationalPackage } = require('../models');

exports.getAll = async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const where = includeInactive ? {} : { isActive: true };
    const packages = await EducationalPackage.findAll({
      where,
      order: [['isActive', 'DESC'], ['id', 'ASC']]
    });
    res.json(packages);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil data paket.' });
  }
};

exports.getOne = async (req, res) => {
  try {
    const pkg = await EducationalPackage.findByPk(req.params.id);
    if (!pkg) return res.status(404).json({ message: 'Paket tidak ditemukan.' });
    res.json(pkg);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil detail paket.' });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      name,
      category,
      shortDescription,
      description,
      duration,
      price,
      minParticipants,
      maxParticipants,
      visitCount,
      facilities,
      isActive
    } = req.body;

    const trimmedName = String(name || '').trim();
    if (!trimmedName) {
      return res.status(400).json({ message: 'Nama paket wajib diisi.' });
    }

    const parsedPrice = Number(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({ message: 'Tarif paket tidak valid.' });
    }

    const baseSlug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'paket';
    const existingSlug = await EducationalPackage.findOne({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const pkg = await EducationalPackage.create({
      name: trimmedName,
      slug,
      category: category || 'Paket Edukasi',
      shortDescription: shortDescription || '',
      description: description || shortDescription || '',
      duration: duration || '180 Menit',
      price: parsedPrice,
      minParticipants: parseInt(minParticipants, 10) || 20,
      maxParticipants: parseInt(maxParticipants, 10) || 200,
      visitCount: parseInt(visitCount, 10) || 2,
      facilities: facilities || '',
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });

    res.status(201).json({ message: `Paket "${pkg.name}" berhasil ditambahkan.`, pkg });
  } catch (err) {
    console.error('Create package error:', err);
    res.status(500).json({ message: 'Gagal menambah paket.' });
  }
};

exports.update = async (req, res) => {
  try {
    const pkg = await EducationalPackage.findByPk(req.params.id);
    if (!pkg) return res.status(404).json({ message: 'Paket tidak ditemukan.' });

    const { name, category, shortDescription, description, duration, price, minParticipants, maxParticipants, visitCount, facilities, isActive } = req.body;

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ message: 'Nama paket wajib diisi.' });
      }
      pkg.name = trimmedName;
    }
    if (category !== undefined) pkg.category = category;
    if (shortDescription !== undefined) pkg.shortDescription = shortDescription;
    if (description !== undefined) pkg.description = description;
    if (duration !== undefined) pkg.duration = duration;
    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ message: 'Tarif paket tidak valid.' });
      }
      pkg.price = parsedPrice;
    }
    if (minParticipants !== undefined) pkg.minParticipants = parseInt(minParticipants, 10) || 20;
    if (maxParticipants !== undefined) pkg.maxParticipants = parseInt(maxParticipants, 10) || 200;
    if (visitCount !== undefined) pkg.visitCount = parseInt(visitCount, 10) || 2;
    if (facilities !== undefined) pkg.facilities = facilities;
    if (isActive !== undefined) pkg.isActive = Boolean(isActive);

    await pkg.save();
    res.json({ message: `Paket "${pkg.name}" berhasil diperbarui.`, pkg });
  } catch (err) {
    console.error('Update package error:', err);
    res.status(500).json({ message: 'Gagal memperbarui paket.' });
  }
};

exports.toggleStatus = async (req, res) => {
  try {
    const pkg = await EducationalPackage.findByPk(req.params.id);
    if (!pkg) return res.status(404).json({ message: 'Paket tidak ditemukan.' });

    pkg.isActive = !pkg.isActive;
    await pkg.save();
    res.json({
      message: `Paket "${pkg.name}" berhasil ${pkg.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`,
      pkg
    });
  } catch (err) {
    console.error('Toggle package error:', err);
    res.status(500).json({ message: 'Gagal mengubah status paket.' });
  }
};
