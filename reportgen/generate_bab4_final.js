const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType } = require('docx');

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 180 }, children: [new TextRun({ text, bold: true, size: 30 })] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 220, after: 140 }, children: [new TextRun({ text, bold: true, size: 26 })] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 180, after: 120 }, children: [new TextRun({ text, bold: true, size: 24 })] });
const para = (text, opts = {}) => new Paragraph({
  alignment: opts.align || AlignmentType.left,
  indent: opts.indent ? { left: 720 } : undefined,
  spacing: { before: opts.before || 0, after: opts.after || 140 },
  children: [new TextRun({ text, size: opts.size || 22, bold: !!opts.bold, italics: !!opts.italic, color: opts.color || '000000' })]
});
const bullet = (text) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 100 }, children: [new TextRun({ text, size: 22 })] });
const pageBreak = () => new Paragraph({ children: [new TextRun({ text: '', break: 1 })] });
const makeCell = (text, bold = false) => new TableCell({
  children: [new Paragraph({ children: [new TextRun({ text: text || '', bold, size: 19 })] })],
  shading: { fill: bold ? 'D9EAF7' : 'FFFFFF' },
  borders: {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' }
  }
});
const table = (headers, rows) => new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: [
    new TableRow({ children: headers.map((h) => makeCell(h, true)) }),
    ...rows.map((r) => new TableRow({ children: r.map((c) => makeCell(String(c ?? ''))) }))
  ]
});

