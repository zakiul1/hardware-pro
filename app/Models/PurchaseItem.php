<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['purchase_id','product_id','product_name','sku','quantity','unit_cost','discount','line_total'])]
class PurchaseItem extends Model
{
    use HasFactory;
    protected function casts(): array { return ['quantity'=>'decimal:3','unit_cost'=>'decimal:2','discount'=>'decimal:2','line_total'=>'decimal:2']; }
    public function purchase(): BelongsTo { return $this->belongsTo(Purchase::class); }
    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
}
