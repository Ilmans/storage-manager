<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('file_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('storage_profile_id')->constrained()->restrictOnDelete();
            $table->foreignId('folder_id')->nullable()->constrained('folders')->restrictOnDelete();
            $table->string('name');
            $table->string('stored_path')->unique();
            $table->string('mime_type', 191)->default('application/octet-stream');
            $table->unsignedBigInteger('size');
            $table->timestamps();

            $table->index(['owner_id', 'storage_profile_id', 'folder_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('file_entries');
    }
};
