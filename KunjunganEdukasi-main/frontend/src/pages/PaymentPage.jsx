import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import InvoiceModal from '../components/InvoiceModal';
import {
  CreditCard,
  Building,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  FileText,
  ShieldCheck,
  Copy,
  Check,
  Clock,
  Printer
} from 'lucide-react';

const PaymentPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // Form Fields - Registrasi Awal (Fixed Rp 100.000)
  const [senderName, setSenderName] = useState('');
  const [senderBank, setSenderBank] = useState('');
  const [amount] = useState('100000'); // Fixed Rp 100.000
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState('');

  // Invoice Modal
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalData, setInvoiceModalData] = useState(null);

  // Official Destination Account
  const officialAccount = {
    bank: 'BNI',
    accountNumber: '7102525626',
    accountName: 'Rek BLU Polinela',
    amount: 100000
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const bRes = await axios.get(`http://localhost:5000/api/bookings/${bookingId}`);
        setBooking(bRes.data);
        setSenderName(bRes.data.visitorName || '');
        if (bRes.data.registrationProofUrl) {
          setProofPreview(bRes.data.registrationProofUrl);
        }
      } catch (err) {
        setErrorMsg('Gagal mengambil data booking.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [bookingId]);

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(officialAccount.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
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

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofPreview(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      setProofPreview('');
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!proofPreview && !proofFile) {
      setErrorMsg('Mohon pilih file bukti pembayaran transfer.');
      return;
    }

    setUploading(true);
    try {
      await axios.post('http://localhost:5000/api/payments/upload', {
        bookingId: booking.id,
        amount: 100000,
        paymentDate,
        senderName,
        bankName: senderBank || 'Bank Transfer',
        proofUrl: proofPreview || 'file_uploaded'
      });

      setSuccessMsg('Bukti pembayaran registrasi awal berhasil dikirim! Menunggu verifikasi tim Keuangan Polinela.');
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal mengirim bukti pembayaran.');
    } finally {
      setUploading(false);
    }
  };

  const handleViewInvoice = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/keuangan/invoice/${booking.id}/registrasi`);
      setInvoiceModalData(res.data);
      setInvoiceModalOpen(true);
    } catch (err) {
      alert('Gagal mengambil data invoice.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-700"></div>
      </div>
    );
  }

  // Security Check: Payment is locked if NOT APPROVED
  if (booking && booking.status === 'PENDING_REVIEW') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 pt-32 pb-20 flex items-center justify-center">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 max-w-md text-center shadow-xl">
          <Clock className="w-16 h-16 text-blue-700 mx-auto mb-4 animate-pulse" />
          <h2 className="text-2xl font-black text-slate-900 mb-2">Booking Belum Disetujui</h2>
          <p className="text-slate-600 text-sm mb-6 font-normal leading-relaxed">
            Permintaan booking <strong className="text-blue-700">#{booking.bookingCode}</strong> masih dalam peninjauan admin. Pembayaran baru dapat dilakukan setelah booking disetujui.
          </p>
          <Link
            to="/dashboard"
            className="w-full block py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-extrabold rounded-2xl shadow-md transition-all text-sm"
          >
            Kembali ke Dashboard Saya
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-28 pb-20 font-sans selection:bg-blue-600 selection:text-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Back Link & Invoice Button */}
        <div className="flex items-center justify-between mb-6">
          <Link to="/dashboard" className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-700 text-xs font-bold transition-colors">
            <ArrowLeft className="w-4 h-4" /> Kembali ke Dashboard
          </Link>

          <button
            onClick={handleViewInvoice}
            className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Lihat Invoice Registrasi Awal</span>
          </button>
        </div>

        {/* Header Title */}
        <div className="mb-8">
          <span className="text-xs font-extrabold uppercase tracking-widest text-blue-800 bg-blue-100 border border-blue-200 px-4 py-1.5 rounded-full">
            TAHAP 1: REGISTRASI AWAL
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mt-3">
            Pembayaran Registrasi Awal Kunjungan
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm mt-1">
            Kode Booking: <span className="font-mono font-extrabold text-blue-700">{booking?.bookingCode}</span> | Instansi: <strong className="text-slate-800">{booking?.schoolName}</strong>
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Column: Official Bank Destination Account */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl">
              <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-700" />
                Rekening Resmi Tujuan Transfer
              </h3>

              {/* Amount Box */}
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 mb-5">
                <span className="text-[11px] uppercase font-bold text-blue-800 block mb-1">
                  NOMINAL REGISTRASI AWAL:
                </span>
                <span className="text-3xl font-black text-blue-700 font-mono">
                  Rp 100.000
                </span>
                <span className="text-[11px] text-slate-600 block mt-1">
                  (Biaya flat per booking rombongan sekolah)
                </span>
              </div>

              {/* Bank Details */}
              <div className="space-y-3 text-xs sm:text-sm">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block text-[11px] font-bold">NAMA BANK:</span>
                  <span className="font-extrabold text-slate-900 text-base">{officialAccount.bank} (Bank Negara Indonesia)</span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-slate-500 block text-[11px] font-bold">NOMOR REKENING:</span>
                    <span className="font-mono font-black text-blue-700 text-xl">{officialAccount.accountNumber}</span>
                  </div>
                  <button
                    onClick={handleCopyAccount}
                    className="p-2 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-700 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
                    title="Salin Nomor Rekening"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Tersalin' : 'Salin'}</span>
                  </button>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block text-[11px] font-bold">PEMILIK REKENING:</span>
                  <span className="font-extrabold text-slate-900">{officialAccount.accountName}</span>
                </div>
              </div>

              {/* Reminder Box */}
              <div className="mt-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                <strong>Ketentuan Dua Tahap:</strong> Pembayaran ini khusus untuk <strong>Registrasi Awal</strong>. Biaya peserta ({booking?.studentCount} Siswa × tarif paket) dibayarkan langsung di lokasi pada hari kunjungan berdasarkan siswa yang hadir. Guru dan pendamping gratis.
              </div>
            </div>
          </div>

          {/* Right Column: Upload Proof Form */}
          <div className="lg:col-span-7">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xl">
              <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                <Upload className="w-5 h-5 text-blue-700" />
                Upload Bukti Transfer Registrasi
              </h3>

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nama Pengirim / Pemilik Rekening Pengirim *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Budi Santoso (Bendahara Sekolah)"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-2xl py-3 px-4 text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Bank Pengirim (Asal Transfer)
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: BRI, Mandiri, BCA, BNI"
                      value={senderBank}
                      onChange={(e) => setSenderBank(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-2xl py-3 px-4 text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Tanggal Transfer *
                    </label>
                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-2xl py-3 px-4 text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nominal Transfer (Terkunci Registrasi Awal)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="Rp 100.000"
                    className="w-full bg-slate-100 border border-slate-300 rounded-2xl py-3 px-4 text-slate-700 font-mono font-bold text-sm cursor-not-allowed"
                  />
                </div>

                {/* File Upload & Preview */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    File Bukti Transfer (JPG, PNG, PDF max 5MB) *
                  </label>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/jpg,application/pdf"
                    onChange={handleFileChange}
                    className="w-full text-xs text-slate-700 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-700 file:text-white hover:file:bg-blue-800 cursor-pointer bg-slate-50 p-2 rounded-2xl border border-slate-300"
                  />

                  {/* Image Preview */}
                  {proofPreview && (
                    <div className="mt-4 p-2 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                      <p className="text-xs text-slate-600 mb-2 font-bold">Preview Bukti Transfer:</p>
                      <img
                        src={proofPreview}
                        alt="Preview Bukti"
                        className="max-h-56 mx-auto rounded-xl object-contain border border-slate-200"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full py-4 bg-blue-700 hover:bg-blue-800 text-white font-black rounded-2xl text-base shadow-md shadow-blue-600/30 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-6"
                >
                  {uploading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>
                      <Upload className="w-5 h-5" />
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
