<?php

use App\Http\Controllers\Admin\AdminAuditLogController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminEmployeeController;
use App\Http\Controllers\Admin\AdminHubController;
use App\Http\Controllers\Admin\AdminLearningDevelopmentController;
use App\Http\Controllers\Admin\AdminProfileController;
use App\Http\Controllers\Admin\AdminReportController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Auth\ActivationController;
use App\Http\Controllers\Employee\EmployeeDashboardController;
use App\Http\Controllers\Employee\EmployeeLearningController;
use App\Http\Controllers\Employee\EmployeeProfileController;
use App\Http\Controllers\HRDC\HrdcPortalController;
use App\Http\Controllers\IntakeController;
use App\Http\Controllers\Secretariat\SecretariatPortalController;
use App\Http\Controllers\Supervisor\SupervisorLnaController;
use App\Http\Controllers\Supervisor\SupervisorPortalController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::redirect('/', '/login')->name('home');

// Public intake landing page — employees redirected here from smart-pms when training-locked.
// No auth middleware: employee may not have an L&D account yet.
Route::get('/intake', [IntakeController::class, 'show'])->name('intake');
Route::get('/activate-account', function (Request $request) {
    if ($request->user()) {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }

    return Inertia::render('Auth/Login', [
        'canResetPassword' => Features::enabled(Features::resetPasswords()),
        'status' => $request->session()->get('status'),
        'mode' => 'activate-verify',
        'token' => $request->query('token', ''),
    ]);
});
Route::get('/activate-account/complete', function (Request $request) {
    if ($request->user()) {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }

    return Inertia::render('Auth/Login', [
        'canResetPassword' => Features::enabled(Features::resetPasswords()),
        'status' => $request->session()->get('status'),
        'mode' => 'activate-complete',
        'token' => $request->query('token', ''),
        'email' => $request->query('email', ''),
    ]);
});
Route::get('/activate-account/sign-in', function (Request $request) {
    if ($request->user()) {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }

    return Inertia::render('Auth/Login', [
        'canResetPassword' => Features::enabled(Features::resetPasswords()),
        'status' => $request->session()->get('status'),
        'mode' => 'login',
    ]);
});
Route::get('/logout', function (Request $request) {
    $user = $request->user();

    if (! $user) {
        return redirect('/login');
    }

    $role = $user->getRoleNames()->first();

    $target = match ($role) {
        'system-admin' => '/admin',
        'secretariat' => '/secretariat',
        'hrdc' => '/hrdc',
        'supervisor' => '/supervisor',
        default => '/employee',
    };

    return redirect($target);
});

Route::middleware('auth')->get('/dashboard', function (Request $request) {
    $role = $request->user()->getRoleNames()->first();

    $target = match ($role) {
        'system-admin' => '/admin',
        'secretariat' => '/secretariat',
        'hrdc' => '/hrdc',
        'supervisor' => '/supervisor',
        default => '/employee',
    };

    return redirect($target);
})->name('dashboard');

Route::post('/send/id', [ActivationController::class, 'sendId'])->middleware('throttle:10,1')->name('activation.send');
Route::post('/activate/complete', [ActivationController::class, 'complete'])->middleware('throttle:10,1')->name('activation.complete');

Route::middleware('auth')->prefix('api/notifications')->group(function () {
    Route::get('/', [NotificationController::class, 'index']);
    Route::post('/{id}/read', [NotificationController::class, 'markRead']);
    Route::post('/read-all', [NotificationController::class, 'markAllRead']);
});

Route::middleware('auth')->get('/training-attendance/proof/{trainingAttendanceSubmission}', [EmployeeLearningController::class, 'attendanceProof']);

Route::middleware(['auth', 'audit', 'role:system-admin'])->prefix('admin')->group(function () {
    Route::get('/', AdminDashboardController::class);
    Route::get('/audit-logs', [AdminAuditLogController::class, 'index']);
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::post('/users', [AdminUserController::class, 'store']);
    Route::post('/users/manual-employee', [AdminUserController::class, 'storeManualEmployee']);
    Route::patch('/users/{user}/role', [AdminUserController::class, 'updateRole']);
    Route::post('/users/{user}/resend-activation', [AdminUserController::class, 'resendActivation']);
    Route::delete('/users/{account}', [AdminUserController::class, 'destroy']);
    Route::get('/employees', [AdminEmployeeController::class, 'index']);
    Route::post('/employees/import', [AdminEmployeeController::class, 'import']);
    Route::patch('/employees/{employeeRecord}', [AdminEmployeeController::class, 'update']);
    Route::get('/settings', AdminLearningDevelopmentController::class);
    Route::get('/settings/export', [AdminReportController::class, 'export']);
    Route::get('/profile', [AdminProfileController::class, 'show']);
    Route::patch('/profile', [AdminProfileController::class, 'update']);

    // HRMO Hub — PMS connection management
    Route::get('/hub', [AdminHubController::class, 'index'])->name('admin.hub.index');
    Route::post('/hub/accept', [AdminHubController::class, 'accept'])->name('admin.hub.accept');
    Route::post('/hub/reject', [AdminHubController::class, 'reject'])->name('admin.hub.reject');
    Route::post('/hub/disconnect', [AdminHubController::class, 'disconnect'])->name('admin.hub.disconnect');
});

