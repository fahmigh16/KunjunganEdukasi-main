const fs = require('fs');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType
} = require('docx');

const pageBreak = () => new Paragraph({ children: [new TextRun({ text: '', break: 1 })] });

const heading = (text, level = HeadingLevel.TITLE) => new Paragraph({
  heading: level,
  children: [new TextRun({ text, bold: true, size: level === HeadingLevel.TITLE ? 32 : 24 })],
});

const para = (text, options = {}) => new Paragraph({
  alignment: options.align || AlignmentType.left,
  spacing: { after: 180 },
  children: [new TextRun({
    text,
    size: options.size || 22,
    bold: !!options.bold,
    italics: !!options.italic,
    color: options.color || '000000'
  })]
});

const bullet = (text) => new Paragraph({
  bullet: { level: 0 },
  spacing: { after: 120 },
  children: [new TextRun({ text, size: 22 })]
});

const tableRows = (headers, rows) => {
  const makeCell = (text, bold = false) => new TableCell({
    children: [new Paragraph({ children: [new TextRun({ text, bold, size: 20 })] })],
    shading: { fill: bold ? 'D9EAF7' : 'FFFFFF' },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' },
      left: { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' },
      right: { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' }
    }
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ children: headers.map((h) => makeCell(h, true)) }),
      ...rows.map((r) => new TableRow({ children: r.map((c) => makeCell(String(c ?? '')) ) }))
    ]
  });
};

