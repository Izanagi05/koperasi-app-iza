import React from "react";
import { Compass, MapPin, Phone } from "lucide-react";
import type { CmsContactPayload } from "@/services/api/cmsApi";
import LeafletMap from "@/components/ui/LeafletMap";

interface CmsTabContactProps {
  contact: CmsContactPayload;
  onChange: (updated: CmsContactPayload) => void;
}

export const CmsTabContact: React.FC<CmsTabContactProps> = ({
  contact,
  onChange,
}) => {
  return (
    <div className="space-y-6">
      {/* Bagian 1: Informasi Kontak */}
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <Phone className="w-5 h-5 text-emerald-700" />
            <span>Informasi Kontak & Jam Operasional Sekretariat</span>
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Saluran komunikasi resmi yang ditampilkan di kartu kontak publik.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#17211C] mb-1">
              Alamat Lengkap Kantor Sekretariat
            </label>
            <textarea
              rows={2}
              value={contact.address || ""}
              onChange={(e) =>
                onChange({ ...contact, address: e.target.value })
              }
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Nomor Telepon Kantor
              </label>
              <input
                type="text"
                value={contact.phone || ""}
                onChange={(e) =>
                  onChange({ ...contact, phone: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                WhatsApp Sekretariat
              </label>
              <input
                type="text"
                value={contact.whatsapp || ""}
                onChange={(e) =>
                  onChange({ ...contact, whatsapp: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Alamat Email Resmi
              </label>
              <input
                type="email"
                value={contact.email || ""}
                onChange={(e) =>
                  onChange({ ...contact, email: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#17211C] mb-1">
              Jam Operasional Layanan
            </label>
            <input
              type="text"
              value={contact.operating_hours || ""}
              onChange={(e) =>
                onChange({ ...contact, operating_hours: e.target.value })
              }
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* Bagian 2: Pengaturan Peta Lokasi & Leaflet Map Interaktif */}
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-700" />
              <span>Pengaturan Peta Lokasi & Navigasi Interaktif (Leaflet Map)</span>
            </h2>
            <p className="text-xs text-[#526158] mt-0.5">
              Geser pin di peta atau cari lokasi untuk memperbarui koordinat GPS secara akurat.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 self-start sm:self-auto shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>Interactive Map Config</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Judul Penanda di Peta (Map Title)
              </label>
              <input
                type="text"
                value={contact.map_title || ""}
                onChange={(e) =>
                  onChange({ ...contact, map_title: e.target.value })
                }
                placeholder="Kantor Koperasi Peduli Buruh Migran"
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Patokan / Keterangan Lokasi Peta (Map Address)
              </label>
              <input
                type="text"
                value={contact.map_address || ""}
                onChange={(e) =>
                  onChange({ ...contact, map_address: e.target.value })
                }
                placeholder="Contoh: Perumahan Wijaya Kusuma Blok C1 No. 44 (Sebelah Balai Warga)"
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Tautan Google Maps / Rute Eksternal
              </label>
              <input
                type="url"
                value={contact.google_maps_url || ""}
                onChange={(e) =>
                  onChange({ ...contact, google_maps_url: e.target.value })
                }
                placeholder="https://maps.google.com/..."
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Latitude (Garis Lintang)
              </label>
              <input
                type="number"
                step="any"
                value={
                  contact.latitude !== undefined && contact.latitude !== null
                    ? contact.latitude
                    : -6.4633
                }
                onChange={(e) =>
                  onChange({
                    ...contact,
                    latitude: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-mono font-bold text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Longitude (Garis Bujur)
              </label>
              <input
                type="number"
                step="any"
                value={
                  contact.longitude !== undefined && contact.longitude !== null
                    ? contact.longitude
                    : 108.4527
                }
                onChange={(e) =>
                  onChange({
                    ...contact,
                    longitude: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-mono font-bold text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#17211C]">
                Preview & Titik Pin Interaktif (Bisa Cari Lokasi atau Drag Pin)
              </label>
              <span className="text-[11px] text-stone-500 font-mono">
                Posisi: {contact.latitude ?? -6.4633},{" "}
                {contact.longitude ?? 108.4527}
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden border border-stone-300 shadow-sm">
              <LeafletMap
                latitude={contact.latitude ?? -6.4633}
                longitude={contact.longitude ?? 108.4527}
                zoom={contact.zoom ?? 16}
                title={
                  contact.map_title || "Kantor Koperasi Peduli Buruh Migran"
                }
                address={
                  contact.map_address ||
                  contact.address ||
                  "Karangampel Indramayu"
                }
                operatingHours={contact.operating_hours}
                interactive={true}
                showSearch={true}
                initialSearchQuery={
                  contact.map_address ||
                  contact.address ||
                  "Karangampel Indramayu"
                }
                height="380px"
                onChange={({ latitude, longitude, zoom }) => {
                  onChange({
                    ...contact,
                    latitude,
                    longitude,
                    zoom: zoom ?? contact.zoom ?? 16,
                  });
                }}
              />
            </div>

            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-600 flex items-center gap-2 mt-2">
              <Compass className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                <strong>Petunjuk Penggunaan Peta:</strong> Klik atau geser pin bulat hijau pada peta ke titik lokasi kantor yang tepat. Koordinat Latitude dan Longitude otomatis diperbarui secara instan.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
