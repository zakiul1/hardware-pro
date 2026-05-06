<?php

use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\AreaController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BackupController;
use App\Http\Controllers\Api\BusinessSettingController;
use App\Http\Controllers\Api\GlobalSearchController;
use App\Http\Controllers\Api\StatementController;
use App\Http\Controllers\Api\ClosingReportController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\SaleReturnController;
use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\PurchaseController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\StaffController;
use App\Http\Controllers\Api\SupplierPaymentController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\Api\UnitController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/search', [GlobalSearchController::class, 'index']);

    Route::apiResource('categories', CategoryController::class)->except(['show']);
    Route::apiResource('brands', BrandController::class)->except(['show']);
    Route::apiResource('units', UnitController::class)->except(['show']);
    Route::apiResource('suppliers', SupplierController::class);
    Route::post('/suppliers/{supplier}/documents', [SupplierController::class, 'uploadDocument']);
    Route::delete('/suppliers/{supplier}/documents/{document}', [SupplierController::class, 'destroyDocument']);
    Route::get('/suppliers/{supplier}/statement/pdf', [StatementController::class, 'supplierPdf']);
    Route::apiResource('areas', AreaController::class)->except(['show']);
    Route::apiResource('products', ProductController::class);
    Route::apiResource('customers', CustomerController::class);
    Route::post('/customers/{customer}/documents', [CustomerController::class, 'uploadDocument']);
    Route::delete('/customers/{customer}/documents/{document}', [CustomerController::class, 'destroyDocument']);
    Route::get('/customers/{customer}/statement/pdf', [StatementController::class, 'customerPdf']);
    Route::get('/customers/{customer}/due-reminder', [StatementController::class, 'customerReminder']);
    Route::get('/reports/customer-dues', [CustomerController::class, 'dueReport']);

    Route::apiResource('sales', SaleController::class)->only(['index', 'store', 'show', 'update', 'destroy']);
    Route::apiResource('sale-returns', SaleReturnController::class)->only(['index', 'store']);
    Route::get('/sales/{sale}/pdf', [SaleController::class, 'pdf']);
    Route::post('/payments', [PaymentController::class, 'store']);

    Route::apiResource('purchases', PurchaseController::class)->only(['index', 'store', 'show', 'destroy']);
    Route::post('/supplier-payments', [SupplierPaymentController::class, 'store']);
    Route::get('/supplier-payments', [SupplierPaymentController::class, 'index']);

    Route::get('/expense-categories', [ExpenseController::class, 'categories']);
    Route::post('/expense-categories', [ExpenseController::class, 'storeCategory']);
    Route::put('/expense-categories/{category}', [ExpenseController::class, 'updateCategory']);
    Route::delete('/expense-categories/{category}', [ExpenseController::class, 'destroyCategory']);
    Route::apiResource('expenses', ExpenseController::class)->only(['index', 'store', 'update', 'destroy']);

    Route::get('/reports/profit-loss', [ReportController::class, 'profitLoss']);
    Route::get('/reports/closing', [ClosingReportController::class, 'index']);
    Route::get('/reports/sales', [ReportController::class, 'sales']);
    Route::get('/reports/purchases', [ReportController::class, 'purchases']);
    Route::get('/reports/stock', [ReportController::class, 'stock']);
    Route::get('/reports/export/{type}', [ReportController::class, 'export']);

    Route::get('/staff/permissions', [StaffController::class, 'permissions']);
    Route::apiResource('staff', StaffController::class)->parameters(['staff' => 'staff'])->except(['show']);
    Route::get('/activity-logs', [ActivityLogController::class, 'index']);

    Route::get('/backups', [BackupController::class, 'index']);
    Route::post('/backups', [BackupController::class, 'store']);
    Route::get('/backups/{backup}/download', [BackupController::class, 'download']);
    Route::delete('/backups/{backup}', [BackupController::class, 'destroy']);
    Route::post('/backups/restore', [BackupController::class, 'restore']);

    Route::get('/settings', [BusinessSettingController::class, 'index']);
    Route::put('/settings', [BusinessSettingController::class, 'update']);
    Route::get('/notifications', [NotificationController::class, 'index']);

    Route::get('/low-stock-products', [ProductController::class, 'lowStock']);
    Route::get('/products/{product}/label', [ProductController::class, 'label']);
    Route::post('/products/{product}/stock-in', [ProductController::class, 'stockIn']);
    Route::post('/products/{product}/stock-out', [ProductController::class, 'stockOut']);
});