const body = [
  heading('BAB IV', HeadingLevel.TITLE),
  heading('HASIL DAN PEMBAHASAN', HeadingLevel.TITLE),
  para('Sistem Informasi Kunjungan Edukasi berbasis web untuk Unit Pengelola Bisnis Polinela dikembangkan sebagai platform layanan digital yang mengintegrasikan informasi paket, proses reservasi, verifikasi pembayaran, pengelolaan data operasional, serta dashboard analitik untuk pimpinan. Sistem ini dibangun dengan arsitektur client-server berbasis web, di mana frontend menggunakan React dan Vite, backend menggunakan Node.js dan Express, serta data dikelola menggunakan SQLite dan Sequelize.'),
  para('Dalam implementasinya, tiga jenis pengguna utama terlibat, yaitu Pengunjung, Admin, dan Pimpinan. Pengunjung dapat melihat katalog paket dan kegiatan, melakukan registrasi dan login, serta mengajukan reservasi dan pembayaran. Admin berperan dalam review booking, pengelolaan paket, pengelolaan kegiatan, serta verifikasi bukti pembayaran. Pimpinan memperoleh akses untuk melihat ringkasan statistik dan performa layanan secara menyeluruh.'),
  pageBreak(),
  heading('4.1. Gambaran Umum Hasil Pengembangan Sistem', HeadingLevel.HEADING_1),
  para('Tujuan utama pengembangan sistem ini adalah mempermudah pengunjung memperoleh informasi tentang layanan kunjungan edukasi, membantu proses pemesanan secara online, serta mendukung pengelola dalam mengatur data reservasi dan kegiatan dengan lebih terstruktur. Pada sisi operasional, sistem memfasilitasi pengelolaan paket, kegiatan, jadwal, dan status pembayaran. Di sisi strategis, sistem juga menyediakan dashboard analitik bagi Pimpinan untuk mengevaluasi perkembangan layanan.'),
  para('Website yang dibuat mencakup fungsi utama seperti katalog paket, halaman kegiatan edukasi, proses registrasi dan login, booking wizard, halaman pembayaran, dashboard pengguna, dashboard Admin, serta dashboard Pimpinan. Sistem ini juga memiliki role-based access control yang membedakan hak akses berdasarkan peran pengguna. Peran Admin menjadi pusat pengelolaan operasional, sementara peran Pimpinan digunakan untuk monitoring dan evaluasi data.'),
  para('Alur kerja Pengunjung dimulai dari membuka halaman katalog, memilih paket dan kegiatan, kemudian memproses booking. Setelah booking disetujui, pengunjung melakukan pembayaran dan mengirim bukti pembayaran. Admin kemudian memeriksa bukti pembayaran dan menentukan apakah booking dapat dikonfirmasi. Sementara itu, Pimpinan memanfaatkan dashboard untuk melihat total kunjungan, jumlah peserta, total pemesanan, pendapatan terverifikasi, serta perkembangan kegiatan dan paket yang diminati.'),
  tableRows(
    ['Peran', 'Tanggung Jawab Utama'],
    [
      ['Pengunjung', 'Melihat informasi layanan, memilih paket, mengajukan reservasi, mengunggah bukti pembayaran, serta melihat status pemesanan.'],
      ['Admin', 'Mengelola paket, kegiatan, booking, verifikasi pembayaran, dan data operasional.'],
      ['Pimpinan', 'Melihat ringkasan statistik, grafik, rekapitulasi, dan laporan analitik dari seluruh kunjungan.']
    ]
  ),
  pageBreak(),
  heading('4.2. Hasil Perancangan Sistem', HeadingLevel.HEADING_1),
  heading('4.2.1. Hasil Perancangan UML', HeadingLevel.HEADING_2),
  para('Berdasarkan dokumen perancangan dan struktur source code yang tersedia, sistem memuat diagram use case, activity diagram, serta representasi model data yang sesuai dengan class dan relasi antar entitas. Diagram tersebut menggambarkan penggunaan sistem berdasarkan peran Pengunjung, Admin, dan Pimpinan.'),
  heading('a. Use Case Diagram', HeadingLevel.HEADING_3),
  para('Pengunjung dapat melakukan registrasi, login, melihat katalog, memilih paket dan kegiatan, membuat booking, mengunggah bukti pembayaran, serta melihat riwayat status. Admin dapat menilai booking, memverifikasi pembayaran, mengelola paket dan kegiatan, serta mengatur data operasional. Pimpinan dapat mengakses dashboard analitik dan laporan rekapitulasi.'),
  para('Use Case Diagram (representasi teks):', { bold: true }),
  new Paragraph({
    spacing: { after: 140 },
    children: [
      new TextRun({ text: 'Pengunjung --> [Registrasi dan Login]\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Pengunjung --> [Lihat Paket & Kegiatan]\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Pengunjung --> [Buat Reservasi]\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Pengunjung --> [Upload Bukti Pembayaran]\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Admin --> [Review Booking]\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Admin --> [Verifikasi Pembayaran]\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Pimpinan --> [Dashboard Statistik dan Laporan]\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Sistem --> [Database Booking, Payment, Paket, Kegiatan]', size: 20, font: 'Consolas' })
    ]
  }),
  heading('b. Activity Diagram', HeadingLevel.HEADING_3),
  para('Proses utama dalam sistem dimulai dari login pengguna, lalu dilanjutkan ke pembuatan booking. Setelah data booking diajukan, Admin melakukan review. Apabila booking disetujui, pengguna melanjutkan ke proses pembayaran. Setelah itu, Admin memeriksa bukti transfer dan menentukan status final. Pada sisi Pimpinan, data dari database dikumpulkan untuk menghasilkan dashboard dan rekapitulasi.'),
  new Paragraph({
    spacing: { after: 140 },
    children: [
      new TextRun({ text: '[Mulai]\n', size: 20, font: 'Consolas', bold: true }),
      new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   v\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Login / Registrasi\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   v\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Isi Form Booking -> Pilih Paket & 2 Kegiatan\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   v\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Admin Review -> {Disetujui / Revisi / Tolak}\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   +--> Revisi -> Ulangi\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   +--> Disetujui -> Upload Bukti Pembayaran\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   +--> Verifikasi Pembayaran -> Konfirmasi\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '   v\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: '[Selesai]', size: 20, font: 'Consolas', bold: true })
    ]
  }),
  heading('c. Class Diagram', HeadingLevel.HEADING_3),
  para('Struktur model pada backend menunjukkan terdapat entitas utama seperti User, Booking, Payment, EducationalPackage, Activity, BookingStatusHistory, Notification, dan AvailabilitySlot. Hubungan antar entitas dibangun melalui asosiasi Sequelize yang merepresentasikan relasi data.'),
  new Paragraph({
    spacing: { after: 140 },
    children: [
      new TextRun({ text: 'User ||--o{ Booking\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Booking ||--o{ BookingStatusHistory\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Booking ||--|| Payment\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'EducationalPackage ||--o{ Booking\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'Activity ||--o{ BookingActivity (representasi aktivitas)\n', size: 20, font: 'Consolas' }),
      new TextRun({ text: 'User ||--o{ Notification', size: 20, font: 'Consolas' })
    ]
  }),
  pageBreak(),
  heading('4.2.2. Hasil Perancangan Basis Data', HeadingLevel.HEADING_2),
  para('Basis data yang digunakan dalam proyek adalah basis data relasional dengan model utama berupa User, EducationPackage, Activity, Booking, Payment, PaymentSetting, AvailabilitySlot, BookingStatusHistory, dan Notification. Struktur ini mendukung proses reservasi, status pembayaran, dan rekapitulasi data untuk dashboard Pimpinan.'),
  tableRows(
    ['Tabel', 'Fungsi Utama', 'Catatan Penting'],
    [
      ['Users', 'Menyimpan data akun pengguna dan role.', 'Field role: user, admin, pimpinan.'],
      ['EducationalPackages', 'Menyimpan data paket edukasi.', 'Terdapat nama, harga, durasi, dan fasilitas.'],
      ['Activities', 'Menyimpan data kegiatan edukasi.', 'Setiap kegiatan dapat aktif / nonaktif / tersedia / tidak tersedia.'],
      ['Bookings', 'Menyimpan data reservasi dan status.', 'Memuat tanggal kunjungan, jumlah peserta, paket, dan kegiatan.'],
      ['Payments', 'Menyimpan bukti pembayaran dan status verifikasi.', 'Status meliputi SUBMITTED, VERIFIED, REJECTED.'],
      ['PaymentSettings', 'Menyimpan rekening tujuan pembayaran.', 'Digunakan untuk menampilkan rekening transfer kepada pengunjung.'],
      ['AvailabilitySlots', 'Menyimpan jadwal dan kapasitas.', 'Menunjang pengaturan ketersediaan jadwal kunjungan.'],
      ['BookingStatusHistory', 'Menyimpan riwayat perubahan status.', 'Digunakan untuk audit trail.']
    ]
  ),
  para('Hubungan antar tabel didasarkan pada primary key dan foreign key. Booking berhubungan dengan User sebagai pemilik reservasi, dengan EducationalPackage sebagai paket yang dipesan, dengan Payment sebagai data pembayaran, dan dengan BookingStatusHistory sebagai riwayat perubahan status. Hubungan ini menjadikan sistem dapat melacak proses reservasi secara utuh.'),
  pageBreak(),
  heading('4.2.3. Hasil Perancangan Antarmuka Pengguna (UI/UX)', HeadingLevel.HEADING_2),
  para('Desain antarmuka pada sistem dibuat agar sesuai dengan kebutuhan masing-masing pengguna. Pengunjung membutuhkan antarmuka yang sederhana, informatif, dan mudah dipahami. Admin membutuhkan tampilan yang fokus pada pengelolaan operasional dan validasi transaksi. Pimpinan membutuhkan dashboard yang ringkas dan kaya informasi analitik.'),
  bullet('Pengunjung: halaman beranda, katalog, login, register, booking wizard, pembayaran, dan dashboard pengguna.'),
  bullet('Admin: dashboard operasional, pengelolaan paket, pengelolaan kegiatan, pengelolaan booking, dan verifikasi pembayaran.'),
  bullet('Pimpinan: dashboard ringkasan, grafik analitik, filter periode, dan tabel rekapitulasi.'),
  para('Secara umum, pendekatan UI/UX yang diterapkan mengutamakan kemudahan navigasi, konsistensi layout, serta visibilitas informasi yang dibutuhkan oleh masing-masing peran.'),
  pageBreak(),
  heading('4.3. Hasil Implementasi Sistem', HeadingLevel.HEADING_1),
  heading('4.3.1. Halaman Pengunjung', HeadingLevel.HEADING_2),
  para('Pada sisi Pengunjung, website yang dibuat telah mengimplementasikan alur layanan dari informasi hingga pembayaran. Halaman utama dibuat untuk menampilkan profil layanan, katalog paket, serta akses ke proses login dan reservasi.'),
  bullet('Halaman Beranda: menampilkan informasi layanan dan akses menu utama.'),
  bullet('Halaman Katalog: menampilkan paket kunjungan, harga, serta fasilitas yang tersedia.'),
  bullet('Halaman Login dan Registrasi: digunakan untuk autentikasi pengguna dan akses ke dashboard.'),
  bullet('Halaman Booking Wizard: menampilkan beberapa tahap proses reservasi.'),
  bullet('Halaman Pembayaran: menampilkan rekening tujuan dan form unggah bukti transfer.'),
  bullet('Halaman Riwayat Booking: menampilkan status reservasi dan riwayat pembayaran.'),
  para('Sistem menampilkan status pemesanan secara bertahap, mulai dari menunggu review, disetujui, menunggu pembayaran, menunggu verifikasi, sampai terkonfirmasi. Hal ini membantu pengunjung memahami proses yang sedang berlangsung dan tindakan yang perlu dilakukan.'),
  pageBreak(),
  heading('4.3.2. Halaman Pengelola (Admin)', HeadingLevel.HEADING_2),
  para('Halaman Admin berfungsi untuk memastikan proses operasional berjalan dengan baik. Admin dapat melihat dashboard operasional, mengelola paket dan kegiatan, membaca daftar reservasi, serta memverifikasi bukti pembayaran. Fitur utama yang terdapat pada dashboard Admin mencakup ringkasan booking, tombol tindakan approve/reject, dan pemantauan status pembayaran.'),
  bullet('Dashboard Admin: menampilkan ringkasan jumlah booking dan status aktif.'),
  bullet('Pengelolaan Paket: menambah, memperbarui, dan mengatur status paket.'),
  bullet('Pengelolaan Kegiatan: mengatur nama, kategori, status aktif, dan ketersediaan kegiatan.'),
  bullet('Pengelolaan Reservasi: meninjau data booking dan memilih keputusan review.'),
  bullet('Verifikasi Pembayaran: menilai bukti transfer dan mengubah status booking menjadi confirmed.'),
  para('Ketersediaan kegiatan menjadi elemen penting karena sistem menolak pilihan kegiatan yang nonaktif atau tidak tersedia. Dengan demikian, data yang dipilih oleh pengunjung tetap sesuai dengan kondisi operasional yang berlaku.'),
  pageBreak(),
  heading('4.3.3. Halaman Pimpinan', HeadingLevel.HEADING_2),
  para('Role Pimpinan merupakan pengembangan tambahan yang memberikan kemampuan untuk memantau performa layanan secara strategis. Dashboard Pimpinan menampilkan ringkasan total kunjungan, total peserta, total pemesanan, dan pendapatan terverifikasi. Selain itu, tersedia grafik kegiatan paling diminati dan kurang diminati, grafik jenjang pendidikan, grafik periode kunjungan, grafik paket, grafik status pemesanan, grafik pendapatan, dan tabel rekapitulasi.'),
  bullet('Ringkasan Statistik: jumlah kunjungan, jumlah peserta, jumlah booking, pendapatan terverifikasi.'),
  bullet('Grafik Kegiatan: menunjukkan minat pengunjung terhadap kegiatan tertentu.'),
  bullet('Grafik Jenjang Pendidikan: membandingkan kunjungan menurut jenjang sekolah.'),
  bullet('Grafik Periode: melihat tren kunjungan harian, mingguan, bulanan, tahunan, atau custom range.'),
  bullet('Tabel Rekapitulasi: menampilkan daftar booking lengkap dengan filter, pencarian, pengurutan, dan paginasi.'),
  bullet('Ekspor Laporan: data dapat diekspor dalam format CSV yang kompatibel dengan Excel.'),
  para('Fitur ini memperkuat fungsi sistem sebagai perangkat pengelolaan data dan evaluasi strategi layanan, bukan hanya sebagai alat transaksi pemesanan.'),
  pageBreak(),
  heading('4.4. Hasil Pengujian Sistem', HeadingLevel.HEADING_1),
  heading('4.4.1. Metode Pengujian Sistem', HeadingLevel.HEADING_2),
  para('Metode pengujian yang paling sesuai untuk sistem ini adalah black box testing. Pengujian dilakukan dengan fokus pada masukan, proses, dan keluaran yang diharapkan dari fungsi utama sistem. Pengguna melakukan tindakan tertentu pada halaman website dan memeriksa apakah hasil yang muncul sesuai dengan kebutuhan fungsional yang diharapkan.'),
  para('Fokus utama pengujian mencakup autentikasi, reservasi, pembayaran, verifikasi pembayaran, dashboard pengguna, dashboard Admin, dan dashboard Pimpinan. Berdasarkan keadaan proyek, pengujian yang disajikan dalam laporan dapat dilengkapi dengan data aktual jika penulis memiliki hasil uji yang sudah dilakukan secara terstruktur.'),
  tableRows(
    ['No.', 'Fitur yang Diuji', 'Skenario Uji', 'Hasil yang Diharapkan', 'Kesimpulan'],
    [
      ['1', 'Registrasi pengguna', 'Input data valid', 'Akun dibuat dan login berhasil', '[Lengkapi hasil uji aktual]'],
      ['2', 'Login pengguna', 'Masuk dengan kredensial valid', 'Dashboard tampil sesuai role', '[Lengkapi hasil uji aktual]'],
      ['3', 'Pembuatan booking', 'Input data lengkap dan pilih 2 kegiatan', 'Booking berhasil dibuat', '[Lengkapi hasil uji aktual]'],
      ['4', 'Pembayaran', 'Upload bukti transfer', 'Status menjadi payment submitted', '[Lengkapi hasil uji aktual]'],
      ['5', 'Verifikasi Admin', 'Admin mengonfirmasi bukti pembayaran', 'Booking berubah jadi confirmed', '[Lengkapi hasil uji aktual]'],
      ['6', 'Dashboard Pimpinan', 'Buka dashboard', 'Tampilan statistik dan grafik muncul', '[Lengkapi hasil uji aktual]']
    ]
  ),
  pageBreak(),
  heading('4.5. Pembahasan', HeadingLevel.HEADING_1),
  heading('4.5.1. Pembahasan Hasil Pengembangan Sistem', HeadingLevel.HEADING_2),
  para('Pengembangan sistem ini menunjukkan bahwa website telah berhasil mengintegrasikan kebutuhan informasi layanan, reservasi, pembayaran, dan monitoring analitik dalam satu platform. Dari sisi fungsional, sistem memiliki kemampuan untuk mengelola data pemesanan sampai tahap verifikasi serta memunculkan informasi statistik untuk Pimpinan.'),
  para('Penerapan autentikasi dan pembagian role memudahkan sistem membedakan hak akses. Pengunjung mengakses fungsi layanan umum dan reservasi, Admin memelihara data operasional, serta Pimpinan memantau performa layanan melalui dashboard analitik. Keseimbangan fungsi ini membuat sistem tidak hanya membantu transaksi, tetapi juga mendukung pengambilan keputusan.'),
  heading('4.5.2. Pembahasan Fitur Pengunjung', HeadingLevel.HEADING_2),
  para('Fitur pengguna memungkinkan pengunjung memperoleh informasi secara cepat, memilih paket, menentukan kegiatan, dan mengajukan reservasi. Keberadaan form booking yang terstruktur membantu mengurangi kesalahan input dan memastikan data yang dikirim sesuai kebutuhan operasional. Pada tahap pembayaran, pengunjung juga dapat mengunggah bukti transfer dan memantau status dokumen yang telah dikirimkan.'),
  heading('4.5.3. Pembahasan Fitur Pengelola (Admin)', HeadingLevel.HEADING_2),
  para('Admin memiliki peran penting dalam menjaga kelancaran operasional. Melalui dashboard, Admin dapat menilai booking, memutuskan persetujuan atau penolakan, serta mengecek bukti pembayaran. Dengan mekanisme status dan audit trail, Admin dapat memonitor perubahan data secara lebih rapih dan konsisten.'),
  heading('4.5.4. Pembahasan Dashboard Pimpinan', HeadingLevel.HEADING_2),
  para('Dashboard Pimpinan berfungsi sebagai alat evaluasi dan monitoring layanan. Melalui ringkasan indikator dan grafik, pimpinan dapat memantau perkembangan jumlah kunjungan, jumlah peserta, status booking, hingga pendapatan yang telah diverifikasi. Informasi ini menjadi bahan evaluasi untuk menentukan apakah kegiatan yang ditawarkan sesuai dengan minat pengunjung dan kebutuhan operasional.'),
  heading('4.5.5. Kesesuaian Hasil dengan Tujuan Penelitian', HeadingLevel.HEADING_2),
  para('Hasil implementasi sistem menunjukkan kesesuaian yang cukup tinggi dengan tujuan awal, yaitu memudahkan pengunjung dalam memperoleh informasi dan melakukan pemesanan, serta membantu pengelola dalam mengatur data reservasi dan jadwal kunjungan. Penambahan role Pimpinan memperluas fungsi sistem ke arah evaluasi strategis yang relevan untuk unit pengelola.'),
  heading('4.5.6. Kendala dan Solusi Pengembangan Sistem', HeadingLevel.HEADING_2),
  para('Pada struktur proyek yang tersedia, kendala yang paling umum adalah kebutuhan validasi data dan pengelolaan akses antarrole. Oleh karena itu, solusi yang diterapkan adalah validasi backend, penggunaan middleware autentikasi, serta pembatasan role pada route sistem. Langkah ini menjaga integritas data dan meminimalkan kesalahan akses maupun error saat proses booking dan pembayaran.'),
  pageBreak(),
  heading('Kesimpulan', HeadingLevel.HEADING_1),
  para('Sistem Informasi Kunjungan Edukasi berbasis web yang dikembangkan telah berhasil mewujudkan layanan reservasi digital untuk POLINELA. Sistem ini tidak hanya memudahkan pengunjung dalam mencari informasi dan mengajukan kunjungan, tetapi juga memberikan dukungan operasional yang kuat bagi Admin dan alat evaluasi bagi Pimpinan. Dengan pengelolaan data yang terdokumentasi, status yang terstruktur, serta dashboard yang informatif, sistem ini sesuai dengan kebutuhan digitalisasi layanan kunjungan edukasi pada unit pengelola.'),
  pageBreak(),
  heading('Lampiran: Diagram UML Ringkas', HeadingLevel.HEADING_1),
  para('Diagram UML berikut menggambarkan hubungan inti dalam sistem secara ringkas:'),
  new Paragraph({
    spacing: { after: 160 },
    children: [
      new TextRun({ text: 'Use Case\n', size: 24, bold: true, font: 'Calibri' }),
      new TextRun({ text: 'Pengunjung -> [Login/Register]\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'Pengunjung -> [Lihat Katalog dan Kegiatan]\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'Pengunjung -> [Buat Booking]\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'Admin -> [Review Booking dan Pembayaran]\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'Pimpinan -> [Dashboard Statistika]\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'Sistem -> [Database dan Laporan]', size: 22, font: 'Consolas' })
    ]
  }),
  new Paragraph({
    spacing: { after: 160 },
    children: [
      new TextRun({ text: 'Class Relationship\n', size: 24, bold: true, font: 'Calibri' }),
      new TextRun({ text: 'User ||--o{ Booking\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'Booking ||--o{ BookingStatusHistory\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'Booking ||--|| Payment\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'EducationalPackage ||--o{ Booking\n', size: 22, font: 'Consolas' }),
      new TextRun({ text: 'Activity ||--o{ Booking', size: 22, font: 'Consolas' })
    ]
  })
];

const doc = new Document({
  sections: [{
    properties: {},
    children: body
  }]
});

const outputPath = 'D:\\SEMPROOO\\KunjunganEdukasi-main\\BAB_IV_HASIL_DAN_PEMBAHASAN.docx';
Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(outputPath, buffer);
  console.log('DOCX created:', outputPath);
}).catch((err) => {
  console.error('Failed to create DOCX:', err);
  process.exit(1);
});
