<?php

namespace Database\Seeders;

use App\Models\CmsContent;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CmsContentSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {

            /*
            |--------------------------------------------------------------------------
            | 1. CMS Branding
            |--------------------------------------------------------------------------
            */

            $brandingData = [
                'logo_url' => '/assets/logo.png',
                'site_title' => 'Koperasi Buruh Migran',
                'tagline' => 'Peduli Buruh Migran Indramayu',
                'favicon_url' => null,
            ];

            /*
            |--------------------------------------------------------------------------
            | 2. CMS Hero
            |--------------------------------------------------------------------------
            */

            $heroData = [
                'badge' => 'Koperasi Konsumen Berizin Akta No. 29/2023',
                'title_line1' => 'Koperasi Peduli',
                'title_highlight' => 'BURUH MIGRAN',
                'title_line2' => 'INDRAMAYU.',
                'description' => 'Wadah ekonomi bersama berlandaskan Pancasila, UUD 1945, dan asas kekeluargaan untuk meningkatkan kesejahteraan purna PMI, keluarga, dan masyarakat desa secara berkelanjutan.',
                'cta_text' => 'Daftar Calon Anggota',
                'image_url' => 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=1060&fit=crop&crop=top&auto=format',
                'member_count_badge' => '500+ Anggota Aktif',
                'tagline_badge' => 'Pemberdayaan Purna PMI & Desa',
                'is_active' => true,
            ];

            /*
            |--------------------------------------------------------------------------
            | 3. CMS About & Missions
            |--------------------------------------------------------------------------
            */

            $missionsData = [
                [
                    'mission_order' => 1,
                    'num_label' => '01',
                    'title' => 'Profesionalisme Pengelola',
                    'description' => 'Meningkatkan profesionalisme pengelola koperasi yang terdiri dari pengurus, pengawas, dan karyawan dalam tata kelola modern dan berintegritas.',
                    'tag' => 'Tata Kelola Amanah',
                    'is_active' => true,
                ],
                [
                    'mission_order' => 2,
                    'num_label' => '02',
                    'title' => 'Partisipasi Aktif Anggota',
                    'description' => 'Meningkatkan partisipasi aktif seluruh anggota sebagai pemilik sekaligus pengguna utama jasa dan layanan koperasi.',
                    'tag' => 'Demokrasi Ekonomi',
                    'is_active' => true,
                ],
                [
                    'mission_order' => 3,
                    'num_label' => '03',
                    'title' => 'Pelayanan & Usaha Produktif',
                    'description' => 'Meningkatkan pelayanan pembiayaan simpan pinjam dan pengembangan unit usaha produktif koperasi secara berkelanjutan.',
                    'tag' => 'Kemandirian Finansial',
                    'is_active' => true,
                ],
                [
                    'mission_order' => 4,
                    'num_label' => '04',
                    'title' => 'Kerjasama Usaha Strategis',
                    'description' => 'Melakukan kerjasama usaha yang saling menguntungkan dengan mitra kerja dan pemangku kepentingan demi ekspansi ekonomi komunitas.',
                    'tag' => 'Kolaborasi Luas',
                    'is_active' => true,
                ],
            ];

            $aboutData = [
                'badge' => '( Profil Koperasi & Legalitas )',
                'headline' => 'Wadah Gotong Royong & Kemandirian Ekonomi Bersama',
                'description' => 'Koperasi Konsumen Desa Peduli Buruh Migran Indramayu hadir sebagai wadah ekonomi bersama yang didirikan berdasarkan Akta Pendirian Nomor 29 tanggal 17 Mei 2023 dan berlokasi di Desa Juntinyuat, Kecamatan Juntinyuat, Kabupaten Indramayu. Berlandaskan Pancasila, UUD 1945, dan asas kekeluargaan, koperasi ini berkomitmen untuk meningkatkan kesejahteraan anggota serta masyarakat melalui pelayanan dan pengembangan usaha koperasi yang berkelanjutan. Dengan mengedepankan prinsip keterbukaan, demokrasi, kemandirian, dan partisipasi aktif anggota, koperasi menjadi ruang kolaborasi dalam memperkuat ekonomi masyarakat serta mendukung pemberdayaan komunitas peduli buruh migran di Kabupaten Indramayu.',
                'image_url' => 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=900&auto=format&fit=crop&q=80',
                'image_caption' => 'Legalitas Resmi Berbadan Hukum',
                'legal_number' => 'Akta Pendirian Nomor 29',
                'legal_date' => '17 Mei 2023',
                'jurisdiction' => 'Desa Juntinyuat, Kab. Indramayu',
                'foundation_principle' => 'Pancasila, UUD 1945 & Asas Kekeluargaan',
                'vision' => 'Menjadi Koperasi yang dapat mewujudkan pelayanan yang optimal untuk peningkatan kesejahteraan Anggota Koperasi.',
                'is_active' => true,
                'missions' => $missionsData,
            ];

            /*
            |--------------------------------------------------------------------------
            | 4. CMS Services
            |--------------------------------------------------------------------------
            */

            $servicesData = [
                [
                    'code' => '01',
                    'tag' => 'Pembiayaan Adil',
                    'title' => 'Simpan Pinjam Anggota',
                    'description' => 'Membantu permodalan usaha, biaya pendidikan, dan kebutuhan keluarga anggota tanpa bunga bergulung dan tanpa denda keterlambatan.',
                    'points' => [
                        'Plafon pinjaman mikro adil hingga Rp1.000.000',
                        'Jasa koperasi 2% flat per bulan (tanpa denda harian)',
                        'Akses terbuka setelah simpanan pokok minimal Rp500.000',
                    ],
                    'footer_note' => 'Tersedia bagi Anggota Aktif Koperasi',
                    'order_index' => 1,
                    'is_active' => true,
                ],
                [
                    'code' => '02',
                    'tag' => 'Ekonomi Bersama',
                    'title' => 'Unit Usaha & Niaga Desa',
                    'description' => 'Pengembangan usaha bersama anggota, penyediaan sembako berkualitas, dan etalase komoditas lokal untuk memutar roda ekonomi di kampung halaman.',
                    'points' => [
                        'Penyediaan kebutuhan sembako dengan harga bersahabat',
                        'Fasilitasi etalase pemasaran produk UMKM purna migran',
                        'Sistem kemitraan konsinyasi dan perputaran hasil usaha',
                    ],
                    'footer_note' => 'Mendorong Perputaran Ekonomi Lokal',
                    'order_index' => 2,
                    'is_active' => true,
                ],
                [
                    'code' => '03',
                    'tag' => 'Kapasitas Anggota',
                    'title' => 'Pemberdayaan Purna PMI',
                    'description' => 'Pelatihan kewirausahaan, pembinaan pembukuan keuangan mikro, serta bimbingan usaha agar purna buruh migran berdaya dan mandiri di tanah air.',
                    'points' => [
                        'Pelatihan pengelolaan arus kas usaha mikro dan keluarga',
                        'Pendampingan diversifikasi usaha produktif mandiri',
                        'Jejaring pendampingan dan mentoring sesama purna PMI',
                    ],
                    'footer_note' => 'Mandiri Finansial di Kampung Halaman',
                    'order_index' => 3,
                    'is_active' => true,
                ],
                [
                    'code' => '04',
                    'tag' => 'Advokasi & Edukasi',
                    'title' => 'Informasi & Perlindungan Migran',
                    'description' => 'Penyuluhan migrasi aman (safe migration), pemahaman hak ketenagakerjaan, serta layanan rujukan advokasi perlindungan buruh migran dan keluarganya.',
                    'points' => [
                        'Edukasi prosedur migrasi resmi dan perlindungan hukum',
                        'Konsultasi pemenuhan hak ketenagakerjaan di luar negeri',
                        'Rujukan pendampingan kasus bersama jejaring Migrant CARE',
                    ],
                    'footer_note' => 'Sinergi Komunitas Perlindungan Migran',
                    'order_index' => 4,
                    'is_active' => true,
                ],
                [
                    'code' => '05',
                    'tag' => 'Sinergi Wilayah',
                    'title' => 'Penguatan Ekonomi Desa',
                    'description' => 'Kolaborasi erat bersama Pemerintah Desa Juntinyuat, kelompok tani, nelayan, dan komunitas desa untuk memperkuat ketahanan ekonomi wilayah.',
                    'points' => [
                        'Integrasi program ketahanan pangan dan ekonomi desa',
                        'Sirkulasi modal tetap berputar di dalam wilayah Juntinyuat',
                        'Kemitraan strategis dengan BUMDes dan kelompok usaha lokal',
                    ],
                    'footer_note' => 'Gotong Royong Membangun Desa',
                    'order_index' => 5,
                    'is_active' => true,
                ],
                [
                    'code' => '06',
                    'tag' => 'Transparansi Digital',
                    'title' => 'Tata Kelola Akuntabel & SHU',
                    'description' => 'Pencatatan pembukuan digital transparan, pelaporan berkala, dan pembagian Sisa Hasil Usaha (SHU) secara proporsional dan adil kepada seluruh anggota.',
                    'points' => [
                        'Pencatatan mutasi kas dan simpanan berbasis sistem digital',
                        'Pengawasan independen kepatuhan anggaran oleh Dewan Pengawas',
                        'Pembagian SHU tahunan adil pada Rapat Anggota Tahunan (RAT)',
                    ],
                    'footer_note' => 'Audit Berkala & Akuntabilitas RAT',
                    'order_index' => 6,
                    'is_active' => true,
                ],
            ];

            /*
            |--------------------------------------------------------------------------
            | 5. CMS Gallery
            |--------------------------------------------------------------------------
            */

            $galleryData = [
                [
                    'title' => 'Rapat Anggota Tahunan (RAT) Tahun Buku 2023-2024',
                    'category' => 'UNIVERSAL',
                    'date' => '15 Februari 2024',
                    'location' => 'Aula Kantor Koperasi Desa Juntinyuat',
                    'image_url' => 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80',
                    'description' => 'Musyawarah akbar pertanggungjawaban pengurus, pengesahan laporan keuangan, dan pembagian SHU.',
                    'is_featured' => true,
                    'order_index' => 1,
                    'is_active' => true,
                ],
                [
                    'title' => 'Pelatihan Kewirausahaan & Literasi Finansial Purna PMI',
                    'category' => 'UNIVERSAL',
                    'date' => '20 Mei 2024',
                    'location' => 'Balai Pertemuan Warga Juntinyuat',
                    'image_url' => 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=900&auto=format&fit=crop&q=80',
                    'description' => 'Pembekalan keterampilan wirausaha mandiri bagi keluarga dan purna buruh migran.',
                    'is_featured' => true,
                    'order_index' => 2,
                    'is_active' => true,
                ],
                [
                    'title' => 'Operasi Pasar Murah & Distribusi Sembako Anggota',
                    'category' => 'UNIVERSAL',
                    'date' => '10 Agustus 2024',
                    'location' => 'Toko Niaga Koperasi Indramayu',
                    'image_url' => 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&auto=format&fit=crop&q=80',
                    'description' => 'Penyediaan pasokan sembako terjangkau dan penyerapan produk lokal purna migran.',
                    'is_featured' => false,
                    'order_index' => 3,
                    'is_active' => true,
                ],
                [
                    'title' => 'Penyuluhan Migrasi Aman & Perlindungan Ketenagakerjaan',
                    'category' => 'UNIVERSAL',
                    'date' => '12 Oktober 2024',
                    'location' => 'Kecamatan Juntinyuat, Indramayu',
                    'image_url' => 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=900&auto=format&fit=crop&q=80',
                    'description' => 'Edukasi prosedur migrasi resmi dan penguatan posko aduan hak perlindungan buruh migran.',
                    'is_featured' => true,
                    'order_index' => 4,
                    'is_active' => true,
                ],
            ];

            /*
            |--------------------------------------------------------------------------
            | 6. CMS Contact Info
            |--------------------------------------------------------------------------
            */

            $contactData = [
                'address' => 'Perumahan Wijaya kusuma, Jalan Melati II Blok C1 Nomor 44, Karangampel - Indramayu',
                'phone' => '+62 813-2385-0043',
                'whatsapp' => '+62 813-2385-0043',
                'email' => 'Indramayu@migrantcare.net',
                'operating_hours' => 'Senin – Jumat: 08:30 – 16:00 WIB | Sabtu: 08:30 – 12:00 WIB',
                'google_maps_url' => 'https://maps.google.com/?q=Karangampel+Indramayu',
                'is_active' => true,
            ];

            /*
            |--------------------------------------------------------------------------
            | 7. CMS FAQs
            |--------------------------------------------------------------------------
            */

            $faqsData = [
                [
                    'question' => 'Siapa saja yang dapat bergabung menjadi anggota koperasi?',
                    'answer' => 'Keanggotaan terbuka bagi: (1) Pekerja migran (PMI) dan keluarganya, (2) Purna pekerja migran, serta (3) Masyarakat desa yang peduli pada perlindungan buruh migran di Kabupaten Indramayu.',
                    'order_index' => 1,
                    'is_active' => true,
                ],
                [
                    'question' => 'Berapa besaran Simpanan Pokok dan apakah ada kemudahan pembayaran minimal?',
                    'answer' => 'Simpanan Pokok adalah Rp1.000.000 yang dibayarkan satu kali. Untuk kemudahan anggota, dapat menyetorkan pembayaran minimal Rp500.000 terlebih dahulu untuk langsung diverifikasi oleh Bendahara dan membuka akses hak fasilitas pinjaman simpan pinjam.',
                    'order_index' => 2,
                    'is_active' => true,
                ],
                [
                    'question' => 'Apa saja layanan dan unit usaha yang disediakan koperasi?',
                    'answer' => 'Layanan koperasi meliputi: (1) Simpan Pinjam, (2) Unit Usaha (toko koperasi, produk lokal), (3) Pemberdayaan Purna PMI (pelatihan keterampilan, pendampingan usaha, akses pasar), (4) Informasi & Perlindungan (edukasi migrasi aman), serta (5) Penguatan Ekonomi Desa.',
                    'order_index' => 3,
                    'is_active' => true,
                ],
                [
                    'question' => 'Bagaimana cara menghubungi sekretariat Koperasi Peduli Buruh Migran Indramayu?',
                    'answer' => 'Anda dapat menghubungi kontak resmi WhatsApp/Telepon di +62 813-2385-0043, email di Indramayu@migrantcare.net, atau berkunjung langsung ke kantor di Perumahan Wijaya kusuma, Jalan Melati II Blok C1 Nomor 44, Karangampel - Indramayu.',
                    'order_index' => 4,
                    'is_active' => true,
                ],
            ];

            // officer
            
$officersData = [
    [
        'id' => 'officer-ketua',
        'user_id' => 1,
        'full_name' =>'mibomboo',
        'position_title' => 'Ketua Pengurus',
        'role' => 'ketua',
        'role_tag' => 'Pimpinan Eksekutif Tertinggi',
        'avatar_url' => 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face',
        'duty' => 'Penanggung jawab umum arah kebijakan strategis, legalitas operasional, dan representasi resmi koperasi.',
        'sk_number' => 'SK-01/KOP-PMI/V/2023',
        'term_start_year' => 2023,
        'term_end_year' => 2028,
        'badge_color' => 'emerald',
        'display_order' => 1,
        'is_public_displayed' => true,
        'status' => 'ACTIVE',
    ],
    [
        'id' => 'officer-pengawas',
        'user_id' => 2,
        'full_name' => 'wowok',
        'position_title' => 'Ketua Badan Pengawas',
        'role' => 'pengawas',
        'role_tag' => 'Pengawas Independen',
        'avatar_url' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face',
        'duty' => 'Pengawasan independen kepatuhan anggaran dasar, transparansi tata kelola keuangan, dan persiapan audit RAT.',
        'sk_number' => 'SK-04/KOP-PMI/V/2023',
        'term_start_year' => 2023,
        'term_end_year' => 2028,
        'badge_color' => 'purple',
        'display_order' => 2,
        'is_public_displayed' => true,
        'status' => 'ACTIVE',
    ],
    [
        'id' => 'officer-sekretaris',
        'user_id' =>3,
        'full_name' => 'owi',
        'position_title' => 'Sekretaris Umum',
        'role' => 'sekretaris',
        'role_tag' => 'Administrasi & Keanggotaan',
        'avatar_url' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
        'duty' => 'Pengelolaan tata usaha organisasi, verifikasi dokumen fisik pendaftaran anggota, dan inventaris aset kantor.',
        'sk_number' => 'SK-03/KOP-PMI/V/2023',
        'term_start_year' => 2023,
        'term_end_year' => 2028,
        'badge_color' => 'blue',
        'display_order' => 3,
        'is_public_displayed' => true,
        'status' => 'ACTIVE',
    ],
    [
        'id' => 'officer-bendahara',
        'user_id' =>4,
        'full_name' => 'mulyono',
        'position_title' => 'Bendahara Kas & Perbankan',
        'role' => 'bendahara',
        'role_tag' => 'Pengelola Arus Kas & Bank',
        'avatar_url' => 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face',
        'duty' => 'Pengelolaan buku kas dan bank, pencatatan simpanan pokok/wajib anggota, dan verifikasi pencairan pinjaman.',
        'sk_number' => 'SK-02/KOP-PMI/V/2023',
        'term_start_year' => 2023,
        'term_end_year' => 2028,
        'badge_color' => 'amber',
        'display_order' => 4,
        'is_public_displayed' => true,
        'status' => 'ACTIVE',
    ],
];


            /*
            |--------------------------------------------------------------------------
            | 8. Simpan Seluruh CMS ke Satu Tabel
            |--------------------------------------------------------------------------
            */

            $cmsSections = [
                'branding' => $brandingData,
                'hero' => $heroData,
                'about' => $aboutData,
                'services' => $servicesData,
                'gallery' => $galleryData,
                'contact' => $contactData,
                'faqs' => $faqsData,
            ];

            foreach ($cmsSections as $sectionKey => $payload) {
                CmsContent::updateOrCreate(
                    [
                        'section_key' => $sectionKey,
                    ],
                    [
                        'content_payload' => $payload,
                    ]
                );
            }
        });
    }
}