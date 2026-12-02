import React from 'react';
import { X, Printer, Download, CheckCircle2, AlertCircle, Building2, Calendar, MapPin, Phone, Mail, User } from 'lucide-react';

const InvoiceModal = ({ isOpen, onClose, invoiceData, type = 'registrasi' }) => {
  if (!isOpen || !invoiceData) return null;

  const isRegistrasi = type === 'registrasi';

  // Normalize field names from backend API response
  const invoiceNo = invoiceData.invoiceNumber || invoiceData.invoiceNo || '-';
  const bookingCode = invoiceData.bookingCode || '-';
  const paymentStatus = invoiceData.paymentStatus || 'UNPAID';
  const invoiceDate = invoiceData.invoiceDate || (invoiceData.createdAt ? new Date(invoiceData.createdAt).toLocaleDateString('id-ID') : new Date().toLocaleDateString('id-ID'));
  const schoolName = invoiceData.institutionName || invoiceData.schoolName || '-';
  const visitorName = invoiceData.visitorName || '-';
  const educationLevel = invoiceData.educationLevel || '-';
  const city = invoiceData.city || '-';
  const province = invoiceData.province || '-';
  const phone = invoiceData.phone || '-';
  const visitDate = invoiceData.visitDate || '-';
  const visitTimeSlot = invoiceData.visitTimeSlot || '-';
  const packageName = invoiceData.packageName || 'Paket Edukasi Polinela';
  const activities = invoiceData.selectedActivities || invoiceData.activities || [];
  const registrationFee = invoiceData.amount || invoiceData.registrationFee || 100000;
  const actualStudentCount = invoiceData.actualStudentCount || invoiceData.studentCount || 0;
  const actualPricePerStudent = invoiceData.ratePerStudent || invoiceData.actualPricePerStudent || invoiceData.pricePerStudent || 35000;
  const actualTeacherCount = invoiceData.actualTeacherCount || invoiceData.teacherCount || 0;
  const locationPaymentTotal = invoiceData.totalAmount || invoiceData.locationPaymentTotal || (actualStudentCount * actualPricePerStudent);
  const locationPaymentMethod = invoiceData.paymentMethod || invoiceData.locationPaymentMethod || 'Tunai / QRIS';
  const locationPaymentDate = invoiceData.paymentDate || invoiceData.locationPaymentDate || visitDate;
  const locationRecordedByName = invoiceData.recordedByName || invoiceData.locationRecordedByName || 'Keuangan UPB Polinela';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl relative max-h-[95vh] overflow-y-auto print:max-h-none print:overflow-visible print:border-none print:shadow-none print:w-full print:max-w-none">
        
        {/* Top Control Bar (Hidden on Print) */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-slate-200 flex items-center justify-between z-10 print:hidden">
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase ${
              isRegistrasi 
                ? 'bg-blue-100 text-blue-800 border border-blue-200' 
                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
            }`}>
              {isRegistrasi ? 'Invoice 1: Registrasi Awal' : 'Invoice 2: Pembayaran Peserta (Lokasi)'}
            </span>
            <span className="text-xs font-mono font-bold text-slate-500">
              #{invoiceNo}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-md hover:scale-105 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div className="p-6 sm:p-10 font-sans text-slate-900 print:p-8">
          
          {/* Header Kop Resmi */}
          <div className="flex items-center justify-between pb-6 border-b-2 border-slate-800 gap-4">
            <div className="flex items-center gap-3">
              <img 
                src="/logo-upb.png" 
                alt="Logo UPB Polinela" 
                className="h-16 w-auto object-contain"
              />
              <img 
                src="/logo-blu-speed.png" 
                alt="Logo BLU Speed" 
                className="h-16 w-auto object-contain"
              />
            </div>

            <div className="text-right">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight uppercase">
                Politeknik Negeri Lampung
              </h1>
              <p className="text-xs sm:text-sm font-extrabold text-blue-700 uppercase tracking-wider">
                Unit Pengelola Bisnis (UPB) - BLU Polinela
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Jl. Soekarno Hatta No. 10, Rajabasa Raya, Bandar Lampung 35141<br />
                Email: upb@polinela.ac.id | Website: polinela.ac.id
              </p>
            </div>
          </div>

          {/* Invoice Title & Meta */}
          <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200">
            <div>
              <span className="text-[11px] uppercase tracking-widest font-black text-slate-500 block">
                {isRegistrasi ? 'INVOICE REGISTRASI AWAL (TRANSFER)' : 'INVOICE PEMBAYARAN DI LOKASI'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 font-mono">
                {invoiceNo}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                No. Booking: <span className="font-mono font-bold text-slate-800">{bookingCode}</span>
              </p>
            </div>

            <div className="sm:text-right space-y-1">
              <div>
                <span className="text-[11px] uppercase text-slate-400 block font-bold">Status Pembayaran:</span>
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                  paymentStatus === 'PAID' || paymentStatus === 'VERIFIED'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : paymentStatus === 'SUBMITTED'
                    ? 'bg-purple-100 text-purple-800 border border-purple-300'
                    : paymentStatus === 'REJECTED'
                    ? 'bg-rose-100 text-rose-800 border border-rose-300'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}>
                  {paymentStatus === 'PAID' ? 'LUNAS' :
                   paymentStatus === 'VERIFIED' ? 'TERVERIFIKASI' :
                   paymentStatus === 'SUBMITTED' ? 'MENUNGGU VERIFIKASI' :
                   paymentStatus === 'REJECTED' ? 'DITOLAK' : 'BELUM LUNAS'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Tanggal Diterbitkan: <span className="font-bold text-slate-800">{invoiceDate}</span>
              </p>
            </div>
          </div>

          {/* Customer & Visit Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs sm:text-sm">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">Ditagihkan Kepada:</h3>
              <p className="font-black text-base text-slate-900">{schoolName}</p>
              <p className="text-slate-700 mt-1">PIC / Pemesan: <span className="font-bold">{visitorName}</span></p>
              <p className="text-slate-600">Jenjang: {educationLevel}</p>
              <p className="text-slate-600">Kota / Prov: {city}, {province}</p>
              <p className="text-slate-600">Kontak: {phone}</p>
            </div>

            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">Rincian Kunjungan:</h3>
              <p className="text-slate-700">Tanggal Kunjungan: <strong className="text-slate-900">{visitDate}</strong></p>
              <p className="text-slate-700">Waktu / Slot: <strong className="text-slate-900">{visitTimeSlot}</strong></p>
              <p className="text-slate-700">Paket Edukasi: <strong className="text-blue-700">{packageName}</strong></p>
              {activities && activities.length > 0 && (
                <div className="mt-2">
                  <span className="text-slate-500 text-[11px] block font-bold">2 Aktivitas Pilihan:</span>
                  <ul className="list-disc list-inside font-bold text-slate-800 text-xs mt-0.5">
                    {activities.map((act, i) => (
                      <li key={i}>{act}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Table Breakdown */}
          <div className="py-6 border-b border-slate-200">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">Rincian Tagihan:</h3>
            
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-y border-slate-200">
                  <th className="py-2.5 px-3 text-left">Deskripsi</th>
                  <th className="py-2.5 px-3 text-center">Jumlah / Qty</th>
                  <th className="py-2.5 px-3 text-right">Tarif Satuan</th>
                  <th className="py-2.5 px-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {isRegistrasi ? (
                  <tr>
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900">Biaya Registrasi Awal Kunjungan Edukasi</p>
                      <span className="text-[11px] text-slate-500 block">
                        Pembayaran registrasi awal (flat per booking, berlaku untuk rombongan sekolah)
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-bold">1 Booking</td>
                    <td className="py-3 px-3 text-right font-mono">Rp 100.000</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">Rp 100.000</td>
                  </tr>
                ) : (
                  <>
                    <tr>
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900">Peserta Siswa (Kehadiran Aktual di Lokasi)</p>
                        <span className="text-[11px] text-slate-500 block">
                          Dihitung berdasarkan jumlah peserta aktual yang hadir di lokasi
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold">{actualStudentCount} Anak</td>
                      <td className="py-3 px-3 text-right font-mono">
                        Rp {Number(actualPricePerStudent).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        Rp {Number(locationPaymentTotal).toLocaleString('id-ID')}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/50">
                      <td className="py-3 px-3">
                        <p className="font-bold text-emerald-900">Guru Pendamping / Escort</p>
                        <span className="text-[11px] text-emerald-700 block">
                          Guru dan pendamping bebas biaya (GRATIS)
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-emerald-900">
                        {actualTeacherCount} Orang
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-800">GRATIS</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-800">Rp 0</td>
                    </tr>
                  </>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-800 font-extrabold text-base">
                  <td colSpan="3" className="py-3 px-3 text-right uppercase tracking-wider text-slate-700">
                    Total Pembayaran:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-blue-700 text-lg sm:text-xl">
                    Rp {Number(isRegistrasi ? registrationFee : locationPaymentTotal).toLocaleString('id-ID')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Payment & Bank Instruction / Location Details */}
          <div className="py-6 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div>
              <h4 className="font-black text-slate-900 uppercase tracking-wider text-xs mb-2">
                {isRegistrasi ? 'Rekening Resmi Registrasi Awal:' : 'Informasi Pembayaran Lokasi:'}
              </h4>
              {isRegistrasi ? (
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
                  <p className="text-slate-600">Bank: <strong className="text-slate-900">BNI (Bank Negara Indonesia)</strong></p>
                  <p className="text-slate-600">No. Rekening: <strong className="font-mono text-blue-800 text-sm">7102525626</strong></p>
                  <p className="text-slate-600">Atas Nama: <strong className="text-slate-900">Rek BLU Polinela</strong></p>
                  <p className="text-[11px] text-blue-900 mt-2 font-medium">
                    * Wajib transfer sesuai nominal registrasi awal Rp 100.000 dan mengunggah bukti pada website.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <p className="text-slate-600">Metode Bayar: <strong className="text-slate-900">{locationPaymentMethod}</strong></p>
                  <p className="text-slate-600">Tanggal Bayar: <strong className="text-slate-900">{locationPaymentDate}</strong></p>
                  <p className="text-slate-600">Petugas Pencatat: <strong className="text-slate-900">{locationRecordedByName}</strong></p>
                  <p className="text-[11px] text-slate-500 mt-2">
                    * Pembayaran telah diterima dan dicatat langsung oleh Keuangan Polinela pada saat kunjungan.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between sm:text-right">
              <div>
                <h4 className="font-black text-slate-900 uppercase tracking-wider text-xs mb-2">Catatan Resmi:</h4>
                <p className="text-slate-600 leading-relaxed italic">
                  {isRegistrasi 
                    ? '"Pembayaran ini merupakan registrasi awal. Pembayaran peserta dihitung berdasarkan jumlah kehadiran anak di lokasi saat hari kunjungan."' 
                    : '"Pembayaran dilakukan langsung di lokasi pada hari kunjungan sesuai jumlah peserta aktual yang hadir. Guru dan pendamping gratis."'}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <p className="text-[11px] text-slate-400">Bandar Lampung, {invoiceDate}</p>
                <p className="text-xs font-black text-slate-800 mt-1">Unit Pengelola Bisnis (UPB) BLU Polinela</p>
              </div>
            </div>
          </div>

          {/* Footer Notice */}
          <div className="pt-6 text-center text-[10px] text-slate-400">
            Dokumen ini dibuat otomatis oleh Sistem Informasi Kunjungan Edukasi Politeknik Negeri Lampung dan sah tanpa tanda tangan basah.
          </div>

        </div>

      </div>
    </div>
  );
};

export default InvoiceModal;
