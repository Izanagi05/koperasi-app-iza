import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Coins,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  UploadCloud,
  Wallet,
  X,
} from "lucide-react";
import type { LegacyMemberFormValues } from "./LegacyMemberForm";

export type CashSource = "BANK" | "KAS_TUNAI";

export interface ParsedMemberRow
  extends Omit<LegacyMemberFormValues, "tanggal_bergabung"> {
  rowNumber: number;
  tanggal_bergabung: string;
  simpanan_pokok: number;
  simpanan_wajib: number;
  simpanan_sukarela: number;
  sumber_dana: CashSource;
  sinkron_keuangan: boolean;
  status: "valid" | "warning" | "error";
  validationNotes: string[];
}

interface CsvImportOptions {
  syncToCashBalance: boolean;
  defaultCashSource: CashSource;
}

interface MemberCsvImportTabProps {
  existingNik: string[];
  onImportLegacyMembers?: (
    rows: ParsedMemberRow[],
    options: CsvImportOptions,
  ) => Promise<boolean | void>;
  onDone: () => void;
}

const CSV_HEADERS = [
  "nomor_anggota",
  "nama_lengkap",
  "nik",
  "nomor_telepon",
  "email",
  "alamat",
  "pekerjaan",
  "nama_perusahaan",
  "jabatan",
  "alamat_pekerjaan",
  "tempat_lahir",
  "tanggal_lahir",
  "jenis_kelamin",
  "tanggal_bergabung",
  "simpanan_pokok",
  "simpanan_wajib",
  "simpanan_sukarela",
  "sumber_dana",
];

const formatRupiah = (value: number) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const parseNominal = (value: string) => {
  const parsed = Number(value.replace(/[^\d-]/g, ""));
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
};

const parseCsv = (content: string): string[][] => {
  const firstLine = content.split(/\r?\n/)[0] || "";
  const delimiter = firstLine.includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const next = content[i + 1];

    if (char === '"' && quoted && next === '"') {
      value += '"';
      i++;
      continue;
    }

    if (char === '"') {
      quoted = !quoted;
      continue;
    }

    if (char === delimiter && !quoted) {
      row.push(value.trim());
      value = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i++;

      row.push(value.trim());

      if (row.some(Boolean)) {
        rows.push(row);
      }

      row = [];
      value = "";
      continue;
    }

    value += char;
  }

  row.push(value.trim());

  if (row.some(Boolean)) {
    rows.push(row);
  }

  return rows;
};

const normalizeHeader = (value: string) =>
  value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

const parseMemberCsv = (
  content: string,
  existingNik: string[],
): ParsedMemberRow[] => {
  const matrix = parseCsv(content);

  if (matrix.length < 2) return [];

  const headers = matrix[0].map(normalizeHeader);
  const usedNik = new Set(existingNik);

  const getValue = (cells: string[], key: string) => {
    const index = headers.indexOf(key);
    return index === -1 ? "" : cells[index] || "";
  };

  return matrix.slice(1).map((cells, index) => {
    const nama = getValue(cells, "nama_lengkap");
    const nik = getValue(cells, "nik");
    const validationNotes: string[] = [];
    let status: ParsedMemberRow["status"] = "valid";

    if (!nama) {
      validationNotes.push("Nama lengkap wajib diisi.");
      status = "error";
    }

    if (!/^\d{16}$/.test(nik)) {
      validationNotes.push("NIK harus terdiri dari 16 digit.");
      status = "error";
    } else if (usedNik.has(nik)) {
      validationNotes.push("NIK sudah terdaftar atau duplikat.");
      status = "error";
    }

    if (nik) usedNik.add(nik);

    const nomorAnggota = getValue(cells, "nomor_anggota");

    if (!nomorAnggota && status !== "error") {
      validationNotes.push("Nomor anggota akan dibuat sistem.");
      status = "warning";
    }

    return {
      rowNumber: index + 2,
      nomor_anggota: nomorAnggota,
      nama_lengkap: nama,
      nik,
      tempat_lahir: getValue(cells, "tempat_lahir"),
      tanggal_lahir: getValue(cells, "tanggal_lahir"),
      jenis_kelamin: getValue(cells, "jenis_kelamin"),
      alamat: getValue(cells, "alamat"),
      nomor_telepon: getValue(cells, "nomor_telepon"),
      email: getValue(cells, "email"),
      pekerjaan: getValue(cells, "pekerjaan"),
      nama_perusahaan: getValue(cells, "nama_perusahaan"),
      jabatan: getValue(cells, "jabatan"),
      alamat_pekerjaan: getValue(cells, "alamat_pekerjaan"),
      tanggal_bergabung: getValue(cells, "tanggal_bergabung"),
      simpanan_pokok: parseNominal(
        getValue(cells, "simpanan_pokok"),
      ),
      simpanan_wajib: parseNominal(
        getValue(cells, "simpanan_wajib"),
      ),
      simpanan_sukarela: parseNominal(
        getValue(cells, "simpanan_sukarela"),
      ),
      sumber_dana:
        getValue(cells, "sumber_dana").toUpperCase() === "KAS_TUNAI"
          ? "KAS_TUNAI"
          : "BANK",
      sinkron_keuangan: true,
      status,
      validationNotes,
    };
  });
};

