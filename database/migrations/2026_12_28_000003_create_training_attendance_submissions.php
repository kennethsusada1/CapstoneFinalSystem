<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('training_attendance_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('training_application_id')->constrained()->cascadeOnDelete();
            $table->date('attendance_date');
            $table->string('proof_path');
            $table->timestamp('submitted_at');
            $table->foreignId('confirmed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamps();
            $table->unique(['training_application_id', 'attendance_date'], 'att_sub_application_date_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('training_attendance_submissions');
    }
};
