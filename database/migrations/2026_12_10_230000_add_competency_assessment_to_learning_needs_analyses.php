<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('learning_needs_analyses', function (Blueprint $table): void {
            $table->json('competency_assessment')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('learning_needs_analyses', function (Blueprint $table): void {
            $table->dropColumn('competency_assessment');
        });
    }
};
