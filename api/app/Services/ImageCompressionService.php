<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class ImageCompressionService
{
    /**
     * Kompresi dan simpan gambar (mendukung UploadedFile atau data:image/ base64)
     *
     * @param mixed $input UploadedFile|string
     * @param string $folder Subfolder di dalam storage/app/public/
     * @param int $maxWidth Resolusi lebar maksimal (default 1920px untuk web)
     * @param int $maxHeight Resolusi tinggi maksimal (default 1080px)
     * @param int $quality Tingkat kompresi WebP/JPEG (default 80%)
     * @return string|null Path URL publik (/storage/...) atau null jika gagal
     */
    public static function compressAndSave($input, string $folder = 'cms', int $maxWidth = 1920, int $maxHeight = 1080, int $quality = 80, string $disk = 'public'): ?string
    {
        if (empty($input)) {
            return null;
        }

        // Jika sudah berupa URL biasa (http://, https://, atau /storage/), biarkan apa adanya
        if (is_string($input) && !str_starts_with($input, 'data:image')) {
            return $input;
        }

        $binaryData = null;
        $originalExt = 'jpg';

        if ($input instanceof UploadedFile) {
            $binaryData = file_get_contents($input->getRealPath());
            $originalExt = strtolower($input->getClientOriginalExtension()) ?: 'jpg';
        } elseif (is_string($input) && preg_match('/^data:image\/([a-zA-Z0-9\+\-\.]+);base64,(.+)$/', $input, $matches)) {
            $originalExt = strtolower($matches[1]);
            $binaryData = base64_decode($matches[2]);
        } elseif (is_string($input)) {
            $binaryData = $input;
        }

        if (!$binaryData) {
            return is_string($input) ? $input : null;
        }

        // Pastikan folder tujuan exists (sesuai disk)
        $isLocal = ($disk === 'local');
        $targetDir = $isLocal ? storage_path("app/{$folder}") : storage_path("app/public/{$folder}");
        if (!File::isDirectory($targetDir)) {
            File::makeDirectory($targetDir, 0755, true, true);
        }

        // Cek dukungan ekstensi GD
        if (function_exists('imagecreatefromstring')) {
            try {
                $srcImage = @imagecreatefromstring($binaryData);
                if ($srcImage !== false) {
                    $origWidth = imagesx($srcImage);
                    $origHeight = imagesy($srcImage);

                    // Hitung rasio resize agar proporsional
                    $scale = 1.0;
                    if ($origWidth > $maxWidth || $origHeight > $maxHeight) {
                        $scale = min($maxWidth / max(1, $origWidth), $maxHeight / max(1, $origHeight));
                    }

                    $newWidth = max(1, (int) round($origWidth * $scale));
                    $newHeight = max(1, (int) round($origHeight * $scale));

                    $newImage = imagecreatetruecolor($newWidth, $newHeight);

                    // Pertahankan transparansi PNG / WebP
                    imagealphablending($newImage, false);
                    imagesavealpha($newImage, true);
                    $transparent = imagecolorallocatealpha($newImage, 255, 255, 255, 127);
                    imagefilledrectangle($newImage, 0, 0, $newWidth, $newHeight, $transparent);

                    // Resize dengan interpolasi halus
                    imagecopyresampled($newImage, $srcImage, 0, 0, 0, 0, $newWidth, $newHeight, $origWidth, $origHeight);

                    // Simpan sebagai WebP teroptimasi jika didukung, jika tidak simpan sebagai JPEG
                    if (function_exists('imagewebp')) {
                        $filename = Str::random(24) . '.webp';
                        $fullPath = $targetDir . DIRECTORY_SEPARATOR . $filename;
                        imagewebp($newImage, $fullPath, $quality);
                    } else {
                        $filename = Str::random(24) . '.jpg';
                        $fullPath = $targetDir . DIRECTORY_SEPARATOR . $filename;
                        imagejpeg($newImage, $fullPath, $quality);
                    }

                    imagedestroy($srcImage);
                    imagedestroy($newImage);

                    return $isLocal ? "{$folder}/{$filename}" : "/storage/{$folder}/{$filename}";
                }
            } catch (\Throwable $e) {
                // Fallback jika pemrosesan GD gagal
            }
        }

        // Fallback jika GD tidak tersedia: simpan binary langsung (hindari svg untuk cegah XSS)
        $fallbackExt = in_array($originalExt, ['jpeg', 'jpg', 'png', 'webp', 'gif']) ? $originalExt : 'jpg';
        $filename = Str::random(24) . '.' . $fallbackExt;
        $fullPath = $targetDir . DIRECTORY_SEPARATOR . $filename;
        file_put_contents($fullPath, $binaryData);

        return $isLocal ? "{$folder}/{$filename}" : "/storage/{$folder}/{$filename}";
    }
}
