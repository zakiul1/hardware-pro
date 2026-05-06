<?php

if (! function_exists('money')) {
    function money($amount, ?string $symbol = null): string
    {
        $symbol = $symbol ?: '৳';
        if (trim($symbol) === '') {
            $symbol = 'Tk';
        }
        return $symbol . number_format((float) $amount, 2);
    }
}
