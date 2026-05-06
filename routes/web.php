<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;


Route::get('/media/{path}', function (string $path) {
    abort_if(str_contains($path, '..'), 404);
    abort_unless(Storage::disk('public')->exists($path), 404);

    return Storage::disk('public')->response($path, null, [
        'Cache-Control' => 'public, max-age=604800',
    ]);
})->where('path', '.*');

Route::view('/login', 'app')->name('login');
Route::view('/{any?}', 'app')->where('any', '.*');
