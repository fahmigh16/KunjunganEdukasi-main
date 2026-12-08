import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useFeedback } from '../context/FeedbackContext';
import api from '../services/api';
import InvoiceModal from '../components/InvoiceModal';
import {
  CreditCard,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  FileText,
  Copy,
  Check,
  Clock,
  Printer,
  RefreshCw
} from 'lucide-react';

const DEFAULT_ACCOUNT = {
  bankName: 'Bank BNI',
  accountNumber: '7102525626',
  accountName: 'Rek BLU Polinela',
  instructions: 'Transfer biaya registrasi awal Rp 100.000 ke rekening Bank BNI a.n. Rek BLU Polinela.'
};

const PaymentPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useFeedback();

  const [booking, setBooking] = useState(null);
  const [paymentAccounts, setPaymentAccounts] = useState([DEFAULT_ACCOUNT]);
  const [selectedAccountIdx, setSelectedAccountIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // Form Fields - Registrasi Awal (Fixed Rp 100.000)
  const [senderName, setSenderName] = useState('');
  const [senderBank, setSenderBank] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState('');

  // Invoice Modal
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalData, setInvoiceModalData] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const [bRes, sRes] = await Promise.allSettled([
        api.get(`/api/bookings/${bookingId}`),
        api.get('/api/payments/settings')
      ]);

      if (bRes.status === 'fulfilled') {
        const data = bRes.value.data;
        setBooking(data);
        setSenderName(data.registrationSenderName || data.visitorName || '');
        setSenderBank(data.registrationBankName || '');
        if (data.registrationPaymentDate) {
          setPaymentDate(data.registrationPaymentDate);
        }
        if (data.registrationProofUrl && data.registrationProofUrl !== 'file_uploaded') {
          setProofPreview(data.registrationProofUrl);
        }
      } else {
        const errMessage = bRes.reason?.response?.data?.message || 'Gagal mengambil data booking. Pastikan booking valid dan milik akun Anda.';
        setFetchError(errMessage);
      }

      if (sRes.status === 'fulfilled' && Array.isArray(sRes.value.data) && sRes.value.data.length > 0) {
        setPaymentAccounts(sRes.value.data);
      }
    } catch (err) {
      setFetchError('Terjadi kesalahan saat memuat halaman pembayaran.');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const officialAccount = paymentAccounts[selectedAccountIdx] || DEFAULT_ACCOUNT;

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(officialAccount.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Gagal menyalin otomatis. Silakan salin nomor rekening secara manual.', 'warning');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran file maksimal adalah 5MB.');
      return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Format file harus JPG, PNG, atau PDF.');
      return;
    }

    setErrorMsg('');
    setProofFile(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setProofPreview(reader.result);
      }
    };
    reader.onerror = () => {
      setErrorMsg('Gagal membaca file bukti pembayaran. Silakan coba pilih file ulang.');
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!booking?.id) {
      setErrorMsg('Data booking tidak valid.');
      return;
    }

    if (!proofPreview) {
      setErrorMsg('Mohon pilih file bukti pembayaran transfer (JPG, PNG, atau PDF).');
      return;
    }

    setUploading(true);
    try {
      await api.post('/api/payments/upload', {
        bookingId: booking.id,
        amount: 100000,
        paymentDate,
        senderName: senderName.trim(),
        bankName: senderBank.trim() || 'Bank Transfer',
        proofUrl: proofPreview
      });

      setSuccessMsg('Bukti pembayaran registrasi awal berhasil dikirim. Menunggu verifikasi Admin Polinela.');
      setTimeout(() => {
        navigate('/dashboard');
      }, 1800);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal mengirim bukti pembayaran.');
    } finally {
      setUploading(false);
    }
  };

  const handleViewInvoice = async () => {
    if (!booking?.id) return;
    try {
      const res = await api.get(`/api/keuangan/invoice/${booking.id}/registrasi`);
      setInvoiceModalData(res.data);
      setInvoiceModalOpen(true);
    } catch (err) {
      showToast('Gagal mengambil data invoice.', 'error');
    }
  };

  const isPdfPreview = proofPreview.startsWith('data:application/pdf');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
        <div className="animate-spin rounded-full h-10 w-10 border-t-4 border-b-4 border-blue-700"></div>
      </div>
    );
  }

  // Error or missing booking guard
  if (fetchError || !booking) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pt-32 pb-20 px-4 flex items-center justify-center">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-600 mx-auto mb-4" />
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">Data Booking Tidak Tersedia</h2>
          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            {fetchError || 'Booking tidak ditemukan.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={fetchData}
              className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl transition-colors text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Coba Lagi</span>
            </button>
            <Link
              to="/dashboard"
              className="flex-1 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl transition-colors text-sm text-center"
            >
              Ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Status Guard 1: PENDING_REVIEW
  if (booking.status === 'PENDING_REVIEW') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pt-32 pb-20 px-4 flex items-center justify-center">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 max-w-md w-full text-center shadow-sm">
          <Clock className="w-12 h-12 text-amber-600 mx-auto mb-4" />
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">Booking Belum Disetujui</h2>
          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            Permintaan booking <strong className="text-blue-700">#{booking.bookingCode}</strong> masih dalam peninjauan admin. Pembayaran baru dapat dilakukan setelah booking disetujui.
          </p>
          <Link
            to="/dashboard"
            className="w-full block py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl transition-colors text-sm"
          >
            Kembali ke Dashboard Saya
          </Link>
        </div>
      </div>
    );
  }

  // Status Guard 2: REVISION_REQUESTED
  if (booking.status === 'REVISION_REQUESTED') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pt-32 pb-20 px-4 flex items-center justify-center">
        <div className="bg-white p-8 rounded-2xl border border-amber-200 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-amber-600 mx-auto mb-4" />
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">Booking Perlu Perbaikan Data</h2>
          <p className="text-slate-600 text-sm mb-4 leading-relaxed">
            Booking <strong className="text-blue-700">#{booking.bookingCode}</strong> membutuhkan perbaikan data terlebih dahulu sebelum pembayaran dibuka.
          </p>
          {booking.revisionNote && (
            <div className="mb-6 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs text-left">
              <strong>Catatan Admin:</strong> {booking.revisionNote}
            </div>
          )}
          <Link
            to="/dashboard"
            className="w-full block py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl transition-colors text-sm"
          >
            Perbaiki Data di Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Status Guard 3: REJECTED / CANCELLED
  if (booking.status === 'REJECTED' || booking.status === 'CANCELLED') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pt-32 pb-20 px-4 flex items-center justify-center">
        <div className="bg-white p-8 rounded-2xl border border-rose-200 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-600 mx-auto mb-4" />
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">
            {booking.status === 'REJECTED' ? 'Booking Tidak Disetujui' : 'Booking Dibatalkan'}
          </h2>
          <p className="text-slate-600 text-sm mb-4 leading-relaxed">
            Pembayaran tidak tersedia untuk booking <strong className="text-slate-900">#{booking.bookingCode}</strong>.
          </p>
          {booking.rejectionReason && (
            <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs text-left">
              <strong>Alasan:</strong> {booking.rejectionReason}
            </div>
          )}
          <Link
            to="/dashboard"
            className="w-full block py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-colors text-sm"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Status Guard 4: CONFIRMED / COMPLETED
  if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED' || booking.registrationPaymentStatus === 'VERIFIED') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pt-32 pb-20 px-4 flex items-center justify-center">
        <div className="bg-white p-8 rounded-2xl border border-emerald-200 max-w-md w-full text-center shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-4" />
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">Registrasi Awal Terverifikasi</h2>
          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            Pembayaran registrasi awal untuk booking <strong className="text-blue-700">#{booking.bookingCode}</strong> telah terverifikasi. Anda dapat melihat atau mencetak invoice registrasi.
          </p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleViewInvoice}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition-colors text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Lihat Invoice Registrasi Awal</span>
            </button>
            <Link
              to="/dashboard"
              className="w-full block py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl transition-colors text-sm"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </div>

        <InvoiceModal
          isOpen={invoiceModalOpen}
          onClose={() => setInvoiceModalOpen(false)}
          invoiceData={invoiceModalData}
          type="registrasi"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-28 pb-20 font-sans selection:bg-blue-600 selection:text-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Back Link & Invoice Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link to="/dashboard" className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-700 text-xs sm:text-sm font-bold transition-colors">
            <ArrowLeft className="w-4 h-4" /> Kembali ke Dashboard
          </Link>

          <button
            type="button"
            onClick={handleViewInvoice}
            className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Lihat Invoice Registrasi Awal</span>
          </button>
        </div>

        {/* Header Title */}
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Tahap 1: Registrasi Awal
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Pembayaran Registrasi Awal Kunjungan
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm mt-1">
            Kode Booking: <span className="font-mono font-bold text-blue-700">{booking.bookingCode}</span> | Instansi: <strong className="text-slate-800">{booking.schoolName}</strong>
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left Column: Official Bank Destination Account */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-700" />
                Rekening Resmi Tujuan Transfer
              </h2>

              {paymentAccounts.length > 1 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {paymentAccounts.map((acc, idx) => (
                    <button
                      type="button"
                      key={acc.id || idx}
                      onClick={() => setSelectedAccountIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        idx === selectedAccountIdx
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {acc.bankName}
                    </button>
                  ))}
                </div>
              )}

              {/* Amount Box */}
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 mb-4">
                <span className="text-xs uppercase font-bold text-blue-800 block mb-1">
                  Nominal Registrasi Awal:
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold text-blue-700 font-mono">
                  Rp 100.000
                </span>
                <span className="text-xs text-slate-600 block mt-1">
                  Biaya flat per booking rombongan sekolah
                </span>
              </div>

              {/* Bank Details */}
              <div className="space-y-3 text-xs sm:text-sm">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block text-xs font-bold">Nama Bank:</span>
                  <span className="font-bold text-slate-900 text-base">{officialAccount.bankName}</span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-slate-500 block text-xs font-bold">Nomor Rekening:</span>
                    <span className="font-mono font-extrabold text-blue-700 text-lg sm:text-xl break-all">
                      {officialAccount.accountNumber}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="px-3 py-2 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold shrink-0"
                    title="Salin Nomor Rekening"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Tersalin' : 'Salin'}</span>
                  </button>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block text-xs font-bold">Pemilik Rekening:</span>
                  <span className="font-bold text-slate-900">{officialAccount.accountName}</span>
                </div>
              </div>

              {/* Reminder Box */}
              <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                <strong>Ketentuan Dua Tahap:</strong> Pembayaran ini khusus untuk <strong>Registrasi Awal</strong>. Biaya peserta ({booking.studentCount} Siswa × tarif paket) dibayarkan langsung di lokasi pada hari kunjungan berdasarkan siswa yang hadir. Guru dan pendamping gratis.
              </div>
            </div>
          </div>

          {/* Right Column: Upload Proof Form */}
          <div className="lg:col-span-7">
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <Upload className="w-5 h-5 text-blue-700" />
                Upload Bukti Transfer Registrasi
              </h2>

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div>
                  <label htmlFor="senderName" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nama Pengirim / Pemilik Rekening Pengirim *
                  </label>
                  <input
                    id="senderName"
                    type="text"
                    required
                    placeholder="Contoh: Budi Santoso (Bendahara Sekolah)"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-3 px-4 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="senderBank" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Bank Pengirim (Asal Transfer)
                    </label>
                    <input
                      id="senderBank"
                      type="text"
                      placeholder="Contoh: BRI, Mandiri, BCA, BNI"
                      value={senderBank}
                      onChange={(e) => setSenderBank(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-3 px-4 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="paymentDate" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Tanggal Transfer *
                    </label>
                    <input
                      id="paymentDate"
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-3 px-4 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="lockedAmount" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nominal Transfer (Terkunci Registrasi Awal)
                  </label>
                  <input
                    id="lockedAmount"
                    type="text"
                    readOnly
                    value="Rp 100.000"
                    className="w-full bg-slate-100 border border-slate-300 rounded-xl py-3 px-4 text-slate-700 font-mono font-bold text-sm cursor-not-allowed"
                  />
                </div>

                {/* File Upload & Preview */}
                <div>
                  <label htmlFor="proofFile" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    File Bukti Transfer (JPG, PNG, PDF maks 5MB) *
                  </label>

                  <input
                    id="proofFile"
                    type="file"
                    accept="image/jpeg,image/png,image/jpg,application/pdf"
                    onChange={handleFileChange}
                    className="w-full text-xs text-slate-700 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-700 file:text-white hover:file:bg-blue-800 cursor-pointer bg-slate-50 p-2 rounded-xl border border-slate-300"
                  />

                  {/* Preview */}
                  {proofPreview && (
                    <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <p className="text-xs text-slate-600 mb-2 font-bold">Preview Bukti Transfer:</p>
                      {isPdfPreview ? (
                        <div className="py-4 px-4 bg-white rounded-lg border border-slate-200 inline-flex items-center gap-3 text-left">
                          <FileText className="w-8 h-8 text-blue-700 shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              {proofFile?.name || 'Bukti_Transfer.pdf'}
                            </p>
                            <p className="text-xs text-emerald-700 font-semibold">
                              Dokumen PDF siap dikirim
                            </p>
                          </div>
                        </div>
                      ) : (
                        <img
                          src={proofPreview}
                          alt="Preview Bukti Transfer"
                          className="max-h-56 mx-auto rounded-lg object-contain border border-slate-200"
                        />
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-6"
                >
                  {uploading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Kirim Bukti Pembayaran Registrasi</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

        </div>

      </div>

      {/* Invoice Modal Component */}
      <InvoiceModal
        isOpen={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        invoiceData={invoiceModalData}
        type="registrasi"
      />
    </div>
  );
};

export default PaymentPage;
