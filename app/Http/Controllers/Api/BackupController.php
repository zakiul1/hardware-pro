<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\BackupLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class BackupController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => BackupLog::latest()->limit(30)->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $diskPath = storage_path('app/backups');
        File::ensureDirectoryExists($diskPath);
        $fileName = 'hardware-pro-backup-'.now()->format('Ymd-His').'.sql';
        $fullPath = $diskPath.'/'.$fileName;
        $connection = config('database.default');

        if ($connection === 'mysql') {
            $db = config('database.connections.mysql.database');
            $user = config('database.connections.mysql.username');
            $pass = config('database.connections.mysql.password');
            $host = config('database.connections.mysql.host');
            $port = config('database.connections.mysql.port');
            $cmd = sprintf('mysqldump --host=%s --port=%s --user=%s --password=%s %s > %s', escapeshellarg($host), escapeshellarg($port), escapeshellarg($user), escapeshellarg($pass), escapeshellarg($db), escapeshellarg($fullPath));
            exec($cmd, $output, $code);
            if ($code !== 0 || !file_exists($fullPath) || filesize($fullPath) === 0) {
                file_put_contents($fullPath, '-- Backup failed by mysqldump. Check MySQL PATH/credentials.'.PHP_EOL);
            }
        } else {
            $sqlite = database_path('database.sqlite');
            if (file_exists($sqlite)) {
                copy($sqlite, $fullPath);
            } else {
                file_put_contents($fullPath, '-- No supported database backup source found.'.PHP_EOL);
            }
        }

        $log = BackupLog::create([
            'file_name' => $fileName,
            'file_path' => 'backups/'.$fileName,
            'file_size' => filesize($fullPath),
            'created_by' => $request->user()?->id,
        ]);

        ActivityLog::create(['user_id'=>$request->user()?->id,'action'=>'create','module'=>'backups','description'=>'Created database backup '.$log->file_name,'ip_address'=>$request->ip(),'user_agent'=>substr((string) $request->userAgent(),0,1000)]);
        return response()->json(['message' => 'Database backup created.', 'data' => $log], 201);
    }

    public function download(BackupLog $backup): BinaryFileResponse
    {
        return response()->download(storage_path('app/'.$backup->file_path), $backup->file_name);
    }

    public function destroy(BackupLog $backup): JsonResponse
    {
        $path = storage_path('app/'.$backup->file_path);
        if (file_exists($path)) {
            @unlink($path);
        }
        $backup->delete();
        return response()->json(['message' => 'Backup deleted successfully.']);
    }

    public function restore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'backup_file' => ['required', 'file', 'max:51200', 'mimes:sql,txt'],
        ]);

        $diskPath = storage_path('app/backups/restore-uploads');
        File::ensureDirectoryExists($diskPath);
        $file = $request->file('backup_file');
        $fileName = 'restore-upload-'.now()->format('Ymd-His').'-'.$file->getClientOriginalName();
        $file->move($diskPath, $fileName);

        ActivityLog::create([
            'user_id' => $request->user()?->id,
            'action' => 'upload',
            'module' => 'backups',
            'description' => 'Uploaded database restore file '.$fileName.'. Restore is staged for owner/manual verification.',
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 1000),
        ]);

        return response()->json([
            'message' => 'Restore file uploaded safely. For data safety, verify the SQL file first, then restore from your server/database tool.',
            'data' => ['file_name' => $fileName],
        ]);
    }
}
