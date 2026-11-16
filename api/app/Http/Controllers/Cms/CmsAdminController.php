<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsContent;
use App\Models\AuditLog;
use App\Models\User;
use App\Services\ImageCompressionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class CmsAdminController extends Controller
{
    public function getAdminContent()
    {
        $contents = CmsContent::whereIn('section_key', [
            'branding',
            'hero',
            'about',
            'officers',
            'services',
            'gallery',
            'contact',
            'faqs',
        ])->get()->keyBy('section_key');

        $getPayload = function (string $sectionKey) use ($contents) {
            $content = $contents->get($sectionKey);

            return $content && is_array($content->content_payload)
                ? $content->content_payload
                : [];
        };

        $about = $getPayload('about');

        $about['missions'] = $this->normalizeItems(
            'missions',
            $about['missions'] ?? []
        );

        $officers = $this->normalizeItems(
            'officers',
            $getPayload('officers')
        );

        $services = $this->normalizeItems(
            'services',
            $getPayload('services')
        );

        $gallery = $this->normalizeItems(
            'gallery',
            $getPayload('gallery')
        );

        $faqs = $this->normalizeItems(
            'faqs',
            $getPayload('faqs')
        );

        $data = [
            'branding' => $getPayload('branding'),
            'hero' => $getPayload('hero'),
            'about' => $about,
            'officers' => array_map(
                fn ($item) => $this->formatOfficer($item),
                $officers
            ),
            'services' => $services,
            'gallery' => $gallery,
            'contact' => $getPayload('contact'),
            'faqs' => $faqs,
        ];

        return response()->json([
            'success' => true,
            'data' => $this->formatImageUrls($data),
        ]);
    }

    private function formatOfficer(array $officer): array
    {
        return [
            'id' => (string) $this->getItemId('officers', $officer),
            'userId' => isset($officer['user_id'])
                ? (string) $officer['user_id']
                : null,
            'fullName' => $officer['full_name'] ?? '',
            'positionTitle' => $officer['position_title'] ?? '',
            'role' => $officer['role'] ?? 'pengurus',
            'roleTag' => $officer['role_tag'] ?? '',
            'avatarUrl' => $officer['avatar_url'] ?? null,
            'duty' => $officer['duty'] ?? '',
            'skNumber' => $officer['sk_number'] ?? '',
            'termStartYear' => $officer['term_start_year'] ?? null,
            'termEndYear' => $officer['term_end_year'] ?? null,
            'badgeColor' => $officer['badge_color'] ?? 'emerald',
            'displayOrder' => $officer['display_order'] ?? 0,
            'isPublicDisplayed' => $officer['is_public_displayed'] ?? true,
            'status' => $officer['status'] ?? 'ACTIVE',
        ];
    }

    private function getSectionPayload(
        string $sectionKey,
        array $default = []
    ): array {
        $content = CmsContent::where('section_key', $sectionKey)->first();

        if (!$content || !is_array($content->content_payload)) {
            return $default;
        }

        return $content->content_payload;
    }

    private function saveSectionPayload(
        string $sectionKey,
        array $payload
    ): CmsContent {
        $content = CmsContent::firstOrNew([
            'section_key' => $sectionKey,
        ]);

        $content->content_payload = $this->normalizeImageUrlsForStorage(
            $payload,
            $sectionKey
        );

        $content->save();

        return $content;
    }

    private function getItemId(
        string $section,
        array $item,
        int $index = 0
    ): string {
        if (!empty($item['id'])) {
            return (string) $item['id'];
        }

        if ($section === 'services' && !empty($item['code'])) {
            return (string) $item['code'];
        }

        $identity = match ($section) {
            'missions' => $item['title'] ?? $item['mission_order'] ?? $index,
            'gallery' => $item['title'] ?? $index,
            'faqs' => $item['question'] ?? $index,
            'officers' => $item['user_id'] ?? $item['full_name'] ?? $index,
            default => $index,
        };

        return substr(
            hash('sha256', $section . '|' . (string) $identity),
            0,
            24
        );
    }

    private function normalizeItems(
        string $section,
        array $items
    ): array {
        foreach ($items as $index => &$item) {
            if (!is_array($item)) {
                continue;
            }

            $item['id'] = $this->getItemId(
                $section,
                $item,
                $index
            );
        }

        unset($item);

        return array_values(array_filter($items, 'is_array'));
    }

    private function findItemIndex(
        string $section,
        array $items,
        string $id
    ): ?int {
        foreach ($items as $index => $item) {
            if (
                $this->getItemId($section, $item, $index) ===
                (string) $id
            ) {
                return $index;
            }
        }

        return null;
    }

    private function getStorageImagePath(?string $imageUrl): ?string
    {
        if (empty($imageUrl)) {
            return null;
        }

        $parsedUrl = parse_url($imageUrl);

        if (!$parsedUrl || empty($parsedUrl['path'])) {
            return null;
        }

        if (!empty($parsedUrl['host'])) {
            $allowedHosts = array_filter([
                request()->getHost(),
                parse_url(config('app.url'), PHP_URL_HOST),
            ]);

            $allowedHosts = array_map(
                'strtolower',
                $allowedHosts
            );

            if (!in_array(
                strtolower($parsedUrl['host']),
                $allowedHosts,
                true
            )) {
                return null;
            }
        }

        $path = ltrim($parsedUrl['path'], '/');

        if (!Str::startsWith($path, 'storage/')) {
            return null;
        }

        $relativePath = substr($path, strlen('storage/'));

        if (
            empty($relativePath) ||
            in_array('..', explode('/', $relativePath), true)
        ) {
            return null;
        }

        return $relativePath;
    }

    private function absoluteImageUrl(?string $imageUrl): ?string
    {
        if (empty($imageUrl)) {
            return null;
        }

        if (Str::startsWith($imageUrl, [
            'http://',
            'https://',
            'data:',
            'blob:',
        ])) {
            return $imageUrl;
        }

        $baseUrl = request() && request()->getHttpHost()
            ? request()->schemeAndHttpHost()
            : rtrim(config('app.url'), '/');

        return $baseUrl . '/' . ltrim($imageUrl, '/');
    }

    private function formatImageUrls(array $payload): array
    {
        $imageFields = [
            'logo_url',
            'favicon_url',
            'image_url',
            'avatar_url',
            'logoUrl',
            'faviconUrl',
            'imageUrl',
            'avatarUrl',
        ];

        foreach ($payload as $key => $value) {
            if (in_array($key, $imageFields, true)) {
                $payload[$key] = $this->absoluteImageUrl($value);
            } elseif (is_array($value)) {
                $payload[$key] = $this->formatImageUrls($value);
            }
        }

        return $payload;
    }

    private function normalizeImageUrlsForStorage(array $payload, string $sectionKey = 'cms'): array
    {
        $imageFields = [
            'logo_url',
            'favicon_url',
            'image_url',
            'avatar_url',
            'logoUrl',
            'faviconUrl',
            'imageUrl',
            'avatarUrl',
        ];

        $folder = match ($sectionKey) {
            'branding' => 'branding',
            'hero' => 'hero',
            'about' => 'about',
            'gallery' => 'gallery',
            'officers' => 'officers',
            default => 'cms',
        };

        foreach ($payload as $key => $value) {
            if (is_string($value)) {
                // Jika berupa base64 data image: proses kompresi dan simpan ke disk storage saat simpan/save
                if (str_starts_with($value, 'data:image')) {
                    $itemFolder = $folder;
                    $maxWidth = 1920;
                    if (in_array($key, ['logo_url', 'logoUrl', 'favicon_url', 'faviconUrl'], true)) {
                        $itemFolder = 'branding';
                        $maxWidth = ($key === 'favicon_url' || $key === 'faviconUrl') ? 256 : 800;
                    } elseif (in_array($key, ['avatar_url', 'avatarUrl'], true)) {
                        $itemFolder = 'officers';
                        $maxWidth = 600;
                    } elseif ($sectionKey === 'hero') {
                        $itemFolder = 'hero';
                    } elseif ($sectionKey === 'about') {
                        $itemFolder = 'about';
                    } elseif ($sectionKey === 'gallery') {
                        $itemFolder = 'gallery';
                    }

                    $savedUrl = ImageCompressionService::compressAndSave($value, $itemFolder, $maxWidth, 1080, 80);
                    $payload[$key] = $savedUrl ?: $value;
                } elseif (in_array($key, $imageFields, true)) {
                    $path = $this->getStorageImagePath($value);

                    if ($path !== null) {
                        $payload[$key] = '/storage/' . $path;
                    }
                }
            } elseif (is_array($value)) {
                $payload[$key] = $this->normalizeImageUrlsForStorage(
                    $value,
                    $sectionKey
                );
            }
        }

        return $payload;
    }

    private function collectStoredImagePaths(array $payload): array
    {
        $imageFields = [
            'logo_url',
            'favicon_url',
            'image_url',
            'avatar_url',
            'logoUrl',
            'faviconUrl',
            'imageUrl',
            'avatarUrl',
        ];

        $paths = [];

        foreach ($payload as $key => $value) {
            if (
                in_array($key, $imageFields, true) &&
                is_string($value)
            ) {
                $path = $this->getStorageImagePath($value);

                if ($path !== null) {
                    $paths[] = $path;
                }
            } elseif (is_array($value)) {
                $paths = array_merge(
                    $paths,
                    $this->collectStoredImagePaths($value)
                );
            }
        }

        return array_values(array_unique($paths));
    }

    private function cleanupReplacedImages(
        array $oldPayload,
        array $newPayload
    ): void {
        $oldPaths = $this->collectStoredImagePaths($oldPayload);
        $newPaths = $this->collectStoredImagePaths($newPayload);

        $removedPaths = array_diff($oldPaths, $newPaths);

        foreach ($removedPaths as $path) {
            $isStillUsed = CmsContent::query()
                ->get(['content_payload'])
                ->contains(function ($content) use ($path) {
                    $payload = $content->content_payload;

                    if (is_string($payload)) {
                        $payload = json_decode($payload, true) ?? [];
                    }

                    return is_array($payload) &&
                        in_array(
                            $path,
                            $this->collectStoredImagePaths($payload),
                            true
                        );
                });

            if (!$isStillUsed && Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
            }
        }
    }

    private function writeAuditLog(
        Request $request,
        string $action,
        string $entityId,
        string $description
    ): void {
        $user = $request->user();

        if (!$user) {
            return;
        }

        AuditLog::create([
            'user_id' => $user->id,
            'user_name' => $user->name,
            'user_role' => $user->role,
            'action' => $action,
            'module' => 'CMS',
            'entity_id' => $entityId,
            'description' => $description,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'created_at' => now(),
        ]);
    }

    public function refreshPublicCache(): void
    {
        CmsPublicController::clearCache();
    }

    public function bulkUpdate(Request $request)
    {
        $request->validate([
            'branding' => 'sometimes|array',
            'hero' => 'sometimes|array',
            'about' => 'sometimes|array',
            'about.missions' => 'sometimes|array',
            'contact' => 'sometimes|array',
            'services' => 'sometimes|array',
            'gallery' => 'sometimes|array',
            'faqs' => 'sometimes|array',
        ]);

        $savedSections = [];
        $imageChanges = [];

        try {
            DB::transaction(function () use (
                $request,
                &$savedSections,
                &$imageChanges
            ) {
                $saveTrackedSection = function (
                    string $sectionKey,
                    array $payload
                ) use (&$imageChanges) {
                    $oldPayload = $this->getSectionPayload(
                        $sectionKey
                    );

                    $content = $this->saveSectionPayload(
                        $sectionKey,
                        $payload
                    );

                    $imageChanges[] = [
                        $oldPayload,
                        $content->content_payload,
                    ];

                    return $content;
                };

                if ($request->exists('branding')) {
                    $payload = array_merge(
                        $this->getSectionPayload('branding'),
                        $request->input('branding', [])
                    );

                    $saveTrackedSection('branding', $payload);
                    $savedSections[] = 'Logo & Navbar';
                }

                if ($request->exists('hero')) {
                    $payload = array_merge(
                        $this->getSectionPayload('hero'),
                        $request->input('hero', [])
                    );

                    $saveTrackedSection('hero', $payload);
                    $savedSections[] = 'Hero & Banner';
                }

                if ($request->exists('about')) {
                    $payload = array_merge(
                        $this->getSectionPayload('about'),
                        $request->input('about', [])
                    );

                    if (
                        isset($payload['missions']) &&
                        is_array($payload['missions'])
                    ) {
                        $payload['missions'] = $this->normalizeItems(
                            'missions',
                            $payload['missions']
                        );
                    }

                    $saveTrackedSection('about', $payload);
                    $savedSections[] = 'Tentang, Legalitas & Misi';
                }

                if ($request->exists('contact')) {
                    $payload = array_merge(
                        $this->getSectionPayload('contact'),
                        $request->input('contact', [])
                    );

                    $saveTrackedSection('contact', $payload);
                    $savedSections[] = 'Informasi Kontak';
                }

                if ($request->exists('services')) {
                    $services = $this->normalizeItems(
                        'services',
                        $request->input('services', [])
                    );

                    $services = array_map(function ($service) {
                        $service['is_active'] =
                            $service['is_active'] ?? true;

                        return $service;
                    }, $services);

                    $saveTrackedSection('services', $services);
                    $savedSections[] = 'Layanan';
                }

                if ($request->exists('gallery')) {
                    $gallery = $this->normalizeItems(
                        'gallery',
                        $request->input('gallery', [])
                    );

                    foreach ($gallery as &$item) {
                        $item['is_active'] =
                            $item['is_active'] ?? true;
                    }

                    unset($item);

                    $saveTrackedSection('gallery', $gallery);
                    $savedSections[] = 'Galeri Kegiatan';
                }

                if ($request->exists('faqs')) {
                    $faqs = $this->normalizeItems(
                        'faqs',
                        $request->input('faqs', [])
                    );

                    $faqs = array_map(function ($faq) {
                        $faq['is_active'] =
                            $faq['is_active'] ?? true;

                        return $faq;
                    }, $faqs);

                    $saveTrackedSection('faqs', $faqs);
                    $savedSections[] = 'FAQ';
                }
            });

            foreach ($imageChanges as [$oldPayload, $newPayload]) {
                $this->cleanupReplacedImages(
                    $oldPayload,
                    $newPayload
                );
            }

            if (!empty($savedSections)) {
                $this->refreshPublicCache();

                $this->writeAuditLog(
                    $request,
                    'UPDATE',
                    'bulk',
                    'Menyimpan perubahan serentak pada menu CMS: ' .
                    implode(', ', $savedSections)
                );
            }

            return response()->json([
                'success' => true,
                'message' => !empty($savedSections)
                    ? 'Perubahan menu (' .
                        implode(', ', $savedSections) .
                        ') berhasil disimpan dan dipublikasikan.'
                    : 'Tidak ada perubahan yang perlu disimpan.',
                'saved_sections' => $savedSections,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal menyimpan konfigurasi CMS: ' .
                    $e->getMessage(),
            ], 422);
        }
    }

    public function uploadImage(Request $request)
    {
        $validated = $request->validate([
            'image' => 'required|file|image|mimes:jpeg,png,jpg,webp,gif|max:15360',
            'folder' => 'nullable|string|in:cms,branding,hero,about,gallery,officers',
            'max_width' => 'nullable|integer|min:100|max:3840',
            'quality' => 'nullable|integer|min:30|max:100',
        ]);

        $folder = $validated['folder'] ?? 'cms';
        $maxWidth = (int) ($validated['max_width'] ?? 1920);
        $quality = (int) ($validated['quality'] ?? 80);

        $url = ImageCompressionService::compressAndSave(
            $request->file('image'),
            $folder,
            $maxWidth,
            1080,
            $quality
        );

        if (!$url) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal memproses dan mengompresi gambar.',
            ], 422);
        }

        $url = $this->absoluteImageUrl($url);

        return response()->json([
            'success' => true,
            'message' => 'Gambar berhasil diunggah dan dikompresi otomatis.',
            'url' => $url,
            'data' => [
                'url' => $url,
            ],
        ]);
    }

    public function updateBranding(Request $request)
    {
        $validated = $request->validate([
            'logo_url' => 'required|string',
            'site_title' => 'nullable|string|max:150',
            'tagline' => 'nullable|string|max:255',
            'favicon_url' => 'nullable|string',
        ]);

        $oldPayload = $this->getSectionPayload('branding');

        $payload = array_merge(
            $oldPayload,
            $validated
        );

        $content = $this->saveSectionPayload(
            'branding',
            $payload
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $content->content_payload
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            'branding',
            'Memperbarui branding & logo navbar koperasi.'
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Branding berhasil diperbarui.',
            'data' => $this->formatImageUrls([
                'section_key' => $content->section_key,
                'content_payload' => $content->content_payload,
            ]),
        ]);
    }

    public function updateHero(Request $request)
    {
        $validated = $request->validate([
            'badge' => 'required|string|max:100',
            'title_line1' => 'required|string|max:255',
            'title_highlight' => 'required|string|max:255',
            'title_line2' => 'required|string|max:255',
            'description' => 'required|string',
            'cta_text' => 'required|string|max:100',
            'image_url' => 'required|string',
            'member_count_badge' => 'nullable|string|max:100',
            'tagline_badge' => 'nullable|string|max:100',
            'is_active' => 'sometimes|boolean',
        ]);

        $oldPayload = $this->getSectionPayload('hero');

        $payload = array_merge(
            $oldPayload,
            $validated
        );

        $payload['is_active'] = $validated['is_active']
            ?? ($oldPayload['is_active'] ?? true);

        $content = $this->saveSectionPayload(
            'hero',
            $payload
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $content->content_payload
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            'hero',
            'Memperbarui konten Hero Section & Foto Banner.'
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Hero section berhasil diperbarui.',
            'data' => $this->formatImageUrls([
                'section_key' => $content->section_key,
                'content_payload' => $content->content_payload,
            ]),
        ]);
    }

    public function updateAbout(Request $request)
    {
        $validated = $request->validate([
            'badge' => 'nullable|string|max:100',
            'headline' => 'required|string|max:255',
            'description' => 'required|string',
            'image_url' => 'required|string',
            'image_caption' => 'required|string|max:255',
            'legal_number' => 'required|string|max:150',
            'legal_date' => 'required|string|max:100',
            'jurisdiction' => 'required|string|max:150',
            'foundation_principle' => 'required|string|max:150',
            'vision' => 'required|string',
            'is_active' => 'sometimes|boolean',
            'missions' => 'sometimes|array',
            'missions.*.id' => 'nullable|string|max:100',
            'missions.*.mission_order' => 'required_with:missions|integer',
            'missions.*.num_label' => 'required_with:missions|string|max:10',
            'missions.*.title' => 'required_with:missions|string|max:255',
            'missions.*.description' => 'required_with:missions|string',
            'missions.*.tag' => 'required_with:missions|string|max:100',
            'missions.*.is_active' => 'sometimes|boolean',
        ]);

        $oldPayload = $this->getSectionPayload('about');

        $payload = array_merge(
            $oldPayload,
            $validated
        );

        $payload['is_active'] = $validated['is_active']
            ?? ($oldPayload['is_active'] ?? true);

        if (isset($validated['missions'])) {
            $payload['missions'] = $this->normalizeItems(
                'missions',
                $validated['missions']
            );
        }

        $content = $this->saveSectionPayload(
            'about',
            $payload
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $content->content_payload
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            'about',
            'Memperbarui data Section Tentang, Profil, Legalitas, Foto, Visi, dan Misi.'
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Section Tentang berhasil diperbarui.',
            'data' => $this->formatImageUrls([
                'section_key' => $content->section_key,
                'content_payload' => $content->content_payload,
            ]),
        ]);
    }

    public function updateContact(Request $request)
    {
        $validated = $request->validate([
            'address' => 'required|string|max:500',
            'phone' => 'required|string|max:50',
            'whatsapp' => 'required|string|max:50',
            'email' => 'required|email|max:100',
            'operating_hours' => 'required|string|max:255',
            'google_maps_url' => 'nullable|string',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'zoom' => 'nullable|integer',
            'map_title' => 'nullable|string|max:255',
            'mapTitle' => 'nullable|string|max:255',
            'map_address' => 'nullable|string|max:500',
            'mapAddress' => 'nullable|string|max:500',
            'is_active' => 'sometimes|boolean',
        ]);

        $payload = array_merge(
            $this->getSectionPayload('contact'),
            $validated
        );

        if (isset($validated['mapTitle']) && !isset($validated['map_title'])) {
            $payload['map_title'] = $validated['mapTitle'];
        }
        if (isset($validated['mapAddress']) && !isset($validated['map_address'])) {
            $payload['map_address'] = $validated['mapAddress'];
        }

        $payload['is_active'] = $validated['is_active']
            ?? ($payload['is_active'] ?? true);

        $content = $this->saveSectionPayload(
            'contact',
            $payload
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            'contact',
            'Memperbarui informasi kontak & operasional kantor.'
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Informasi kontak berhasil diperbarui.',
            'data' => [
                'section_key' => $content->section_key,
                'content_payload' => $content->content_payload,
            ],
        ]);
    }

    public function storeService(Request $request)
    {
        $validated = $request->validate([
            'code' => 'required|string|max:50',
            'tag' => 'required|string|max:100',
            'title' => 'required|string|max:200',
            'description' => 'required|string',
            'points' => 'nullable|array',
            'footer_note' => 'required|string',
            'order_index' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
        ]);

        $services = $this->normalizeItems(
            'services',
            $this->getSectionPayload('services')
        );

        $index = null;

        foreach ($services as $key => $service) {
            if (
                (string) ($service['code'] ?? '') ===
                (string) $validated['code']
            ) {
                $index = $key;
                break;
            }
        }

        $isNew = $index === null;
        $existing = $isNew ? [] : $services[$index];

        $service = array_merge($existing, $validated);
        $service['id'] = $existing['id'] ?? $validated['code'];

        if (!isset($validated['order_index'])) {
            if ($isNew) {
                $codeNum = (int) preg_replace(
                    '/\D/',
                    '',
                    $validated['code']
                );

                $service['order_index'] = $codeNum > 0
                    ? $codeNum
                    : ((int) collect($services)->max('order_index') + 1);
            } else {
                $service['order_index'] = $existing['order_index'] ?? 0;
            }
        }

        $service['is_active'] = $validated['is_active']
            ?? ($existing['is_active'] ?? true);

        $services[$index ?? count($services)] = $service;
        $services = array_values($services);

        $oldPayload = $this->getSectionPayload('services');

        $this->saveSectionPayload(
            'services',
            $services
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $services
        );

        $this->writeAuditLog(
            $request,
            $isNew ? 'CREATE' : 'UPDATE',
            (string) $service['id'],
            ($isNew ? 'Menambahkan' : 'Memperbarui') .
            " layanan: {$service['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Layanan berhasil disimpan.',
            'data' => $this->formatImageUrls($service),
        ]);
    }

    public function updateService(Request $request, $id)
    {
        $validated = $request->validate([
            'code' => 'required|string|max:50',
            'tag' => 'required|string|max:100',
            'title' => 'required|string|max:200',
            'description' => 'required|string',
            'points' => 'nullable|array',
            'footer_note' => 'required|string',
            'order_index' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
        ]);

        $services = $this->normalizeItems(
            'services',
            $this->getSectionPayload('services')
        );

        $index = $this->findItemIndex(
            'services',
            $services,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => false,
                'message' => 'Layanan tidak ditemukan.',
            ], 404);
        }

        foreach ($services as $key => $service) {
            if (
                $key !== $index &&
                (string) ($service['code'] ?? '') ===
                (string) $validated['code']
            ) {
                return response()->json([
                    'success' => false,
                    'message' => 'Kode layanan sudah digunakan.',
                ], 422);
            }
        }

        $oldPayload = $this->getSectionPayload('services');
        $oldService = $services[$index];

        $service = array_merge(
            $oldService,
            $validated
        );

        $service['id'] = $oldService['id'];

        $service['is_active'] = $validated['is_active']
            ?? ($oldService['is_active'] ?? true);

        if (!isset($validated['order_index'])) {
            $service['order_index'] = $oldService['order_index'] ?? 0;
        }

        $services[$index] = $service;

        $this->saveSectionPayload(
            'services',
            array_values($services)
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $services
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            (string) $service['id'],
            "Memperbarui layanan: {$service['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Layanan berhasil diperbarui.',
            'data' => $this->formatImageUrls($service),
        ]);
    }

    public function deleteService(Request $request, $id)
    {
        $oldPayload = $this->getSectionPayload('services');

        $services = $this->normalizeItems(
            'services',
            $oldPayload
        );

        $index = $this->findItemIndex(
            'services',
            $services,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => true,
                'message' => 'Layanan berhasil dihapus.',
            ]);
        }

        $service = $services[$index];

        unset($services[$index]);

        $services = array_values($services);

        $this->saveSectionPayload(
            'services',
            $services
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $services
        );

        $this->writeAuditLog(
            $request,
            'DELETE',
            (string) $service['id'],
            "Menghapus layanan: {$service['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Layanan berhasil dihapus.',
        ]);
    }

    public function storeGallery(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:200',
            'category' => 'nullable|string|max:100',
            'date' => 'required|string|max:100',
            'location' => 'nullable|string|max:200',
            'image_url' => 'required|string',
            'description' => 'nullable|string',
            'is_featured' => 'nullable|boolean',
            'order_index' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
        ]);

        $gallery = $this->normalizeItems(
            'gallery',
            $this->getSectionPayload('gallery')
        );

        $maxOrder = (int) collect($gallery)->max('order_index');

        $item = array_merge($validated, [
            'id' => (string) Str::uuid(),
            'is_featured' => $validated['is_featured'] ?? false,
            'order_index' => $validated['order_index'] ?? ($maxOrder + 1),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $gallery[] = $item;

        $this->saveSectionPayload(
            'gallery',
            $gallery
        );

        $this->writeAuditLog(
            $request,
            'CREATE',
            $item['id'],
            "Menambahkan foto galeri kegiatan: {$item['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Galeri berhasil ditambahkan.',
            'data' => $this->formatImageUrls($item),
        ]);
    }

    public function updateGallery(Request $request, $id)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:200',
            'category' => 'nullable|string|max:100',
            'date' => 'required|string|max:100',
            'location' => 'nullable|string|max:200',
            'image_url' => 'required|string',
            'description' => 'nullable|string',
            'is_featured' => 'nullable|boolean',
            'order_index' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
        ]);

        $oldPayload = $this->getSectionPayload('gallery');

        $gallery = $this->normalizeItems(
            'gallery',
            $oldPayload
        );

        $index = $this->findItemIndex(
            'gallery',
            $gallery,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => false,
                'message' => 'Data galeri tidak ditemukan.',
            ], 404);
        }

        $oldItem = $gallery[$index];

        $item = array_merge(
            $oldItem,
            $validated
        );

        $item['id'] = $oldItem['id'];

        $item['is_featured'] = $validated['is_featured']
            ?? ($oldItem['is_featured'] ?? false);

        $item['order_index'] = $validated['order_index']
            ?? ($oldItem['order_index'] ?? 0);

        $item['is_active'] = $validated['is_active']
            ?? ($oldItem['is_active'] ?? true);

        $gallery[$index] = $item;

        $this->saveSectionPayload(
            'gallery',
            array_values($gallery)
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $gallery
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            (string) $item['id'],
            "Memperbarui foto galeri kegiatan: {$item['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Galeri berhasil diperbarui.',
            'data' => $this->formatImageUrls($item),
        ]);
    }

    public function deleteGallery(Request $request, $id)
    {
        $oldPayload = $this->getSectionPayload('gallery');

        $gallery = $this->normalizeItems(
            'gallery',
            $oldPayload
        );

        $index = $this->findItemIndex(
            'gallery',
            $gallery,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => true,
                'message' => 'Galeri berhasil dihapus.',
            ]);
        }

        $item = $gallery[$index];

        unset($gallery[$index]);

        $gallery = array_values($gallery);

        $this->saveSectionPayload(
            'gallery',
            $gallery
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $gallery
        );

        $this->writeAuditLog(
            $request,
            'DELETE',
            (string) $item['id'],
            "Menghapus foto galeri: {$item['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Galeri berhasil dihapus.',
        ]);
    }

    public function storeMission(Request $request)
    {
        if (!CmsContent::where('section_key', 'about')->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Data Section Tentang belum dibuat.',
            ], 400);
        }

        $validated = $request->validate([
            'num_label' => 'required|string|max:10',
            'title' => 'required|string|max:200',
            'description' => 'required|string',
            'tag' => 'required|string|max:100',
            'mission_order' => 'nullable|integer|min:1',
            'is_active' => 'sometimes|boolean',
        ]);

        $about = $this->getSectionPayload('about');

        $missions = $this->normalizeItems(
            'missions',
            $about['missions'] ?? []
        );

        $maxOrder = (int) collect($missions)->max('mission_order');

        $mission = array_merge($validated, [
            'id' => (string) Str::uuid(),
            'mission_order' => $validated['mission_order'] ?? ($maxOrder + 1),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $missions[] = $mission;
        $about['missions'] = $missions;

        $this->saveSectionPayload(
            'about',
            $about
        );

        $this->writeAuditLog(
            $request,
            'CREATE',
            $mission['id'],
            "Menambahkan butir misi baru: {$mission['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Butir misi berhasil ditambahkan.',
            'data' => $mission,
        ]);
    }

    public function updateMission(Request $request, $id)
    {
        $validated = $request->validate([
            'num_label' => 'required|string|max:10',
            'title' => 'required|string|max:200',
            'description' => 'required|string',
            'tag' => 'required|string|max:100',
            'mission_order' => 'nullable|integer|min:1',
            'is_active' => 'sometimes|boolean',
        ]);

        $about = $this->getSectionPayload('about');

        $missions = $this->normalizeItems(
            'missions',
            $about['missions'] ?? []
        );

        $index = $this->findItemIndex(
            'missions',
            $missions,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => false,
                'message' => 'Butir misi tidak ditemukan.',
            ], 404);
        }

        $oldMission = $missions[$index];

        $mission = array_merge(
            $oldMission,
            $validated
        );

        $mission['id'] = $oldMission['id'];

        $mission['mission_order'] = $validated['mission_order']
            ?? ($oldMission['mission_order'] ?? 1);

        $mission['is_active'] = $validated['is_active']
            ?? ($oldMission['is_active'] ?? true);

        $missions[$index] = $mission;
        $about['missions'] = array_values($missions);

        $this->saveSectionPayload(
            'about',
            $about
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            (string) $mission['id'],
            "Memperbarui butir misi: {$mission['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Butir misi berhasil diperbarui.',
            'data' => $mission,
        ]);
    }

    public function deleteMission(Request $request, $id)
    {
        $about = $this->getSectionPayload('about');

        $missions = $this->normalizeItems(
            'missions',
            $about['missions'] ?? []
        );

        $index = $this->findItemIndex(
            'missions',
            $missions,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => true,
                'message' => 'Butir misi berhasil dihapus.',
            ]);
        }

        $mission = $missions[$index];

        unset($missions[$index]);

        $about['missions'] = array_values($missions);

        $this->saveSectionPayload(
            'about',
            $about
        );

        $this->writeAuditLog(
            $request,
            'DELETE',
            (string) $mission['id'],
            "Menghapus butir misi: {$mission['title']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Butir misi berhasil dihapus.',
        ]);
    }

    public function storeFaq(Request $request)
    {
        $validated = $request->validate([
            'question' => 'required|string',
            'answer' => 'required|string',
            'order_index' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
        ]);

        $faqs = $this->normalizeItems(
            'faqs',
            $this->getSectionPayload('faqs')
        );

        $maxOrder = (int) collect($faqs)->max('order_index');

        $faq = array_merge($validated, [
            'id' => (string) Str::uuid(),
            'order_index' => $validated['order_index'] ?? ($maxOrder + 1),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $faqs[] = $faq;

        $this->saveSectionPayload(
            'faqs',
            $faqs
        );

        $this->writeAuditLog(
            $request,
            'CREATE',
            $faq['id'],
            "Menambahkan FAQ: {$faq['question']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Tanya-jawab berhasil ditambahkan.',
            'data' => $faq,
        ]);
    }

    public function updateFaq(Request $request, $id)
    {
        $validated = $request->validate([
            'question' => 'required|string',
            'answer' => 'required|string',
            'order_index' => 'nullable|integer|min:0',
            'is_active' => 'sometimes|boolean',
        ]);

        $faqs = $this->normalizeItems(
            'faqs',
            $this->getSectionPayload('faqs')
        );

        $index = $this->findItemIndex(
            'faqs',
            $faqs,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => false,
                'message' => 'Tanya-jawab tidak ditemukan.',
            ], 404);
        }

        $oldFaq = $faqs[$index];

        $faq = array_merge(
            $oldFaq,
            $validated
        );

        $faq['id'] = $oldFaq['id'];

        $faq['order_index'] = $validated['order_index']
            ?? ($oldFaq['order_index'] ?? 0);

        $faq['is_active'] = $validated['is_active']
            ?? ($oldFaq['is_active'] ?? true);

        $faqs[$index] = $faq;

        $this->saveSectionPayload(
            'faqs',
            array_values($faqs)
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            (string) $faq['id'],
            "Memperbarui FAQ: {$faq['question']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Tanya-jawab berhasil diperbarui.',
            'data' => $faq,
        ]);
    }

    public function deleteFaq(Request $request, $id)
    {
        $faqs = $this->normalizeItems(
            'faqs',
            $this->getSectionPayload('faqs')
        );

        $index = $this->findItemIndex(
            'faqs',
            $faqs,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => true,
                'message' => 'Tanya-jawab berhasil dihapus.',
            ]);
        }

        $faq = $faqs[$index];

        unset($faqs[$index]);

        $this->saveSectionPayload(
            'faqs',
            array_values($faqs)
        );

        $this->writeAuditLog(
            $request,
            'DELETE',
            (string) $faq['id'],
            "Menghapus FAQ: {$faq['question']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Tanya-jawab berhasil dihapus.',
        ]);
    }

    public function syncFaqs(Request $request)
    {
        $validated = $request->validate([
            'faqs' => 'required|array',
            'faqs.*.id' => 'nullable|string|max:100',
            'faqs.*.question' => 'required|string',
            'faqs.*.answer' => 'required|string',
            'faqs.*.order_index' => 'nullable|integer|min:0',
            'faqs.*.is_active' => 'sometimes|boolean',
        ]);

        $oldFaqs = $this->normalizeItems(
            'faqs',
            $this->getSectionPayload('faqs')
        );

        $oldIdsByQuestion = [];

        foreach ($oldFaqs as $faq) {
            $oldIdsByQuestion[$faq['question']] = $faq['id'];
        }

        $faqs = [];

        foreach ($validated['faqs'] as $index => $faq) {
            $faq['id'] = $faq['id']
                ?? ($oldIdsByQuestion[$faq['question']] ?? (string) Str::uuid());

            $faq['order_index'] = $faq['order_index'] ?? ($index + 1);
            $faq['is_active'] = $faq['is_active'] ?? true;

            $faqs[] = $faq;
        }

        $this->saveSectionPayload(
            'faqs',
            $faqs
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            'faqs',
            'Menyinkronkan seluruh daftar tanya-jawab CMS.'
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Daftar tanya-jawab berhasil disinkronkan.',
            'data' => $faqs,
        ]);
    }

    public function storeOfficer(Request $request)
    {
        $validated = $request->validate([
            'userId' => 'nullable|integer|exists:users,id',
            'fullName' => 'required|string|max:255',
            'positionTitle' => 'required|string|max:100',
            'role' => 'required|string|in:ketua,sekretaris,bendahara,pengawas,pengurus',
            'roleTag' => 'nullable|string|max:100',
            'avatarUrl' => 'nullable|string',
            'duty' => 'nullable|string',
            'skNumber' => 'nullable|string|max:100',
            'termStartYear' => 'nullable|integer|min:2000|max:2100',
            'termEndYear' => 'nullable|integer|min:2000|max:2100',
            'badgeColor' => 'nullable|string|max:100',
            'displayOrder' => 'nullable|integer|min:0',
            'isPublicDisplayed' => 'nullable|boolean',
            'status' => 'nullable|string|in:ACTIVE,INACTIVE',
        ]);

        $officers = $this->normalizeItems(
            'officers',
            $this->getSectionPayload('officers')
        );

        $maxOrder = (int) collect($officers)->max('display_order');

        $officer = [
            'id' => (string) Str::uuid(),
            'user_id' => $validated['userId'] ?? null,
            'full_name' => $validated['fullName'],
            'position_title' => $validated['positionTitle'],
            'role' => $validated['role'],
            'role_tag' => $validated['roleTag'] ?? 'Pengurus Operasional',
            'avatar_url' => $validated['avatarUrl'] ?? null,
            'duty' => $validated['duty'] ?? '',
            'sk_number' => $validated['skNumber'] ?? '',
            'term_start_year' => $validated['termStartYear'] ?? 2023,
            'term_end_year' => $validated['termEndYear'] ?? 2028,
            'badge_color' => $validated['badgeColor'] ?? 'emerald',
            'display_order' => $validated['displayOrder'] ?? ($maxOrder + 1),
            'is_public_displayed' => $validated['isPublicDisplayed'] ?? true,
            'status' => $validated['status'] ?? 'ACTIVE',
        ];

        $officers[] = $officer;

        $this->saveSectionPayload(
            'officers',
            $officers
        );

        $this->writeAuditLog(
            $request,
            'CREATE',
            $officer['id'],
            "Menambahkan pengurus ke struktur organisasi: {$officer['full_name']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Pengurus berhasil ditambahkan ke struktur CMS.',
            'data' => $this->formatImageUrls(
                $this->formatOfficer($officer)
            ),
        ]);
    }

    public function updateOfficer(Request $request, $id)
    {
        $validated = $request->validate([
            'userId' => 'sometimes|nullable|integer|exists:users,id',
            'fullName' => 'sometimes|required|string|max:255',
            'positionTitle' => 'sometimes|required|string|max:100',
            'role' => 'sometimes|required|string|in:ketua,sekretaris,bendahara,pengawas,pengurus',
            'roleTag' => 'sometimes|nullable|string|max:100',
            'avatarUrl' => 'sometimes|nullable|string',
            'duty' => 'sometimes|nullable|string',
            'skNumber' => 'sometimes|nullable|string|max:100',
            'termStartYear' => 'sometimes|nullable|integer|min:2000|max:2100',
            'termEndYear' => 'sometimes|nullable|integer|min:2000|max:2100',
            'badgeColor' => 'sometimes|nullable|string|max:100',
            'displayOrder' => 'sometimes|integer|min:0',
            'isPublicDisplayed' => 'sometimes|boolean',
            'status' => 'sometimes|string|in:ACTIVE,INACTIVE',
        ]);

        $oldPayload = $this->getSectionPayload('officers');

        $officers = $this->normalizeItems(
            'officers',
            $oldPayload
        );

        $index = $this->findItemIndex(
            'officers',
            $officers,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => false,
                'message' => 'Pengurus tidak ditemukan.',
            ], 404);
        }

        $oldOfficer = $officers[$index];
        $officer = $oldOfficer;

        $fieldMapping = [
            'userId' => 'user_id',
            'fullName' => 'full_name',
            'positionTitle' => 'position_title',
            'role' => 'role',
            'roleTag' => 'role_tag',
            'avatarUrl' => 'avatar_url',
            'duty' => 'duty',
            'skNumber' => 'sk_number',
            'termStartYear' => 'term_start_year',
            'termEndYear' => 'term_end_year',
            'badgeColor' => 'badge_color',
            'displayOrder' => 'display_order',
            'isPublicDisplayed' => 'is_public_displayed',
            'status' => 'status',
        ];

        foreach ($fieldMapping as $requestField => $payloadField) {
            if (array_key_exists($requestField, $validated)) {
                $officer[$payloadField] = $validated[$requestField];
            }
        }

        $officers[$index] = $officer;

        $this->saveSectionPayload(
            'officers',
            array_values($officers)
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $officers
        );

        $this->writeAuditLog(
            $request,
            'UPDATE',
            (string) $officer['id'],
            "Memperbarui profil pengurus: {$officer['full_name']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Data pengurus berhasil diperbarui.',
            'data' => $this->formatImageUrls(
                $this->formatOfficer($officer)
            ),
        ]);
    }

    public function deleteOfficer(Request $request, $id)
    {
        $oldPayload = $this->getSectionPayload('officers');

        $officers = $this->normalizeItems(
            'officers',
            $oldPayload
        );

        $index = $this->findItemIndex(
            'officers',
            $officers,
            (string) $id
        );

        if ($index === null) {
            return response()->json([
                'success' => true,
                'message' => 'Pengurus berhasil dihapus dari struktur CMS.',
            ]);
        }

        $officer = $officers[$index];

        unset($officers[$index]);

        $officers = array_values($officers);

        $this->saveSectionPayload(
            'officers',
            $officers
        );

        $this->cleanupReplacedImages(
            $oldPayload,
            $officers
        );

        $this->writeAuditLog(
            $request,
            'DELETE',
            (string) $officer['id'],
            "Menghapus pengurus dari struktur organisasi: {$officer['full_name']}"
        );

        $this->refreshPublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Pengurus berhasil dihapus dari struktur CMS.',
        ]);
    }
}