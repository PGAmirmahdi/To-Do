<?php

namespace Database\Factories;

use App\Models\PanelDevice;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PanelDevice>
 */
class PanelDeviceFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ['user_id' => User::factory(), 'label' => 'Chrome', 'token' => fake()->sha256(), 'token_hash' => fake()->sha256()];
    }
}
