<?php

namespace Tests\Feature;

use Tests\TestCase;

class CorsTest extends TestCase
{
    public function test_cors_preflight_request_from_localhost_custom_port(): void
    {
        $response = $this->withHeaders([
            'Origin' => 'http://localhost:8443',
            'Access-Control-Request-Method' => 'POST',
            'Access-Control-Request-Headers' => 'Content-Type, Authorization, Accept',
        ])->json('OPTIONS', '/api/login');

        $response->assertStatus(204);
        $response->assertHeader('Access-Control-Allow-Origin', 'http://localhost:8443');
        $response->assertHeader('Access-Control-Allow-Credentials', 'true');
    }

    public function test_cors_preflight_request_from_127_0_0_1_port(): void
    {
        $response = $this->withHeaders([
            'Origin' => 'http://127.0.0.1:3000',
            'Access-Control-Request-Method' => 'GET',
        ])->json('OPTIONS', '/api/test-cors');

        $response->assertStatus(204);
        $response->assertHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:3000');
        $response->assertHeader('Access-Control-Allow-Credentials', 'true');
    }

    public function test_cors_disallows_unauthorized_external_origin(): void
    {
        $response = $this->withHeaders([
            'Origin' => 'https://malicious-site.example.com',
            'Access-Control-Request-Method' => 'GET',
        ])->json('OPTIONS', '/api/login');

        $this->assertFalse(
            $response->headers->has('Access-Control-Allow-Origin'),
            'Origin tidak terdaftar tidak boleh mendapatkan header Access-Control-Allow-Origin'
        );
    }
}
