<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_task_boards', function (Blueprint $table): void {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('admin_task_boxes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('board_id')->constrained('admin_task_boards')->cascadeOnDelete();
            $table->string('title');
            $table->unsignedInteger('sort_order');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['board_id', 'sort_order']);
        });

        Schema::create('admin_task_box_members', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('box_id')->constrained('admin_task_boxes')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['box_id', 'user_id']);
        });

        Schema::create('admin_task_cards', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('box_id')->constrained('admin_task_boxes')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->enum('status', ['pending', 'done', 'canceled'])->default('pending');
            $table->unsignedInteger('sort_order');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('decision_type')->nullable();
            $table->timestamp('decided_at')->nullable();
            $table->json('decision_note')->nullable();
            $table->timestamp('archived_at')->nullable()->index();
            $table->foreignId('archived_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['box_id', 'sort_order']);
        });

        Schema::create('admin_task_card_assignees', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('card_id')->constrained('admin_task_cards')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['card_id', 'user_id']);
        });

        Schema::create('admin_task_card_decisions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('card_id')->constrained('admin_task_cards')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('decision', ['done', 'canceled']);
            $table->timestamps();
            $table->unique(['card_id', 'user_id']);
        });

        Schema::create('admin_task_card_attachments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('card_id')->constrained('admin_task_cards')->cascadeOnDelete();
            $table->string('disk', 40);
            $table->string('path', 1000);
            $table->string('original_name');
            $table->string('mime_type', 160)->nullable();
            $table->unsignedBigInteger('size');
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['card_attachments', 'card_decisions', 'card_assignees', 'cards', 'box_members', 'boxes', 'boards'] as $table) {
            Schema::dropIfExists('admin_task_'.$table);
        }
    }
};
