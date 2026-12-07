<?php

namespace Database\Factories;

use App\Models\AdminTaskBoard;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdminTaskBoard>
 */
class AdminTaskBoardFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ['title' => fake()->words(3, true), 'slug' => fake()->unique()->slug()];
    }
}