const downloadCsvTemplate = () => {
  const blob = new Blob(
    ["\uFEFF", `${CSV_HEADERS.join(",")}\n`],
    { type: "text/csv;charset=utf-8;" },
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "template-anggota-koperasi.csv";
  link.click();

  URL.revokeObjectURL(url);
};

export default function MemberCsvImportTab({
  existingNik,
  onImportLegacyMembers,
  onDone,
}: MemberCsvImportTabProps) {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parseResult, setParseResult] = useState<ParsedMemberRow[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parseError, setParseError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [previewFilter, setPreviewFilter] = useState<
    "ALL" | "VALID" | "WARNING" | "ERROR"
  >("ALL");
  const [previewSearch, setPreviewSearch] = useState("");
  const [syncCashSetting, setSyncCashSetting] = useState(true);
  const [cashSourceSetting, setCashSourceSetting] =
    useState<CashSource>("BANK");

  const validCount = parseResult.filter(
    (row) => row.status !== "error",
  ).length;

  const warningCount = parseResult.filter(
    (row) => row.status === "warning",
  ).length;

  const errorCount = parseResult.filter(
    (row) => row.status === "error",
  ).length;

  const totalSimpananPokok = parseResult.reduce(
    (sum, row) => sum + row.simpanan_pokok,
    0,
  );

  const totalSimpananWajib = parseResult.reduce(
    (sum, row) => sum + row.simpanan_wajib,
    0,
  );

  const totalAllSavings = parseResult.reduce(
    (sum, row) =>
      sum +
      row.simpanan_pokok +
      row.simpanan_wajib +
      row.simpanan_sukarela,
    0,
  );

  const filteredPreviewRows = useMemo(() => {
    const query = previewSearch.trim().toLowerCase();

    return parseResult.filter((row) => {
      if (
        previewFilter === "VALID" &&
        row.status !== "valid"
      ) {
        return false;
      }

      if (
        previewFilter === "WARNING" &&
        row.status !== "warning"
      ) {
        return false;
      }

      if (
        previewFilter === "ERROR" &&
        row.status !== "error"
      ) {
        return false;
      }

      if (!query) return true;

      return (
        row.nama_lengkap.toLowerCase().includes(query) ||
        row.nik.includes(query) ||
        row.nomor_telepon.includes(query) ||
        row.nomor_anggota.toLowerCase().includes(query)
      );
    });
  }, [parseResult, previewFilter, previewSearch]);

  const resetCsv = () => {
    setCsvFile(null);
    setParseResult([]);
    setParseError("");
    setSubmitError("");
    setPreviewFilter("ALL");
    setPreviewSearch("");
    setIsDragging(false);
  };

  const handleFileSelect = async (file: File | null) => {
    if (!file) return;

    setCsvFile(file);
    setParseResult([]);
    setParseError("");
    setSubmitError("");
    setIsParsing(true);

    try {
      if (!file.name.toLowerCase().endsWith(".csv")) {
        throw new Error("Gunakan file dengan format .csv.");
      }

      const content = await file.text();
      const result = parseMemberCsv(content, existingNik);

      if (result.length === 0) {
        throw new Error("Tidak ditemukan data anggota pada CSV.");
      }

      setParseResult(result);
    } catch (error: unknown) {
      setParseError(
        error instanceof Error
          ? error.message
          : "Gagal membaca file CSV.",
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleExecuteCsvImport = async () => {
    if (!onImportLegacyMembers) {
      setSubmitError("Action impor CSV belum dihubungkan.");
      return;
    }

    const validRows = parseResult.filter(
      (row) => row.status !== "error",
    );

    if (validRows.length === 0) {
      setSubmitError("Tidak ada data valid untuk diimpor.");
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError("");

      const result = await onImportLegacyMembers(validRows, {
        syncToCashBalance: syncCashSetting,
        defaultCashSource: cashSourceSetting,
      });

      if (result !== false) {
        onDone();
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Impor anggota gagal diproses.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#F0F7F4] border border-[#C5DDD2] rounded-2xl p-4">
        <div>
          <h4 className="font-bold text-[#075D20] text-sm flex items-center gap-1.5">
            <FileSpreadsheet size={18} />
            Format Lembar Kerja Impor Anggota
          </h4>
          <p className="text-[#3A5245] text-xs mt-0.5">
            Gunakan template agar format kolom identitas dan
            riwayat simpanan sesuai standar sistem.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={downloadCsvTemplate}
          className="flex items-center gap-1.5 border-[#075D20] text-[#075D20] bg-white"
        >
          <Download size={14} />
          Template CSV
        </Button>
      </div>

      {!csvFile ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            void handleFileSelect(
              event.dataTransfer.files?.[0] || null,
            );
          }}
          className={`border-2 border-dashed rounded-2xl p-7 text-center transition-all ${
            isDragging
              ? "border-[#075D20] bg-[#EBF6F1]"
              : "border-[#CBD7CF] bg-[#F8FAF7] hover:border-[#075D20]"
          }`}
        >
          <input
            id="member-csv-upload"
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => {
              void handleFileSelect(
                event.target.files?.[0] || null,
              );
              event.currentTarget.value = "";
            }}
          />

          <div className="w-12 h-12 rounded-2xl bg-[#E2EFE8] text-[#075D20] flex items-center justify-center mx-auto mb-3">
            <UploadCloud size={24} />
          </div>

          <p className="text-sm font-bold text-[#17211C]">
            Tarik & Lepaskan File CSV di Sini
          </p>

          <p className="text-xs text-[#526158] mt-1">
            atau{" "}
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("member-csv-upload")
                  ?.click()
              }
              className="text-[#075D20] underline font-semibold"
            >
              klik untuk memilih file
            </button>
          </p>

          <p className="text-[11px] text-[#7A857F] mt-2">
            Format file yang didukung: .csv
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between p-3.5 bg-white border border-[#DCE3DE] rounded-2xl">
          <div className="flex items-center gap-3 min-w-0">
            <FileSpreadsheet
              size={22}
              className="text-emerald-700 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-bold text-[#17211C] text-xs truncate">
                {csvFile.name}
              </div>
              <div className="text-[11px] text-[#526158]">
                {(csvFile.size / 1024).toFixed(1)} KB
                {parseResult.length > 0 &&
                  ` • ${parseResult.length} baris terbaca`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={resetCsv}
            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
            title="Hapus berkas"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {isParsing && (
        <div className="p-5 rounded-2xl bg-white border border-[#DCE3DE] text-center space-y-2">
          <RefreshCw
            size={24}
            className="animate-spin text-[#075D20] mx-auto"
          />
          <p className="font-semibold text-xs text-[#17211C]">
            Membaca dan memvalidasi CSV...
          </p>
        </div>
      )}

      {parseError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
          <AlertCircle size={16} />
          <span className="text-[11px]">{parseError}</span>
        </div>
      )}

      {submitError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
          <AlertCircle size={16} />
          <span className="text-[11px]">{submitError}</span>
        </div>
      )}

      {parseResult.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 bg-white border border-[#DCE3DE] rounded-2xl">
              <div className="text-[11px] text-[#7A857F]">
                Total Anggota
              </div>
              <div className="text-lg font-black text-[#17211C] mt-1">
                {parseResult.length}{" "}
                <span className="text-xs font-normal">Orang</span>
              </div>
              <div className="text-[10px] mt-1 flex gap-2 flex-wrap">
                <span className="text-emerald-700 font-semibold">
                  {validCount} valid
                </span>
                {warningCount > 0 && (
                  <span className="text-amber-700 font-semibold">
                    {warningCount} catatan
                  </span>
                )}
                {errorCount > 0 && (
                  <span className="text-rose-700 font-semibold">
                    {errorCount} galat
                  </span>
                )}
              </div>
            </div>

            <div className="p-3.5 bg-white border border-[#DCE3DE] rounded-2xl">
              <div className="text-[11px] text-[#7A857F] flex justify-between">
                Simpanan Pokok
                <Coins size={14} />
              </div>
              <div className="text-lg font-black text-[#17211C] mt-1">
                {formatRupiah(totalSimpananPokok)}
              </div>
            </div>

            <div className="p-3.5 bg-white border border-[#DCE3DE] rounded-2xl">
              <div className="text-[11px] text-[#7A857F] flex justify-between">
                Simpanan Wajib
                <Wallet size={14} />
              </div>
              <div className="text-lg font-black text-[#17211C] mt-1">
                {formatRupiah(totalSimpananWajib)}
              </div>
            </div>

            <div className="p-3.5 bg-[#F0F7F4] border border-[#C5DDD2] rounded-2xl">
              <div className="text-[11px] text-[#075D20] font-bold flex justify-between">
                Total Simpanan
                <Coins size={14} />
              </div>
              <div className="text-lg font-black text-[#075D20] mt-1">
                {formatRupiah(totalAllSavings)}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(
                [
                  ["ALL", "Semua", parseResult.length],
                  ["VALID", "Valid", validCount],
                  ["WARNING", "Catatan", warningCount],
                  ["ERROR", "Galat", errorCount],
                ] as const
              )
                .filter(
                  ([filter]) =>
                    filter === "ALL" ||
                    (filter === "VALID" && validCount > 0) ||
                    (filter === "WARNING" && warningCount > 0) ||
                    (filter === "ERROR" && errorCount > 0),
                )
                .map(([filter, label, count]) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setPreviewFilter(filter)}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-xs whitespace-nowrap ${
                      previewFilter === filter
                        ? "bg-[#17211C] text-white"
                        : "bg-[#F4F7F5] text-[#526158]"
                    }`}
                  >
                    {label} ({count})
                  </button>
                ))}
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A857F]"
              />
              <input
                type="text"
                placeholder="Cari nama, NIK, atau no. HP..."
                value={previewSearch}
                onChange={(event) =>
                  setPreviewSearch(event.target.value)
                }
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#DCE3DE] text-xs focus:border-[#075D20] focus:outline-none bg-white"
              />
            </div>
          </div>

          <div className="border border-[#DCE3DE] rounded-2xl overflow-hidden bg-white">
            <div className="max-h-64 overflow-auto">
              <table className="w-full min-w-[1050px] text-left border-collapse text-xs">
                <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE] text-[#526158] font-bold sticky top-0 z-10">
                  <tr>
                    <th className="py-2.5 px-3">No</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">No. Anggota</th>
                    <th className="py-2.5 px-3">Nama Lengkap</th>
                    <th className="py-2.5 px-3">NIK</th>
                    <th className="py-2.5 px-3">No. HP</th>
                    <th className="py-2.5 px-3 text-right">
                      Simp. Pokok
                    </th>
                    <th className="py-2.5 px-3 text-right">
                      Simp. Wajib
                    </th>
                    <th className="py-2.5 px-3 text-right">
                      Sukarela
                    </th>
                    <th className="py-2.5 px-3">Metode</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredPreviewRows.map((row) => (
                    <tr
                      key={row.rowNumber}
                      className="hover:bg-[#F8FAF7]"
                    >
                      <td className="py-2 px-3 font-mono text-[#7A857F]">
                        {row.rowNumber}
                      </td>

                      <td className="py-2 px-3">
                        {row.status === "valid" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800">
                            <CheckCircle2 size={11} />
                            Siap
                          </span>
                        )}
                        {row.status === "warning" && (
                          <span
                            title={row.validationNotes.join(", ")}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800"
                          >
                            <AlertTriangle size={11} />
                            Catatan
                          </span>
                        )}
                        {row.status === "error" && (
                          <span
                            title={row.validationNotes.join(", ")}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-800"
                          >
                            <AlertCircle size={11} />
                            Galat
                          </span>
                        )}
                      </td>

                      <td className="py-2 px-3 font-mono text-[#526158]">
                        {row.nomor_anggota || "Otomatis"}
                      </td>

                      <td className="py-2 px-3 font-semibold text-[#17211C]">
                        {row.nama_lengkap}
                        {row.validationNotes.length > 0 && (
                          <div className="text-[10px] font-normal text-amber-700">
                            {row.validationNotes.join(" • ")}
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-3 font-mono">
                        {row.nik}
                      </td>

                      <td className="py-2 px-3">
                        {row.nomor_telepon || "-"}
                      </td>

                      <td className="py-2 px-3 text-right font-mono">
                        {formatRupiah(row.simpanan_pokok)}
                      </td>

                      <td className="py-2 px-3 text-right font-mono">
                        {formatRupiah(row.simpanan_wajib)}
                      </td>

                      <td className="py-2 px-3 text-right font-mono">
                        {formatRupiah(row.simpanan_sukarela)}
                      </td>

                      <td className="py-2 px-3">
                        {row.sumber_dana}
                      </td>
                    </tr>
                  ))}

                  {filteredPreviewRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={10}
                        className="py-8 text-center text-[#7A857F]"
                      >
                        Tidak ada data yang cocok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-3.5 bg-[#F8FAF7] border border-[#DCE3DE] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={syncCashSetting}
                onChange={(event) =>
                  setSyncCashSetting(event.target.checked)
                }
                className="w-4 h-4 rounded accent-[#075D20]"
              />
              <span>
                <span className="font-bold text-xs text-[#17211C] block">
                  Sinkronisasikan Mutasi ke Buku Kas & Bank
                </span>
                <span className="text-[11px] text-[#526158]">
                  Sertakan pencatatan simpanan historis ke keuangan.
                </span>
              </span>
            </label>

            {syncCashSetting && (
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-[#526158]">
                  Sumber:
                </span>
                <select
                  value={cashSourceSetting}
                  onChange={(event) =>
                    setCashSourceSetting(
                      event.target.value as CashSource,
                    )
                  }
                  className="px-3 py-1.5 rounded-xl border border-[#DCE3DE] bg-white text-xs font-semibold"
                >
                  <option value="BANK">Rekening Bank</option>
                  <option value="KAS_TUNAI">Kas Tunai</option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-3 border-t border-[#F0F3EF]">
        <Button
          variant="secondary"
          size="sm"
          type="button"
          onClick={onDone}
        >
          Tutup
        </Button>

        <Button
          variant="primary"
          size="sm"
          disabled={
            !onImportLegacyMembers ||
            validCount === 0 ||
            isSubmitting
          }
          onClick={handleExecuteCsvImport}
          className="flex items-center gap-1.5"
        >
          {isSubmitting ? "Memproses..." : `Proses & Simpan ${validCount} Data`}
        </Button>
      </div>
    </div>
  );
}