<?php

namespace Database\Factories;

use App\Models\AdminTaskCard;
use App\Models\AdminTaskCardAttachment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdminTaskCardAttachment>
 */
class AdminTaskCardAttachmentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ['card_id' => AdminTaskCard::factory(), 'disk' => 'local', 'path' => 'tasks/'.fake()->uuid().'.txt', 'original_name' => 'note.txt', 'mime_type' => 'text/plain', 'size' => 100];
    }
}