const content = [
  new Paragraph({ alignment: AlignmentType.center, spacing: { after: 200 }, children: [new TextRun({ text: 'BAB IV', bold: true, size: 34 }), new TextRun({ text: '\nHASIL DAN PEMBAHASAN', bold: true, size: 28 })] }),
  h1('4.1. Gambaran Umum Hasil Pengembangan Sistem'),
  para('Sistem Informasi Kunjungan Edukasi berbasis web yang dikembangkan pada Unit Pengelola Bisnis Politeknik Negeri Lampung (POLINELA) merupakan solusi digital untuk mempermudah penyampaian informasi layanan kunjungan edukasi, pengelolaan reservasi, serta pemantauan data operasional. Berdasarkan hasil pemeriksaan terhadap proyek, sistem dirancang dengan pendekatan client-server yang terpisah antara frontend dan backend. Frontend dikembangkan dengan React dan Vite, sedangkan backend dibangun dengan Node.js dan Express. Data disimpan dalam SQLite pada lingkungan pengembangan, dengan Sequelize sebagai ORM.'),
  para('Tujuan utama pengembangan sistem ini adalah untuk mempermudah pengunjung memperoleh informasi mengenai paket edukasi, memilih kegiatan, melakukan reservasi, serta mengikuti proses pembayaran dan status pemesanan. Di sisi lain, sistem juga bertujuan membantu pengelola atau Admin dalam mengelola data booking, paket, kegiatan, serta memverifikasi pembayaran. Perkembangan lebih lanjut dari kebutuhan awal proposal adalah penambahan role Pimpinan yang memiliki akses khusus untuk melihat rekapitulasi dan statistik seluruh aktivitas kunjungan.'),
  para('Secara umum, website yang dibangun memiliki beberapa fungsi utama, yaitu: (1) menyediakan informasi layanan kunjungan edukasi dan katalog paket; (2) memfasilitasi pengunjung untuk melakukan registrasi dan login; (3) mengelola proses pemesanan melalui wizard reservasi yang terstruktur; (4) memungkinkan pengguna mengunggah bukti pembayaran dan meninjau status pemesanan; (5) menyediakan dashboard operasional untuk Admin; dan (6) menyediakan dashboard analitik untuk Pimpinan.'),
  table(['Peran','Tanggung Jawab Utama'],[
    ['Pengunjung','Melihat informasi layanan, memilih paket, mengajukan reservasi, mengunggah bukti pembayaran, serta melihat status pemesanan.'],
    ['Admin','Mengelola paket, kegiatan, booking, verifikasi pembayaran, dan data operasional.'],
    ['Pimpinan','Melihat ringkasan statistik, grafik, rekapitulasi, dan laporan analitik dari seluruh kunjungan.']
  ]),
  para('Alur kerja pengunjung dimulai dari melihat katalog paket dan kegiatan, melakukan registrasi atau login, lalu mengisi formulir reservasi. Setelah data diajukan, Admin akan meninjau kelengkapan dan status booking. Jika booking disetujui, pengunjung dapat melanjutkan ke tahapan pembayaran dan upload bukti transfer. Setelah bukti diverifikasi oleh Admin, status booking berubah menjadi terkonfirmasi. Sedangkan alur kerja Admin berfokus pada pengelolaan reservasi, verifikasi pembayaran, pengaturan data master, serta pemantauan status operasional. Pimpinan kemudian menggunakan informasi yang tersaji pada dashboard untuk melihat perkembangan layanan dan melakukan evaluasi terhadap aktivitas kunjungan.'),
  para('Penyusunan modul Pimpinan menjadi bagian penting dari hasil pengembangan sistem. Meskipun role ini tidak menjadi bagian dari kebutuhan awal proposal secara eksplisit, penambahan tersebut muncul sebagai kebutuhan evaluasi manajerial dan analitik. Fitur dashboard Pimpinan yang tersedia dalam proyek mencakup ringkasan data, grafik kegiatan, grafik berdasarkan jenjang pendidikan, tren kunjungan, paket yang dominan dipilih, status pemesanan, pendapatan terverifikasi, serta tabel rekapitulasi. Dengan demikian, hasil pengembangan ini tidak hanya berfungsi sebagai sistem transaksi, tetapi juga sebagai sistem informasi strategis bagi pimpinan unit pengelola.'),

  h1('4.2. Hasil Perancangan Sistem'),
  h2('4.2.1. Hasil Perancangan UML'),
  para('Berdasarkan dokumen perancangan yang terdapat pada proyek serta struktur aplikasi yang dibuat, rancangan UML pada prinsipnya mengikuti kebutuhan fungsional sistem. Pada dokumen rancangan, diagram use case dan activity diagram dirancang untuk menggambarkan perilaku sistem berdasarkan peran pengunjung, Admin, dan Pimpinan. Dalam implementasinya, struktur kode backend dan frontend menunjukkan bahwa rancangan tersebut sesuai dengan model aplikasi yang dibangun.'),
  h3('a. Use Case Diagram'),
  para('Use case diagram menggambarkan interaksi aktor dengan sistem secara umum. Terdapat tiga aktor utama, yaitu Pengunjung, Admin, dan Pimpinan. Pengunjung memiliki akses untuk melihat katalog paket dan kegiatan, melakukan registrasi dan login, mengajukan reservasi, mengunggah bukti pembayaran, serta meninjau riwayat pemesanan. Admin memiliki akses untuk mengelola data paket, mengelola kegiatan, meninjau reservasi, memverifikasi pembayaran, serta mengatur operasional layanan. Pimpinan memiliki akses khusus untuk melihat dashboard analitik, rekapitulasi, serta data statistik dari seluruh kunjungan.'),
  para('Diagram use case dalam bentuk representasi teks berikut menggambarkan hubungan aktor utama dengan fungsi sistem:'),
  new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: 'Pengunjung --> [Registrasi dan Login]\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Pengunjung --> [Lihat Paket & Kegiatan]\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Pengunjung --> [Buat Reservasi]\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Pengunjung --> [Upload Bukti Pembayaran]\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Admin --> [Review Booking]\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Admin --> [Verifikasi Pembayaran]\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Pimpinan --> [Dashboard Statistik dan Laporan]\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Sistem --> [Database Booking, Payment, Paket, Kegiatan]', size: 20, font: 'Consolas' })]}),
  h3('b. Activity Diagram'),
  para('Activity diagram dibuat untuk menggambarkan alur utama dari beberapa proses penting dalam sistem, yaitu registrasi dan login, reservasi kunjungan, pembayaran dan verifikasi, pengelolaan kegiatan oleh Admin, serta akses Pimpinan terhadap dashboard analitik. Berdasarkan source code, proses kegiatan dilakukan secara berurutan dan logis. Pengunjung harus login terlebih dahulu sebelum melakukan reservasi. Data reservasi kemudian diperiksa oleh Admin. Jika status booking disetujui, pengguna mengunggah bukti pembayaran. Setelah verifikasi oleh Admin, status booking dicatat dan berubah menjadi terkonfirmasi.'),
  new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: '[Mulai]\n', size: 20, font: 'Consolas', bold: true }), new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   v\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Login / Registrasi\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   v\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Isi Form Booking -> Pilih Paket & 2 Kegiatan\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   v\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Admin Review -> {Disetujui / Revisi / Tolak}\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   +--> Revisi -> Ulangi\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   +--> Disetujui -> Upload Bukti Pembayaran\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   +--> Verifikasi Pembayaran -> Konfirmasi\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   |\n', size: 20, font: 'Consolas' }), new TextRun({ text: '   v\n', size: 20, font: 'Consolas' }), new TextRun({ text: '[Selesai]', size: 20, font: 'Consolas', bold: true })]}),
  h3('c. Class Diagram'),
  para('Class diagram pada proyek tidak selalu tersedia dalam bentuk artefak diagram yang berdiri sendiri di dalam file kode, namun struktur model yang dibangun pada backend menggunakan Sequelize menunjukkan entitas utama sistem. Entitas tersebut meliputi User, Booking, Payment, EducationalPackage, Activity, Notification, BookingStatusHistory, AvailabilitySlot, dan PaymentSetting. Relasi antar entitas ini dapat dipahami melalui asosiasi yang dibuat di model.'),
  new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: 'User ||--o{ Booking\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Booking ||--o{ BookingStatusHistory\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Booking ||--|| Payment\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'EducationalPackage ||--o{ Booking\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'Activity ||--o{ BookingActivity (representasi aktivitas)\n', size: 20, font: 'Consolas' }), new TextRun({ text: 'User ||--o{ Notification', size: 20, font: 'Consolas' })]}),
  h2('4.2.2. Hasil Perancangan Basis Data'),
  para('Perancangan basis data dalam proyek mengikuti model relasional yang sesuai dengan kebutuhan sistem reservasi kunjungan edukasi. Struktur data utama yang ada dalam backend dapat diamati pada folder models serta database SQLite. Berdasarkan hasil pemeriksaan, terdapat beberapa tabel utama yang berperan penting dalam operasional sistem, yaitu Users, EducationalPackages, Activities, Bookings, Payments, PaymentSettings, AvailabilitySlots, Notifications, dan BookingStatusHistory.'),
  table(['Tabel','Fungsi Utama','Catatan Penting'],[
    ['Users','Menyimpan data akun pengguna dan role.','Field role: user, admin, pimpinan.'],
    ['EducationalPackages','Menyimpan data paket edukasi.','Terdapat nama, harga, durasi, dan fasilitas.'],
    ['Activities','Menyimpan data kegiatan edukasi.','Setiap kegiatan dapat aktif/nonaktif serta tersedia/tidak tersedia.'],
    ['Bookings','Menyimpan data reservasi dan status.','Memuat tanggal kunjungan, jumlah peserta, paket, dan kegiatan.'],
    ['Payments','Menyimpan bukti pembayaran dan status verifikasi.','Status meliputi SUBMITTED, VERIFIED, REJECTED.'],
    ['PaymentSettings','Menyimpan rekening tujuan pembayaran.','Digunakan untuk menampilkan rekening transfer kepada pengunjung.'],
    ['AvailabilitySlots','Menyimpan jadwal dan kapasitas.','Menunjang pengaturan ketersediaan jadwal kunjungan.'],
    ['Notifications','Menyimpan notifikasi untuk pengguna.','Digunakan untuk informasi status booking dan pembayaran.'],
    ['BookingStatusHistory','Menyimpan riwayat perubahan status.','Digunakan untuk audit trail.']
  ]),
  para('Hubungan antar tabel dibangun melalui kunci utama dan kunci asing. Booking berelasi dengan User sebagai pemilik reservasi, dengan EducationalPackage sebagai paket yang dipesan, dengan Payment sebagai data pembayaran, dan dengan BookingStatusHistory sebagai riwayat perubahan status. Hubungan ini menjadikan data reservasi, pembayaran, dan status dapat dipantau secara terpadu untuk keperluan operasional dan evaluasi.'),
  h2('4.2.3. Hasil Perancangan Antarmuka Pengguna (UI/UX)'),
  para('Rancangan antarmuka pengguna pada sistem disesuaikan dengan kebutuhan masing-masing peran. Pengunjung membutuhkan tampilan yang sederhana, informatif, dan mudah dipahami. Frontend dibuat menggunakan React dengan pendekatan SPA, sehingga navigasi antar halaman dapat dilakukan secara cepat tanpa reload penuh. Halaman beranda menampilkan informasi umum, katalog paket, dan navigasi utama. Pengunjung dapat memilih paket sesuai kebutuhan sekolah atau instansi.'),
  bullet('Pengunjung: halaman beranda, katalog, login, register, booking wizard, pembayaran, dashboard pengguna, riwayat booking, dan detail booking.'),
  bullet('Admin: dashboard operasional, pengelolaan paket, pengelolaan kegiatan, pengelolaan booking, verifikasi pembayaran, serta pengaturan rekening. '),
  bullet('Pimpinan: dashboard ringkasan, grafik analitik, filter periode, dan tabel rekapitulasi.'),
  para('Secara umum, prinsip UI/UX yang diterapkan adalah kesederhanaan, konsistensi, dan fokus pada kebutuhan pengguna. Pengunjung dapat mengikuti alur reservasi dengan jelas, Admin dapat mengelola data secara efisien, sementara Pimpinan mendapatkan informasi strategis dalam format yang mudah dibaca.'),

  h1('4.3. Hasil Implementasi Sistem'),
  h2('4.3.1. Halaman Pengunjung'),
  para('Pada sisi pengunjung, sistem menyediakan beberapa halaman utama yang berfungsi sebagai titik masuk layanan. Halaman-halaman tersebut mencakup Beranda, Katalog Paket, Login, Registrasi, Dashboard Pengunjung, Form Reservasi, Halaman Pembayaran, serta detail booking. Hasil implementasi menunjukkan bahwa alur penggunaan pengunjung dapat dijalankan secara terstruktur mulai dari pendaftaran hingga pembayaran.'),
  bullet('Halaman Beranda: menampilkan informasi umum layanan kunjungan edukasi serta akses ke menu utama sistem.'),
  bullet('Halaman Katalog Paket: menampilkan daftar paket edukasi dengan deskripsi, durasi, fasilitas, dan harga.'),
  bullet('Halaman Kegiatan Edukasi: menampilkan aktivitas yang tersedia dan dipilih dalam proses booking.'),
  bullet('Halaman Registrasi dan Login: digunakan untuk autentikasi pengguna dan akses ke dashboard.'),
  bullet('Halaman Pemesanan: memuat beberapa tahap proses booking dan validasi otomatis.'),
  bullet('Halaman Pembayaran: menampilkan rekening tujuan dan form unggah bukti transfer.'),
  bullet('Halaman Riwayat dan Status Pemesanan: menampilkan status reservasi dan riwayat pembayaran.'),
  para('Pada implementasi yang terdapat dalam proyek, halaman beranda, katalog, booking wizard, dan pembayaran merupakan bagian paling jelas yang dapat diakses. Setiap halaman dibangun sesuai fungsi dan proses penggunaannya. Sistem juga mengatur validasi pada backend agar pengunjung hanya dapat memilih kegiatan yang tersedia dan paket yang valid.'),
  para('[GAMBAR 4.1 TAMPILAN HALAMAN BERANDA]'),
  para('Keterangan: Halaman beranda menampilkan informasi umum layanan kunjungan edukasi serta akses ke menu utama sistem.'),
  para('[GAMBAR 4.2 TAMPILAN HALAMAN KATALOG PAKET]'),
  para('Keterangan: Halaman katalog menampilkan paket kunjungan yang tersedia beserta rincian harga, durasi, dan fasilitas.'),
  para('[GAMBAR 4.3 TAMPILAN HALAMAN PEMESANAN]'),
  para('Keterangan: Halaman pendaftaran reservasi memuat alur booking dan validasi masukan yang diperlukan.'),
  para('[GAMBAR 4.4 TAMPILAN HALAMAN PEMBAYARAN]'),
  para('Keterangan: Halaman pembayaran menampilkan rekening tujuan dan proses pengunggahan bukti transfer.'),

  h2('4.3.2. Halaman Pengelola (Admin)'),
  para('Dashboard Admin merupakan bagian penting dalam pengelolaan operasional sistem. Berdasarkan hasil pemeriksaan source code, Admin dapat melakukan pengelolaan paket, kegiatan edukasi, reservasi, pembayaran, dan data pengguna. Fitur utama yang terdapat pada halaman Admin antara lain:'),
  bullet('Dashboard Admin: menampilkan ringkasan jumlah booking, status pembayaran, dan data operasional utama.'),
  bullet('Pengelolaan Paket Kunjungan: menambah, memperbarui, dan mengatur status paket.'),
  bullet('Pengelolaan Kegiatan Edukasi: mengelola data kegiatan, status aktif, dan ketersediaan.'),
  bullet('Pengelolaan Data Pemesanan: meninjau daftar booking berdasarkan status dan kata kunci pencarian.'),
  bullet('Verifikasi Pembayaran: mengonfirmasi atau menolak bukti transfer yang diunggah pengunjung.'),
  bullet('Pengelolaan Data Pengunjung: melihat daftar pengguna aktif serta status akun.'),
  para('Ketersediaan kegiatan menjadi elemen penting karena sistem menolak pilihan kegiatan yang nonaktif atau tidak tersedia. Dengan demikian, data yang dipilih oleh pengunjung tetap sesuai dengan kondisi operasional yang berlaku. Jika terdapat status aktif dan nonaktif pada kegiatan, status tersebut dapat memengaruhi pilihan kegiatan dalam reservasi karena sistem melakukan validasi di backend agar tidak ada kegiatan yang tertutup terpilih.'),
  para('[GAMBAR 4.5 TAMPILAN DASHBOARD ADMIN]'),
  para('Keterangan: Dashboard Admin menampilkan ringkasan operasional, daftar booking, dan status proses reservasi.'),

  h2('4.3.3. Halaman Pimpinan'),
  para('Halaman Pimpinan merupakan pengembangan tambahan yang menandai perluasan fungsi sistem dari kebutuhan awal proposal. Secara umum, dashboard Pimpinan menyediakan akses khusus untuk melihat rekapitulasi dan statistik operasional kunjungan edukasi.'),
  h3('a. Dashboard Pimpinan'),
  para('Dashboard Pimpinan menampilkan ringkasan indikator utama yang diambil dari data booking dan pembayaran. Terdapat kartu ringkasan yang menunjukkan total kunjungan, total peserta, total pemesanan, dan pendapatan yang berasal dari pembayaran yang telah diverifikasi. Dashboard ini disusun agar Pimpinan dapat menilai tingkat aktivitas layanan dalam satu tampilan yang ringkas.'),
  h3('b. Ringkasan Statistik Kunjungan'),
  para('Ringkasan statistik yang ditampilkan mencakup jumlah kunjungan, jumlah peserta, total pemesanan, dan pendapatan terverifikasi. Data tersebut dihitung berdasarkan hasil pemrosesan data booking dalam periode yang dipilih. Dalam sistem, indikator total kunjungan mengikuti status booking tertentu, sedangkan total pendapatan hanya menghitung pembayaran yang statusnya diverifikasi.'),
  h3('c. Grafik Kegiatan Paling Diminati dan Kurang Diminati'),
  para('Grafik kegiatan paling diminati dan kurang diminati dibangun berdasarkan frekuensi pemilihan kegiatan dalam data booking. Informasi ini berguna untuk mengetahui kegiatan yang paling banyak dipilih oleh pengunjung serta kegiatan yang kurang mendapat minat, sehingga menjadi bahan evaluasi bagi pengelola.'),
  h3('d. Grafik Berdasarkan Jenjang Pendidikan'),
  para('Grafik berdasarkan jenjang pendidikan menampilkan distribusi kunjungan menurut kategori seperti TK/PAUD, SD/MI, SMP/MTs, SMA/SMK/MA, Perguruan Tinggi, serta kategori lainnya. Hasilnya memberikan gambaran mengenai segmentasi pengguna yang datang ke layanan kunjungan edukasi.'),
  h3('e. Grafik Kunjungan Berdasarkan Periode'),
  para('Dashboard Pimpinan menyediakan filter yang memungkinkan analisis kunjungan berdasarkan periode tertentu. Data dapat dilihat dalam rentang waktu harian, mingguan, bulanan, tahunan, atau custom range. Grafik ini membantu Pimpinan melihat pola kunjungan dari waktu ke waktu dan membandingkan tingkat aktivitas antarperiode.'),
  h3('f. Grafik Paket Kunjungan'),
  para('Grafik paket kunjungan menampilkan paket paling banyak dan paling sedikit dipesan. Data ini diperoleh dari histori reservasi berdasarkan nama paket yang dipilih. Hasilnya berguna untuk melihat preferensi paket dan pola kebutuhan pengunjung terhadap layanan yang diberikan.'),
  h3('g. Grafik Status Pemesanan'),
  para('Grafik status pemesanan menunjukkan distribusi booking berdasarkan status yang digunakan sistem, seperti Menunggu Review, Menunggu Pembayaran, Menunggu Verifikasi, Disetujui/Terkonfirmasi, Selesai, Permintaan Revisi, dan Ditolak/Dibatalkan. Hal ini membantu Pimpinan melihat sebaran operasional pada setiap tahapan proses layanan.'),
  h3('h. Grafik Pendapatan'),
  para('Grafik pendapatan menampilkan nilai pendapatan berdasarkan periode tertentu, dengan fokus pada pembayaran yang statusnya telah diverifikasi. Informasi ini penting untuk melihat perkembangan pendapatan layanan dari waktu ke waktu.'),
  h3('i. Grafik Berdasarkan Instansi'),
  para('Grafik atau tabel berdasarkan instansi menampilkan sekolah atau lembaga yang paling banyak melakukan kunjungan. Data ini dihitung berdasarkan nama sekolah dan jumlah peserta per instansi. Grafik ini sangat berguna untuk memetakan hubungan antara instansi dan pola kunjungan edukasi.'),
  h3('j. Tabel Rekapitulasi Kunjungan'),
  para('Selain grafik, dashboard Pimpinan juga menampilkan tabel rekapitulasi seluruh aktivitas kunjungan. Tabel ini mencakup informasi seperti kode booking, sekolah, tanggal kunjungan, paket, kegiatan, jumlah peserta, status pemesanan, status pembayaran, dan total biaya. Fitur pencarian, pengurutan, serta paginasi yang tersedia memastikan data dapat dipahami secara sistematis.'),
  h3('k. Filter Periode Laporan'),
  para('Fitur filter periode adalah komponen yang penting untuk analisis statistik. Pimpinan dapat memilih periode all, today, weekly, monthly, yearly, maupun custom date range. Filter ini diterapkan pada query backend agar data yang ditampilkan sesuai dengan rentang waktu yang dipilih.'),
  h3('l. Unduh Laporan'),
  para('Fitur ekspor laporan yang tersedia pada implementasi proyek adalah export data dalam format CSV yang kompatibel dengan Excel. Selain itu, terdapat tombol print yang memanfaatkan fitur browser untuk keperluan cetak atau PDF. Dengan demikian, halaman Pimpinan memiliki fungsi ekspor data yang sangat relevan untuk kebutuhan laporan dan evaluasi manajerial.'),
  para('[GAMBAR 4.6 TAMPILAN DASHBOARD PIMPINAN]'),
  para('Keterangan: Dashboard Pimpinan menampilkan ringkasan statistik, grafik, filter periode, serta rekapitulasi kegiatan dan paket.'),

  h1('4.4. Hasil Pengujian Sistem'),
  h2('4.4.1. Metode Pengujian Sistem'),
  para('Berdasarkan hasil pemeriksaan terhadap proyek, metode pengujian yang paling sesuai adalah black box testing. Pengujian dilakukan dengan mengamati keluaran sistem dari masukan tertentu tanpa mengandalkan detail implementasi internal. Fokus pengujian adalah pada fungsi utama, proses autentikasi, reservasi, verifikasi pembayaran, serta tampilan dashboard untuk setiap role. Dalam implementasi proyek, pengujian lebih menekankan pada validasi fitur yang tersedia dan kesesuaian antara masukan pengguna dengan hasil yang diharapkan.'),
  para('Pada proyek yang tersedia, belum ditemukan dokumentasi uji formal yang mencantumkan daftar seluruh test case secara terperinci. Oleh karena itu, hasil pengujian yang disajikan pada bagian ini mengikuti prinsip validasi dari fungsi yang benar-benar tersedia, dengan catatan bahwa data nyata hasil pengujian harus dilengkapi jika penulis memiliki rekam hasil uji yang lebih lengkap di kemudian hari.'),
  h2('4.4.2. Pengujian Halaman Pengunjung'),
  table(['No.','Fitur yang Diuji','Skenario Pengujian','Hasil yang Diharapkan','Hasil Aktual','Kesimpulan'],[
    ['1','Registrasi akun','Pengunjung memasukkan data yang lengkap','Akun berhasil dibuat dan login otomatis','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['2','Login pengguna','Pengunjung login dengan email dan password yang valid','Sistem mengarahkan ke dashboard pengguna','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['3','Melihat katalog paket','Pengunjung membuka halaman katalog','Daftar paket tampil dengan data lengkap','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['4','Reservasi booking','Pengunjung mengisi form dan memilih dua kegiatan','Booking berhasil dibuat dengan status awal PENDING_REVIEW','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['5','Upload bukti pembayaran','Pengunjung mengunggah bukti transfer','Status booking berubah menjadi PAYMENT_SUBMITTED','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['6','Lihat riwayat booking','Pengunjung membuka dashboard pengguna','Data booking tampil sesuai akun yang login','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]']
  ]),
  h2('4.4.3. Pengujian Halaman Pengelola (Admin)'),
  table(['No.','Fitur yang Diuji','Skenario Pengujian','Hasil yang Diharapkan','Hasil Aktual','Kesimpulan'],[
    ['1','Login Admin','Admin memasukkan kredensial valid','Akses menuju dashboard admin diberikan','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['2','Pengelolaan paket','Admin menambah atau memperbarui paket','Paket tersimpan dan tampil di katalog','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['3','Pengelolaan kegiatan','Admin menambah atau mematikan kegiatan','Kegiatan yang tidak aktif tidak tampil untuk dipilih','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['4','Pengelolaan pemesanan','Admin meninjau daftar booking','Booking tampil sesuai status dan pencarian','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['5','Pengelolaan pembayaran','Admin melihat bukti transfer','Data pembayaran tampil sesuai booking','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['6','Verifikasi pembayaran','Admin mengecek bukti transfer','Status booking berubah menjadi CONFIRMED','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]']
  ]),
  h2('4.4.4. Pengujian Halaman Pimpinan'),
  table(['No.','Fitur yang Diuji','Skenario Pengujian','Hasil yang Diharapkan','Hasil Aktual','Kesimpulan'],[
    ['1','Login Pimpinan','Pimpinan login dengan akun valid','Akses menuju dashboard pimpinan diberikan','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['2','Hak akses dashboard','Pimpinan membuka dashboard','Data statistik dan grafik tampil','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['3','Grafik kegiatan paling diminati','Pimpinan melihat grafik kegiatan','Data kegiatan tersusun sesuai frekuensi pilihan','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['4','Grafik jenjang pendidikan','Pimpinan memilih analisis jenjang','Data terbagi sesuai jenjang pendidikan','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['5','Filter periode','Pimpinan memilih period filter','Data berubah sesuai rentang waktu','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['6','Rekapitulasi tabel','Pimpinan melihat tabel rekap','Data booking tampil secara paginasi dan terurut','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]'],
    ['7','Unduh laporan','Pimpinan mengekspor data','File CSV berhasil didownload','[HASIL PENGUJIAN PERLU DIISI]','[HASIL PENGUJIAN PERLU DIISI]']
  ]),
  h2('4.4.5. Hasil Pengujian Sistem'),
  para('Berdasarkan hasil pemeriksaan terhadap source code dan dokumen proyek, belum ditemukan catatan uji terstruktur yang memuat hasil pengujian lengkap dari semua fitur. Dengan kata lain, tidak terdapat data valid yang dapat dijadikan dasar untuk mengklaim jumlah fitur yang berhasil atau gagal secara statistik. Oleh karena itu, bagian ini harus diperlakukan sebagai ruang yang perlu dilengkapi oleh penulis dengan hasil uji yang benar-benar dilakukan.'),
  para('Pada kondisi yang ada, hasil pengujian yang dapat disimpulkan dari struktur proyek adalah bahwa fungsi utama sistem telah dibangun sesuai dengan kebutuhan. Fitur autentikasi, reservasi, pembayaran, verifikasi pembayaran, dan dashboard Pimpinan terlihat hadir dalam implementasi. Namun, validasi akhir terhadap semua fungsi masih perlu dilakukan dengan metode pengujian yang lebih formal.'),

  h1('4.5. Pembahasan'),
  h2('4.5.1. Pembahasan Hasil Pengembangan Sistem'),
  para('Pengembangan Sistem Informasi Kunjungan Edukasi berbasis web menunjukkan bahwa sistem berhasil dibangun sebagai platform yang mengintegrasikan tiga fungsi utama, yaitu penyediaan informasi layanan, pengelolaan reservasi, dan pemantauan analitik. Dari sisi teknologi, penggunaan React pada frontend, Express pada backend, serta SQLite dengan Sequelize memberikan fondasi yang sesuai untuk pengembangan sistem berbasis web yang modular dan mudah dikembangkan. Selain itu, pengelolaan autentikasi dan role-based access control menjadikan sistem lebih aman dan terarah sesuai kebutuhan pengguna.'),
  para('Hasil pengembangan juga menunjukkan bahwa sistem memberikan kontribusi pada proses layanan kunjungan edukasi secara lebih terstruktur. Pengunjung tidak lagi harus menghubungi petugas secara manual untuk mengetahui paket dan jadwal. Admin juga dapat mengelola operasional dengan lebih rapi, mulai dari pemesanan sampai verifikasi pembayaran. Penambahan role Pimpinan menambah dimensi baru pada sistem, yaitu evaluasi strategis berbasis data yang dapat membantu unit pengelola dalam mengambil keputusan.'),
  h2('4.5.2. Pembahasan Fitur Pengunjung'),
  para('Fitur bagi pengunjung menjadi landasan utama penggunaan website. Pengunjung dapat memperoleh informasi paket edukasi, kegiatan yang tersedia, serta mekanisme reservasi dan pembayaran yang jelas. Dengan adanya proses registrasi dan login, sistem dapat membedakan pengguna berdasarkan akun masing-masing. Selain itu, data reservasi yang tercatat di database memungkinkan pengguna memantau status kunjungan secara mandiri.'),
  para('Keberadaan fitur booking wizard mempermudah pengunjung dalam mengisi data secara bertahap dan konsisten. Proses ini sangat relevan dengan kebutuhan layanan kunjungan edukasi yang menuntut data pemesan, sekolah, jadwal, jumlah peserta, dan kegiatan jelas. Setelah booking disetujui dan pembayaran dilakukan, pengunjung juga dapat melihat data riwayat dan status reservasi. Dengan demikian, website tidak hanya berfungsi sebagai media informasi, tetapi juga sebagai media pelayanan digital yang mengurangi kebutuhan komunikasi manual.'),
  h2('4.5.3. Pembahasan Fitur Pengelola (Admin)'),
  para('Admin memiliki peran sentral dalam menjaga proses operasional. Sistem membantu Admin untuk mengelola master data paket dan kegiatan edukasi, memantau reservasi, menilai kelengkapan data pengunjung, serta memverifikasi pembayaran. Dalam praktiknya, Admin dapat memutuskan apakah booking layak disetujui, revisi, ditolak, atau dikonfirmasi setelah pembayaran sah. Keputusan ini didukung oleh data yang terdokumentasi di database dan riwayat status booking.'),
  para('Selain itu, pengelolaan status kegiatan menjadi penting karena kegiatan yang tidak aktif atau tidak tersedia tidak boleh dipilih oleh pengunjung. Hal ini menunjukkan bahwa sistem memiliki mekanisme kontrol yang konsisten dengan operasional nyata. Dengan mekanisme tersebut, Admin tidak hanya menjadi pengelola data, tetapi juga pengawas kualitas layanan.'),
  h2('4.5.4. Pembahasan Dashboard Pimpinan'),
  para('Role Pimpinan merupakan pengembangan yang memberikan manfaat strategis untuk unit pengelola. Dashboard Pimpinan memungkinkan pimpinan memantau perkembangan pelayanan secara menyeluruh tanpa perlu mengecek data satu per satu. Informasi yang ditampilkan meliputi total kunjungan, total peserta, jumlah pemesanan, pendapatan yang telah terverifikasi, serta visualisasi data berdasarkan kegiatan, jenjang pendidikan, paket, dan periode.'),
  para('Manfaat analitik ini sangat penting untuk evaluasi layanan. Pimpinan dapat melihat kegiatan yang paling diminati maupun yang kurang diminati, mengetahui tren kunjungan berdasarkan periode, membandingkan minat sekolah berdasarkan jenjang pendidikan, serta memantau paket yang paling banyak diterima. Selain itu, dashboard juga menampilkan status pemesanan yang membantu pimpinan mengevaluasi efektivitas proses operasional. Dengan kata lain, dashboard Pimpinan berfungsi sebagai alat pengambilan keputusan berbasis data, sedangkan pengelolaan data kegiatan dan proses operasional tetap berada pada wewenang Admin.'),
  h2('4.5.5. Kesesuaian Hasil dengan Tujuan Penelitian'),
  para('Hasil implementasi sistem menunjukkan bahwa website yang dikembangkan telah sesuai dengan tujuan utama penelitian, yaitu memudahkan pengunjung memperoleh informasi, melakukan reservasi, dan memantau status layanan. Di sisi lain, sistem juga membantu pengelola dalam mengelola data reservasi, aktivitas, serta pembayaran dengan lebih terstruktur. Penambahan role Pimpinan menjadikan sistem lebih lengkap karena memiliki fitur monitoring dan evaluasi layanan berbasis data.'),
  para('Jika dibandingkan dengan kebutuhan yang dijelaskan pada proposal dan hasil seminar proposal, terdapat beberapa perbedaan dalam penekanan. Proposal awal mengutamakan pengelolaan reservasi dan layanan kunjungan edukasi, sedangkan hasil implementasi menyertakan role Pimpinan sebagai pengembangan tambahan yang memberikan fungsi analitik dan laporan. Perbedaan ini menunjukkan bahwa sistem berkembang sesuai dengan kebutuhan operasional yang lebih luas, terutama dalam hal monitoring strategis.'),
  h2('4.5.6. Kendala dan Solusi Pengembangan Sistem'),
  para('Berdasarkan pemeriksaan terhadap repository dan dokumen proyek, belum ditemukan dokumentasi formal yang mencatat kendala pengembangan dan solusi yang ditetapkan secara rinci. Oleh karena itu, pembahasan pada bagian ini harus disesuaikan dengan bukti yang tersedia. Dari struktur kode yang ada, dapat dipahami bahwa aspek yang paling penting dalam pengembangan sistem adalah konsistensi validasi data dan pengaturan hak akses.'),
  para('Pada proses pengembangan, validasi backend menjadi faktor penting karena sistem harus memastikan bahwa booking hanya dapat dibuat dengan kondisi yang sah, termasuk jumlah peserta minimum dan pemilihan kegiatan yang valid. Pengaturan role juga penting agar tidak terjadi kesalahan akses antar pengguna. Dalam praktiknya, solusi yang diterapkan adalah penggunaan middleware autentikasi dan role-based guard, serta validasi data di controller. Dengan pendekatan tersebut, pengelola dan pengguna memiliki akses sesuai kebutuhan masing-masing.'),
  h1('Kesimpulan'),
  para('Sistem Informasi Kunjungan Edukasi berbasis web yang dikembangkan telah berhasil mewujudkan layanan reservasi digital untuk POLINELA. Sistem ini tidak hanya memudahkan pengunjung dalam mencari informasi dan mengajukan kunjungan, tetapi juga memberikan dukungan operasional yang kuat bagi Admin dan alat evaluasi bagi Pimpinan. Dengan pengelolaan data yang terdokumentasi, status yang terstruktur, serta dashboard yang informatif, sistem ini sesuai dengan kebutuhan digitalisasi layanan kunjungan edukasi pada unit pengelola.'),
  new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: 'Lampiran: Diagram UML Ringkas', bold: true, size: 28 })]}),
  para('Use Case\nPengunjung -> [Login/Register]\nPengunjung -> [Lihat Katalog dan Kegiatan]\nPengunjung -> [Buat Booking]\nAdmin -> [Review Booking dan Pembayaran]\nPimpinan -> [Dashboard Statistika]\nSistem -> [Database dan Laporan]'),
  para('Class Relationship\nUser ||--o{ Booking\nBooking ||--o{ BookingStatusHistory\nBooking ||--|| Payment\nEducationalPackage ||--o{ Booking\nActivity ||--o{ Booking'),
];

const doc = new Document({ sections: [{ properties: {}, children: content }] });
const outputPath = 'D:\SEMPROOO\KunjunganEdukasi-main\BAB_IV_HASIL_DAN_PEMBAHASAN_FINAL.docx';
Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync(outputPath, buffer);
  console.log('Final DOCX generated:', outputPath);
}).catch(err => {
  console.error(err);
  process.exit(1);
});
