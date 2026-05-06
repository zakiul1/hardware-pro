<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['supplier_id','purchase_id','supplier_payment_id','type','debit','credit','balance','note','created_by'])]
class SupplierLedger extends Model
{
    use HasFactory;
    protected function casts(): array { return ['debit'=>'decimal:2','credit'=>'decimal:2','balance'=>'decimal:2']; }
    public function supplier(): BelongsTo { return $this->belongsTo(Supplier::class); }
}
