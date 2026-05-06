<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SaleReturn extends Model
{
    use HasFactory;

    protected $fillable = ['return_no', 'sale_id', 'customer_id', 'return_date', 'subtotal', 'due_adjusted', 'cash_refunded', 'method', 'reason', 'created_by'];

    protected function casts(): array
    {
        return ['return_date' => 'date', 'subtotal' => 'decimal:2', 'due_adjusted' => 'decimal:2', 'cash_refunded' => 'decimal:2'];
    }

    public function sale(): BelongsTo { return $this->belongsTo(Sale::class); }
    public function customer(): BelongsTo { return $this->belongsTo(Customer::class); }
    public function items(): HasMany { return $this->hasMany(SaleReturnItem::class); }
}
