<?php

namespace Tests\Feature;

use App\Models\PanelDevice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Kreait\Firebase\Contract\Messaging;
use Kreait\Firebase\Messaging\CloudMessage;
use Kreait\Laravel\Firebase\Facades\Firebase;
use Mockery;
use Tests\TestCase;

class AuthFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_password_login_accepts_email_and_localized_phone(): void
    {
        $user = User::factory()->create(['phone' => '09121234567']);

        $this->postJson('/api/v1/auth/password', ['identifier' => strtoupper($user->email), 'password' => 'password'])
            ->assertOk()->assertJsonPath('id', $user->id);
        $this->getJson('/api/v1/auth/account')->assertOk()->assertJsonMissingPath('password');
        $this->postJson('/api/v1/auth/logout')->assertNoContent();

        $this->postJson('/api/v1/auth/password', ['identifier' => '+۹۸۹۱۲۱۲۳۴۵۶۷', 'password' => 'password'])
            ->assertOk()->assertJsonPath('id', $user->id);
        $this->postJson('/api/v1/auth/logout')->assertNoContent();
        $user->update(['active' => false]);
        $this->postJson('/api/v1/auth/password', ['identifier' => $user->email, 'password' => 'password'])
            ->assertUnprocessable();
    }

    public function test_sms_code_and_recovery_grant_are_single_use(): void
    {
        $user = User::factory()->create(['phone' => '09121234567']);
        config(['panel.sms.console_url' => 'https://console.melipayamak.com/api/send/simple/test', 'panel.sms.sender' => '1000']);
        Http::fake(['console.melipayamak.com/*' => Http::response(['recId' => 123])]);
        $phone = ['phone' => $user->phone];

        $this->postJson('/api/v1/auth/send', $phone)->assertOk();
        $sms = Http::recorded()->last()[0]->data()['text'];
        preg_match('/\d{6}$/', $sms, $match);
        $this->postJson('/api/v1/auth/verify', $phone + ['code' => $match[0]])->assertOk()->assertJsonPath('id', $user->id);
        $this->postJson('/api/v1/auth/logout')->assertNoContent();
        $this->postJson('/api/v1/auth/verify', $phone + ['code' => $match[0]])->assertUnprocessable();

        $this->travel(61)->seconds();
        $this->postJson('/api/v1/auth/password/send', $phone)->assertOk();
        preg_match('/\d{6}$/', Http::recorded()->last()[0]->data()['text'], $match);
        $grant = $this->postJson('/api/v1/auth/password/verify', $phone + ['code' => $match[0]])->assertOk()->json('reset_token');

        $data = $phone + ['reset_token' => $grant, 'password' => 'new-password', 'password_confirmation' => 'new-password'];
        $this->postJson('/api/v1/auth/password/reset', $data)->assertNoContent();
        $this->postJson('/api/v1/auth/password/reset', $data)->assertUnprocessable();
        $this->postJson('/api/v1/auth/password', ['identifier' => $user->email, 'password' => 'password'])->assertUnprocessable();
        $this->postJson('/api/v1/auth/password', ['identifier' => $user->email, 'password' => 'new-password'])->assertOk();
    }

    public function test_google_callback_uses_session_state_and_links_verified_account(): void
    {
        $user = User::factory()->create(['email' => 'member@gmail.com']);
        config(['panel.google' => ['client_id' => 'client', 'client_secret' => 'secret', 'redirect_uri' => 'http://localhost:3000/api/v1/auth/google/callback']]);
        Http::preventStrayRequests();
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response(['access_token' => 'access']),
            'openidconnect.googleapis.com/*' => Http::response(['sub' => 'verified-subject', 'email' => $user->email, 'email_verified' => true]),
        ]);

        $url = $this->postJson('/api/v1/auth/google/start', ['remember' => true])->assertOk()->json('url');
        parse_str(parse_url($url, PHP_URL_QUERY), $query);
        $this->assertSame('S256', $query['code_challenge_method']);
        $this->get('/api/v1/auth/google/callback?code=code&state='.$query['state'])->assertRedirect(config('panel.frontend_url').'/dashboard');
        $this->assertAuthenticatedAs($user);
        $this->assertSame(hash('sha256', 'verified-subject'), $user->refresh()->google_subject);
        $this->get('/api/v1/auth/google/callback?code=code&state='.$query['state'])->assertRedirect(config('panel.frontend_url').'/login?oauth=failed');
    }

    public function test_push_code_requires_a_trusted_browser_and_the_selected_device(): void
    {
        config(['admin_task_board.push_enabled' => true]);
        $user = User::factory()->create(['phone' => '09121234567']);
        $device = PanelDevice::factory()->create([
            'user_id' => $user->id,
            'label' => 'Device A',
            'browser_hash' => hash('sha256', 'trusted-browser'),
        ]);
        $phone = ['phone' => $user->phone];
        $this->postJson('/api/v1/auth/push/devices', $phone)->assertUnprocessable();
        $this->withCredentials()->withCookie('panel_push_browser', 'trusted-browser')
            ->postJson('/api/v1/auth/push/devices', $phone)->assertOk()->assertJsonPath('devices.0.id', $device->id);

        $code = null;
        $messaging = Mockery::mock(Messaging::class);
        $messaging->shouldReceive('send')->once()->withArgs(function (CloudMessage $message) use (&$code, $device): bool {
            $payload = $message->jsonSerialize();
            preg_match('/\d{6}$/', $payload['notification']['body'], $matches);
            $code = $matches[0];

            return $payload['token'] === $device->token;
        })->andReturn([]);
        Firebase::shouldReceive('messaging')->once()->andReturn($messaging);

        $challenge = $phone + ['device_id' => $device->id];
        $sessionCookie = config('session.cookie');
        $response = $this->postJson('/api/v1/auth/push/send', $challenge)->assertOk();
        $this->withCookie($sessionCookie, $response->getCookie($sessionCookie)->getValue())
            ->postJson('/api/v1/auth/push/verify', $challenge + ['code' => $code])
            ->assertOk()->assertJsonPath('id', $user->id);
    }
}
