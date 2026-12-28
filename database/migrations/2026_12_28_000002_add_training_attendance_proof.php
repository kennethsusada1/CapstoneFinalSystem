<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('training_applications', function (Blueprint $table) {
            $table->string('attendance_proof_path')->nullable();
            $table->timestamp('attendance_submitted_at')->nullable();
            $table->foreignId('attendance_confirmed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('attendance_confirmed_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('training_applications', function (Blueprint $table) {
            $table->dropConstrainedForeignId('attendance_confirmed_by');
            $table->dropColumn(['attendance_proof_path', 'attendance_submitted_at', 'attendance_confirmed_at']);
        });
    }
};
