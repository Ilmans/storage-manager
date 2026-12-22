<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('storage_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('name');
            $table->string('driver', 16);
            $table->string('local_root')->nullable();
            $table->string('bucket')->nullable();
            $table->string('region')->nullable();
            $table->text('endpoint')->nullable();
            $table->string('access_key')->nullable();
            $table->text('secret_key')->nullable();
            $table->string('prefix')->nullable();
            $table->boolean('path_style')->default(false);
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['owner_id', 'is_default']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('storage_profiles');
    }
};
