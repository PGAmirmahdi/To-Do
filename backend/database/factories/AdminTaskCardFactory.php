<?php

namespace Database\Factories;

use App\Models\AdminTaskBox;
use App\Models\AdminTaskCard;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdminTaskCard>
 */
class AdminTaskCardFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ['box_id' => AdminTaskBox::factory(), 'created_by' => User::factory(), 'title' => fake()->sentence(), 'status' => 'pending', 'sort_order' => 1];
    }
}
