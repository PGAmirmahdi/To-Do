<?php

namespace Database\Factories;

use App\Models\AdminTaskCard;
use App\Models\AdminTaskCardDecision;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdminTaskCardDecision>
 */
class AdminTaskCardDecisionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ['card_id' => AdminTaskCard::factory(), 'user_id' => User::factory(), 'decision' => 'done'];
    }
}
