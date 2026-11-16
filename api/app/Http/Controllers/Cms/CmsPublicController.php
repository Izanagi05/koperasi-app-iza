<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsContent; 
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class CmsPublicController extends Controller
{
    public const CACHE_KEY = 'cms_public_content';

    public const CACHE_TTL_SECONDS = 86400; // 24 jam

    /**
     * Mengambil ID item JSON.
     *
     * Digunakan untuk item lama yang belum memiliki ID.
     * Logikanya harus konsisten dengan CmsAdminController.
     */
   
private function getItemId(string $section, array $item, int $index = 0): string
{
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

// private function getItemId(string $section, array $item, int $index = 0): string
// {
//     if (!empty($item['id'])) {
//         return (string) $item['id'];
//     }

//     if ($section === 'services' && !empty($item['code'])) {
//         return (string) $item['code'];
//     }

//     $identity = match ($section) {
//         'missions' => $item['title'] ?? $item['mission_order'] ?? $index,
//         'gallery' => $item['title'] ?? $index,
//         'faqs' => $item['question'] ?? $index,
//         'officers' => $item['user_id'] ?? $item['full_name'] ?? $index,
//         default => $index,
//     };

//     return substr(
//         hash('sha256', $section . '|' . (string) $identity),
//         0,
//         24
//     );
// }


    /**
     * Mengecek apakah sebuah section atau item aktif.
     *
     * Jika is_active belum tersedia, dianggap aktif.
     */
    private function isActive(array $payload): bool
    {
        return (bool) ($payload['is_active'] ?? true);
    }

    /**
     * Mengambil seluruh konten CMS untuk landing page.
     *
     * Data CMS berasal dari satu tabel:
     * c_m_s_contents
     *
     * Officer tetap berasal dari tabel officers.
     */
    public function getContent()
    {
        $data = Cache::remember(
            self::CACHE_KEY,
            self::CACHE_TTL_SECONDS,
            function () {

                /*
                |--------------------------------------------------------------------------
                | 1. Ambil Seluruh Section CMS
                |--------------------------------------------------------------------------
                |
                | Cukup satu query untuk mengambil seluruh section.
                |
                */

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
                /*
                |--------------------------------------------------------------------------
                | Helper Mengambil Payload
                |--------------------------------------------------------------------------
                */

                $getPayload = function (string $sectionKey, array $default = []) use ($contents) {
                    $content = $contents->get($sectionKey);

                    if (!$content || !is_array($content->content_payload)) {
                        return $default;
                    }

                    return $content->content_payload;
                };

                /*
                |--------------------------------------------------------------------------
                | 2. Branding
                |--------------------------------------------------------------------------
                */

                $branding = $getPayload('branding', [
                    'logo_url' => '/assets/logo.png',
                    'site_title' => 'Koperasi Buruh Migran',
                    'tagline' => 'Peduli Buruh Migran Indramayu',
                    'favicon_url' => null,
                ]);

                /*
                |--------------------------------------------------------------------------
                | 3. Hero
                |--------------------------------------------------------------------------
                */

                $hero = $getPayload('hero');

                if (!$this->isActive($hero)) {
                    $hero = [];
                }

                /*
                |--------------------------------------------------------------------------
                | 4. About & Missions
                |--------------------------------------------------------------------------
                */

                $about = $getPayload('about');

                $missions = [];

                if (!empty($about) && $this->isActive($about)) {

                    $missions = collect($about['missions'] ?? [])
                        ->filter(function ($mission) {
                            return is_array($mission) && $this->isActive($mission);
                        })
                        ->sortBy('mission_order')
                        ->values()
                        ->map(function ($mission, $index) {
                            return [
                                'id' => $this->getItemId(
                                    'missions',
                                    $mission,
                                    $index
                                ),
                                'num' => $mission['num_label'] ?? '',
                                'title' => $mission['title'] ?? '',
                                'desc' => $mission['description'] ?? '',
                                'tag' => $mission['tag'] ?? '',
                            ];
                        });
                }

                if (!$this->isActive($about)) {
                    $about = [];
                }

                /*
                |--------------------------------------------------------------------------
                | 5. Officers
                |--------------------------------------------------------------------------
                |
                | Struktur pengurus tetap menggunakan relasi tabel officers.
                |
                */

               
$officersData = $getPayload('officers', []);

$officers = collect($officersData)
    ->filter(function ($officer) {
        return is_array($officer)
            && ($officer['is_public_displayed'] ?? true)
            && ($officer['status'] ?? 'ACTIVE') === 'ACTIVE';
    })
    ->sortBy('display_order')
    ->values()
    ->map(function ($officer, $index) {
        return [
            'id' => $this->getItemId('officers', $officer, $index),
            'fullName' => $officer['full_name'] ?? '',
            'positionTitle' => $officer['position_title'] ?? '',
            'role' => $officer['role'] ?? '',
            'roleTag' => $officer['role_tag'] ?? '',
            'avatarUrl' => $officer['avatar_url'] ?? null,
            'duty' => $officer['duty'] ?? '',
            'skNumber' => $officer['sk_number'] ?? '',
            'termStartYear' => $officer['term_start_year'] ?? null,
            'termEndYear' => $officer['term_end_year'] ?? null,
            'badgeColor' => $officer['badge_color'] ?? 'emerald',
            'displayOrder' => $officer['display_order'] ?? 0,
        ];
    });


                /*
                |--------------------------------------------------------------------------
                | 6. Services
                |--------------------------------------------------------------------------
                */

                $servicesData = $getPayload('services', []);

                $services = collect($servicesData)
                    ->filter(function ($service) {
                        return is_array($service) && $this->isActive($service);
                    })
                    ->sort(function ($a, $b) {
                        $orderComparison = (
                            (int) ($a['order_index'] ?? 0)
                        ) <=> (
                            (int) ($b['order_index'] ?? 0)
                        );

                        if ($orderComparison !== 0) {
                            return $orderComparison;
                        }

                        return strnatcasecmp(
                            (string) ($a['code'] ?? ''),
                            (string) ($b['code'] ?? '')
                        );
                    })
                    ->values()
                    ->map(function ($service, $index) {
                        return [
                            'id' => $this->getItemId(
                                'services',
                                $service,
                                $index
                            ),
                            'code' => $service['code'] ?? '',
                            'tag' => $service['tag'] ?? '',
                            'title' => $service['title'] ?? '',
                            'desc' => $service['description'] ?? '',
                            'points' => $service['points'] ?? [],
                            'footerNote' => $service['footer_note'] ?? '',
                        ];
                    });

                /*
                |--------------------------------------------------------------------------
                | 7. Gallery
                |--------------------------------------------------------------------------
                */

                $galleryData = $getPayload('gallery', []);

                $gallery = collect($galleryData)
                    ->filter(function ($item) {
                        return is_array($item) && $this->isActive($item);
                    })
                    ->sortBy('order_index')
                    ->values()
                    ->map(function ($item, $index) {
                        return [
                            'id' => $this->getItemId(
                                'gallery',
                                $item,
                                $index
                            ),
                            'title' => $item['title'] ?? '',
                            'category' => $item['category'] ?? 'UNIVERSAL',
                            'date' => $item['date'] ?? '',
                            'location' => $item['location'] ?? null,
                            'imageUrl' => $item['image_url'] ?? '',
                            'description' => $item['description'] ?? null,
                            'isFeatured' => (bool) ($item['is_featured'] ?? false),
                        ];
                    });

                /*
                |--------------------------------------------------------------------------
                | 8. Contact
                |--------------------------------------------------------------------------
                */

                $contact = $getPayload('contact');

                if (!$this->isActive($contact)) {
                    $contact = [];
                }

                /*
                |--------------------------------------------------------------------------
                | 9. FAQs
                |--------------------------------------------------------------------------
                */

                $faqsData = $getPayload('faqs', []);

                $faqs = collect($faqsData)
                    ->filter(function ($faq) {
                        return is_array($faq) && $this->isActive($faq);
                    })
                    ->sortBy('order_index')
                    ->values()
                    ->map(function ($faq, $index) {
                        return [
                            'id' => $this->getItemId(
                                'faqs',
                                $faq,
                                $index
                            ),
                            'question' => $faq['question'] ?? '',
                            'answer' => $faq['answer'] ?? '',
                        ];
                    });

                /*
                |--------------------------------------------------------------------------
                | 10. Susun Response Landing Page
                |--------------------------------------------------------------------------
                */

                return [
                    'logoUrl' => $branding['logo_url'] ?? '/assets/logo.png',
                    'siteTitle' => $branding['site_title'] ?? 'Koperasi Buruh Migran',
                    'tagline' => $branding['tagline'] ?? 'Peduli Buruh Migran Indramayu',
                    'faviconUrl' => $branding['favicon_url'] ?? null,

                    'hero' => !empty($hero) ? [
                        'badge' => $hero['badge'] ?? '',
                        'titleLine1' => $hero['title_line1'] ?? '',
                        'titleHighlight' => $hero['title_highlight'] ?? '',
                        'titleLine2' => $hero['title_line2'] ?? '',
                        'description' => $hero['description'] ?? '',
                        'ctaText' => $hero['cta_text'] ?? '',
                        'imageUrl' => $hero['image_url'] ?? '',
                        'memberCountBadge' => $hero['member_count_badge'] ?? null,
                        'taglineBadge' => $hero['tagline_badge'] ?? null,
                    ] : null,

                    'about' => !empty($about) ? [
                        'badge' => $about['badge'] ?? '',
                        'headline' => $about['headline'] ?? '',
                        'description' => $about['description'] ?? '',
                        'imageUrl' => $about['image_url'] ?? '',
                        'imageCaption' => $about['image_caption'] ?? '',
                        'legalNumber' => $about['legal_number'] ?? '',
                        'legalDate' => $about['legal_date'] ?? '',
                        'jurisdiction' => $about['jurisdiction'] ?? '',
                        'foundationPrinciple' => $about['foundation_principle'] ?? '',
                        'vision' => $about['vision'] ?? '',
                        'missions' => $missions,
                    ] : null,

                    'officers' => $officers,

                    'services' => $services,

                    'gallery' => $gallery,

                    'contact' => !empty($contact) ? [
                        'address' => $contact['address'] ?? '',
                        'phone' => $contact['phone'] ?? '',
                        'whatsapp' => $contact['whatsapp'] ?? '',
                        'email' => $contact['email'] ?? '',
                        'operatingHours' => $contact['operating_hours'] ?? '',
                        'googleMapsUrl' => $contact['google_maps_url'] ?? null,
                        'mapTitle' => $contact['map_title'] ?? $contact['mapTitle'] ?? null,
                        'mapAddress' => $contact['map_address'] ?? $contact['mapAddress'] ?? ($contact['address'] ?? null),
                        'latitude' => isset($contact['latitude']) && is_numeric($contact['latitude']) ? (float) $contact['latitude'] : null,
                        'longitude' => isset($contact['longitude']) && is_numeric($contact['longitude']) ? (float) $contact['longitude'] : null,
                        'zoom' => isset($contact['zoom']) && is_numeric($contact['zoom']) ? (int) $contact['zoom'] : null,
                    ] : null,

                    'faqs' => $faqs,
                ];
            }
        );

        return response()->json([
            'success' => true,
            'data' => $this->formatImageUrls($data),
        ]);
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

    /**
     * Invalidasi cache CMS saat pengurus memperbarui konten.
     */
    public static function clearCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }
}
