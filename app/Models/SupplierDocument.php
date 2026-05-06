<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['supplier_id','type','title','file_path','file_name','mime_type','size','uploaded_by'])]
class SupplierDocument extends Model
{
    use HasFactory;
    public function supplier(): BelongsTo { return $this->belongsTo(Supplier::class); }
    public function getFileUrlAttribute(): string { return url('/media/'.$this->file_path); }
}
