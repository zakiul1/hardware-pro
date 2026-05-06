<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['purchase_no','supplier_id','purchase_date','subtotal','discount','transport_cost','labour_cost','grand_total','paid_amount','due_amount','payment_method','payment_status','note','created_by'])]
class Purchase extends Model
{
    use HasFactory;
    protected function casts(): array { return ['purchase_date'=>'date','subtotal'=>'decimal:2','discount'=>'decimal:2','transport_cost'=>'decimal:2','labour_cost'=>'decimal:2','grand_total'=>'decimal:2','paid_amount'=>'decimal:2','due_amount'=>'decimal:2']; }
    public function supplier(): BelongsTo { return $this->belongsTo(Supplier::class); }
    public function items(): HasMany { return $this->hasMany(PurchaseItem::class); }
}