Route::middleware(['auth', 'audit', 'role:secretariat'])->prefix('secretariat')->group(function () {
    Route::get('/', [SecretariatPortalController::class, 'dashboard']);
    Route::get('/applications', [SecretariatPortalController::class, 'applications']);
    Route::patch('/applications/{trainingApplication}', [SecretariatPortalController::class, 'processApplication']);
    Route::get('/training-programs', [SecretariatPortalController::class, 'trainingPrograms']);
    Route::post('/training-programs', [SecretariatPortalController::class, 'storeTrainingProgram']);
    Route::patch('/training-programs/{trainingProgram}', [SecretariatPortalController::class, 'updateTrainingProgram']);
    Route::get('/ld-plans', [SecretariatPortalController::class, 'ldPlans']);
    Route::post('/ld-plans', [SecretariatPortalController::class, 'storeLdPlan']);
    Route::get('/training-monitor', [SecretariatPortalController::class, 'trainingMonitor']);
    Route::patch('/training-monitor/{trainingApplication}', [SecretariatPortalController::class, 'updateTrainingMonitor']);
    Route::patch('/training-monitor/attendance/{trainingAttendanceSubmission}/confirm', [SecretariatPortalController::class, 'confirmTrainingAttendance']);
    Route::get('/lap-submissions', [SecretariatPortalController::class, 'lapSubmissions']);
    Route::patch('/lap-submissions/{learningActionPlan}', [SecretariatPortalController::class, 'processLap']);
    Route::get('/reports', [SecretariatPortalController::class, 'reports']);
    Route::get('/reports/export', [SecretariatPortalController::class, 'exportReport']);
    Route::get('/reports/ld-plans', [SecretariatPortalController::class, 'ldPlanReports']);
    Route::get('/reports/ld-plans/export', [SecretariatPortalController::class, 'exportLdPlanReport']);
    Route::get('/profile', [SecretariatPortalController::class, 'profile']);
    Route::patch('/profile', [SecretariatPortalController::class, 'updateProfile']);
    Route::redirect('/schedules', '/secretariat/training-monitor');
    Route::redirect('/nominations', '/secretariat/applications');
    Route::redirect('/attendance', '/secretariat/lap-submissions');
});

Route::middleware(['auth', 'audit', 'role:hrdc'])->prefix('hrdc')->group(function () {
    Route::get('/', [HrdcPortalController::class, 'dashboard']);
    Route::get('/training-applications/{trainingApplication}', [HrdcPortalController::class, 'applicationShow']);
    Route::get('/ld-plans', [HrdcPortalController::class, 'plans']);
    Route::get('/ld-plans/{learningDevelopmentPlan}', [HrdcPortalController::class, 'planShow']);
    Route::patch('/ld-plans/{learningDevelopmentPlan}/receive', [HrdcPortalController::class, 'receivePlan']);
    Route::get('/program-approvals', [HrdcPortalController::class, 'programApprovals']);
    Route::patch('/program-approvals/{proposedTrainingProgram}', [HrdcPortalController::class, 'reviewProgram']);
    Route::get('/reports', [HrdcPortalController::class, 'reports']);
    Route::get('/profile', [HrdcPortalController::class, 'profile']);
    Route::patch('/profile', [HrdcPortalController::class, 'updateProfile']);
    Route::redirect('/training-plans', '/hrdc/ld-plans');
    Route::redirect('/nominations', '/hrdc/program-approvals');
    Route::redirect('/evaluations', '/hrdc/program-approvals');
});

Route::middleware(['auth', 'audit', 'role:supervisor'])->prefix('supervisor')->group(function () {
    Route::get('/', [SupervisorPortalController::class, 'dashboard']);
    Route::get('/team', [SupervisorPortalController::class, 'teamIndex']);
    Route::get('/lna-reviews', [SupervisorLnaController::class, 'index']);
    Route::patch('/lna-reviews/{learningNeedsAnalysis}', [SupervisorLnaController::class, 'update']);
    Route::get('/trainings', [SupervisorPortalController::class, 'trainings']);
    Route::get('/idp', [SupervisorPortalController::class, 'idpIndex']);
    Route::get('/idp/{learningActionPlan}', [SupervisorPortalController::class, 'idpShow']);
    Route::get('/profile', [SupervisorPortalController::class, 'profile']);
    Route::patch('/profile', [SupervisorPortalController::class, 'updateProfile']);
});

Route::middleware(['auth', 'audit', 'employee.access', 'trainee.only'])->prefix('employee')->group(function () {
    Route::get('/', EmployeeDashboardController::class);
    Route::get('/recommendations', [EmployeeLearningController::class, 'trainings']);
    Route::get('/training-applications', [EmployeeLearningController::class, 'applications']);
    Route::post('/training-applications', [EmployeeLearningController::class, 'storeTraining']);
    Route::post('/training-applications/invitational', [EmployeeLearningController::class, 'storeInvitationalTraining']);
    Route::get('/training-attendance', [EmployeeLearningController::class, 'trainingAttendance']);
    Route::post('/training-applications/{trainingApplication}/attendance-proof', [EmployeeLearningController::class, 'submitTrainingAttendance']);
    Route::redirect('/my-trainings', '/employee/training-applications');
    Route::get('/training-applications/{trainingApplication}', [EmployeeLearningController::class, 'showApplication']);
    Route::redirect('/my-idp', '/employee/learning-needs-analysis');
    Route::get('/learning-needs-analysis', [EmployeeLearningController::class, 'learningNeedsAnalysis']);
    Route::post('/learning-needs-analysis', [EmployeeLearningController::class, 'storeLna']);
    Route::get('/learning-action-plan', [EmployeeLearningController::class, 'learningActionPlan']);
    Route::post('/learning-action-plan', [EmployeeLearningController::class, 'storeLap']);
    Route::get('/history', [EmployeeLearningController::class, 'history']);
    Route::get('/profile', [EmployeeProfileController::class, 'show']);
    Route::patch('/profile', [EmployeeProfileController::class, 'update']);
});

require __DIR__.'/settings.php';
