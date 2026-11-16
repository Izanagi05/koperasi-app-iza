import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { TextInput, TextArea, Field } from '@/components/common/Field';
import { IconCheck, IconBuilding } from '@/components/ui/Icons';
import { apiRequest } from '@/services/api/client';

interface TambahAnggotaManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const TambahAnggotaManualModal: React.FC<TambahAnggotaManualModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [namaLengkap, setNamaLengkap] = useState('');
  const [nik, setNik] = useState('');
  const [nomorTelepon, setNomorTelepon] = useState('');
  const [email, setEmail] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('Laki-laki');
  const [alamat, setAlamat] = useState('');
  const [pekerjaan, setPekerjaan] = useState('');
  const [setoranAwalTunai, setSetoranAwalTunai] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [createdInfo, setCreatedInfo] = useState<{
    nama: string;
    nomorAnggota: string;
    email: string;
    defaultPassword: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap.trim() || !nik.trim() || !nomorTelepon.trim()) {
      setErrorMessage('Nama lengkap, NIK, dan nomor telepon wajib diisi.');
      return;
    }

    if (nik.length !== 16) {
      setErrorMessage('NIK harus 16 digit angka.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const res = await apiRequest<{
        success: boolean;
        message: string;
        data: {
          anggota: {
            id_anggota: number;
            nomor_anggota: string;
            nama_lengkap: string;
          };
          user: {
            email: string;
            defaultPassword?: string;
            default_password?: string;
          };
        };
      }>('/anggota/tambah-manual', {
        method: 'POST',
        body: {
          nama_lengkap: namaLengkap.trim(),
          nik: nik.trim(),
          nomor_telepon: nomorTelepon.trim(),
          email: email.trim() || undefined,
          tempat_lahir: tempatLahir.trim() || undefined,
          tanggal_lahir: tanggalLahir || undefined,
          jenis_kelamin: jenisKelamin,
          alamat: alamat.trim() || undefined,
          pekerjaan: pekerjaan.trim() || undefined,
          setoran_awal_tunai: setoranAwalTunai,
        },
      });

      setCreatedInfo({
        nama: res.data?.anggota?.nama_lengkap || namaLengkap,
        nomorAnggota: res.data?.anggota?.nomor_anggota || '-',
        email: res.data?.user?.email || email,
        defaultPassword:
          res.data?.user?.default_password ||
          res.data?.user?.defaultPassword ||
          'Kop' + (tanggalLahir ? tanggalLahir.split('-').reverse().join('') : '123456'),
      });

      onSuccess();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal menambahkan anggota manual.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetAndClose = () => {
    setNamaLengkap('');
    setNik('');
    setNomorTelepon('');
    setEmail('');
    setTempatLahir('');
    setTanggalLahir('');
    setAlamat('');
    setPekerjaan('');
    setSetoranAwalTunai(true);
    setCreatedInfo(null);
    setErrorMessage('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleResetAndClose}
      title="Tambah Anggota Manual (Walk-in Kasir)"
    >
      {createdInfo ? (
        <div className="space-y-5 p-2">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-800">
              <IconCheck size={20} className="text-emerald-600" />
              Anggota Berhasil Didaftarkan & Langsung Aktif (Level 1)
            </div>
            <p className="text-xs text-emerald-700 leading-relaxed">
              Setoran awal Simpanan Pokok Rp 100.000 tunai telah dicatat ke kas koperasi. Berikan kredensial berikut kepada anggota:
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#526158]">Nama Anggota:</span>
              <span className="font-bold text-[#17211C]">{createdInfo.nama}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526158]">Nomor Anggota Resmi:</span>
              <span className="font-mono font-bold text-emerald-700">{createdInfo.nomorAnggota}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526158]">Email Akun:</span>
              <span className="font-mono text-[#17211C]">{createdInfo.email}</span>
            </div>
            <div className="flex justify-between items-center bg-amber-50 p-2 rounded-lg border border-amber-200">
              <span className="text-amber-900 font-semibold">Password Default:</span>
              <span className="font-mono font-bold text-amber-900 text-sm tracking-wider">
                {createdInfo.defaultPassword}
              </span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="primary" size="sm" onClick={handleResetAndClose}>
              Selesai & Tutup
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <IconBuilding size={18} className="text-emerald-700 shrink-0" />
            <span>
              Gunakan form ini untuk pendaftaran langsung calon anggota yang datang ke kantor (membawa KTP dan Rp 100.000 tunai).
            </span>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama Lengkap Sesuai KTP *">
              <TextInput
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                placeholder="cth. Ahmad Fauzi"
                required
              />
            </Field>

            <Field label="NIK (Nomor Induk Kependudukan) *">
              <TextInput
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                placeholder="16 digit angka NIK"
                maxLength={16}
                required
              />
            </Field>

            <Field label="Nomor Telepon / WhatsApp *">
              <TextInput
                value={nomorTelepon}
                onChange={(e) => setNomorTelepon(e.target.value)}
                placeholder="cth. 081234567890"
                required
              />
            </Field>

            <Field label="Email (Opsional)">
              <TextInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Opsional (auto-generate jika kosong)"
              />
            </Field>

            <Field label="Tempat Lahir">
              <TextInput
                value={tempatLahir}
                onChange={(e) => setTempatLahir(e.target.value)}
                placeholder="cth. Jakarta"
              />
            </Field>

            <Field label="Tanggal Lahir">
              <TextInput
                type="date"
                value={tanggalLahir}
                onChange={(e) => setTanggalLahir(e.target.value)}
              />
            </Field>

            <Field label="Jenis Kelamin">
              <select
                value={jenisKelamin}
                onChange={(e) => setJenisKelamin(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-white border border-[#DCE3DE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#09A46E]/30"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </Field>

            <Field label="Pekerjaan">
              <TextInput
                value={pekerjaan}
                onChange={(e) => setPekerjaan(e.target.value)}
                placeholder="cth. Karyawan Swasta / Wiraswasta"
              />
            </Field>
          </div>

          <Field label="Alamat Domisili">
            <TextArea
              rows={2}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Alamat tempat tinggal saat ini"
            />
          </Field>

          {/* Option: Setoran Awal Tunai */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={setoranAwalTunai}
                onChange={(e) => setSetoranAwalTunai(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded text-[#09A46E] focus:ring-[#09A46E]"
              />
              <div className="text-xs">
                <span className="font-bold text-amber-900 block">
                  Setoran Awal Simpanan Pokok Tunai Diterima (Rp 100.000)
                </span>
                <span className="text-[#526158]">
                  Jika dicentang, status anggota langsung <strong>Aktif (Level 1)</strong>, Simpanan Pokok Rp 100.000 langsung tercatat lunas ke buku kas, dan Simpanan Wajib langsung terbuka.
                </span>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleResetAndClose} disabled={isLoading}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={isLoading}
              loadingText="Menyimpan..."
            >
              Simpan & Aktifkan Anggota
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

