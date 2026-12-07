<?php

namespace Database\Factories;

use App\Models\AdminTaskBoard;
use App\Models\AdminTaskBox;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdminTaskBox>
 */
class AdminTaskBoxFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ['board_id' => AdminTaskBoard::factory(), 'created_by' => User::factory(), 'title' => fake()->word(), 'sort_order' => 1];
    }
}
