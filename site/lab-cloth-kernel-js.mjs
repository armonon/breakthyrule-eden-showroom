// Built from tools/lab/cloth-kernel/kernel.c by tools/lab/cloth-kernel/build.mjs. Do not edit.

function asmFunc(imports) {
 var buffer = new ArrayBuffer(131072);
 var HEAP8 = new Int8Array(buffer);
 var HEAP16 = new Int16Array(buffer);
 var HEAP32 = new Int32Array(buffer);
 var HEAPU8 = new Uint8Array(buffer);
 var HEAPU16 = new Uint16Array(buffer);
 var HEAPU32 = new Uint32Array(buffer);
 var HEAPF32 = new Float32Array(buffer);
 var HEAPF64 = new Float64Array(buffer);
 var Math_imul = Math.imul;
 var Math_fround = Math.fround;
 var Math_abs = Math.abs;
 var Math_clz32 = Math.clz32;
 var Math_min = Math.min;
 var Math_max = Math.max;
 var Math_floor = Math.floor;
 var Math_ceil = Math.ceil;
 var Math_trunc = Math.trunc;
 var Math_sqrt = Math.sqrt;
 var global$0 = 66816;
 var global$1 = 66816;
 function $0() {
  HEAP32[256] = 66816;
 }
 
 function $1($0_1) {
  $0_1 = $0_1 | 0;
  var $1_1 = 0, $2_1 = 0, $3_1 = 0, $4_1 = 0;
  $2_1 = HEAP32[256];
  $2_1 = ($2_1 ? $2_1 : 66816) + 15 & -16;
  $3_1 = $2_1 + $0_1 | 0;
  HEAP32[256] = $3_1;
  $4_1 = $3_1 + 65535 >>> 16 | 0;
  $3_1 = __wasm_memory_size();
  block : {
   if ($4_1 >>> 0 > $3_1 >>> 0) {
    if ((__wasm_memory_grow($4_1 - $3_1 | 0) | 0) == -1) {
     break block
    }
   }
   block1 : {
    if (($0_1 | 0) <= 0) {
     break block1
    }
    $4_1 = $0_1 & 7;
    if ($0_1 >>> 0 >= 8) {
     $3_1 = $0_1 & 2147483640;
     while (1) {
      $0_1 = $1_1 + $2_1 | 0;
      HEAP32[$0_1 >> 2] = 0;
      HEAP32[$0_1 + 4 >> 2] = 0;
      $1_1 = $1_1 + 8 | 0;
      if (($3_1 | 0) != ($1_1 | 0)) {
       continue
      }
      break;
     };
    }
    if (!$4_1) {
     break block1
    }
    $1_1 = $1_1 + $2_1 | 0;
    while (1) {
     HEAP8[$1_1 | 0] = 0;
     $1_1 = $1_1 + 1 | 0;
     $4_1 = $4_1 - 1 | 0;
     if ($4_1) {
      continue
     }
     break;
    };
   }
   $1_1 = $2_1;
  }
  return $1_1 | 0;
 }
 
 function $2() {
  return HEAP32[256];
 }
 
 function $3($0_1) {
  $0_1 = $0_1 | 0;
  HEAP32[256] = $0_1;
 }
 
 function $4($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1, $8_1, $9_1, $10_1, $11_1, $12_1, $13_1, $14_1, $15, $16, $17) {
  $0_1 = $0_1 | 0;
  $1_1 = $1_1 | 0;
  $2_1 = $2_1 | 0;
  $3_1 = $3_1 | 0;
  $4_1 = $4_1 | 0;
  $5_1 = $5_1 | 0;
  $6_1 = $6_1 | 0;
  $7_1 = $7_1 | 0;
  $8_1 = $8_1 | 0;
  $9_1 = $9_1 | 0;
  $10_1 = $10_1 | 0;
  $11_1 = $11_1 | 0;
  $12_1 = $12_1 | 0;
  $13_1 = $13_1 | 0;
  $14_1 = $14_1 | 0;
  $15 = $15 | 0;
  $16 = $16 | 0;
  $17 = $17 | 0;
  HEAP32[258] = $1_1;
  HEAP32[257] = $0_1;
  HEAP32[259] = $2_1;
  HEAP32[260] = $3_1;
  HEAP32[261] = $4_1;
  HEAP32[262] = $5_1;
  HEAP32[263] = $6_1;
  HEAP32[264] = $7_1;
  HEAP32[265] = $8_1;
  HEAP32[266] = $9_1;
  HEAP32[267] = $10_1;
  HEAP32[268] = $11_1;
  HEAP32[269] = $12_1;
  HEAP32[270] = $13_1;
  HEAP32[271] = $14_1;
  HEAP32[272] = $15;
  HEAP32[273] = $16;
  HEAP32[274] = $17;
 }
 
 function $5($0_1, $1_1, $2_1, $3_1, $4_1, $5_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = Math_fround($1_1);
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  HEAPF32[276] = $1_1;
  HEAPF32[275] = $0_1;
  HEAPF32[277] = $2_1;
  HEAPF32[278] = $3_1;
  HEAPF32[279] = $4_1;
  HEAPF32[280] = $5_1;
 }
 
 function $6($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1, $8_1, $9_1) {
  $0_1 = $0_1 | 0;
  $1_1 = $1_1 | 0;
  $2_1 = $2_1 | 0;
  $3_1 = $3_1 | 0;
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  $6_1 = Math_fround($6_1);
  $7_1 = Math_fround($7_1);
  $8_1 = Math_fround($8_1);
  $9_1 = Math_fround($9_1);
  HEAP32[282] = $1_1;
  HEAP32[281] = $0_1;
  HEAP32[283] = $2_1;
  HEAP32[284] = $3_1;
  HEAPF32[285] = $4_1;
  HEAPF32[286] = $5_1;
  HEAPF32[287] = $6_1;
  HEAPF32[288] = Math_fround(1.0) / $7_1;
  HEAPF32[289] = Math_fround(1.0) / $8_1;
  HEAPF32[290] = Math_fround(1.0) / $9_1;
 }
 
 function $7($0_1, $1_1, $2_1, $3_1, $4_1) {
  $0_1 = $0_1 | 0;
  $1_1 = $1_1 | 0;
  $2_1 = $2_1 | 0;
  $3_1 = $3_1 | 0;
  $4_1 = Math_fround($4_1);
  var $5_1 = Math_fround(0), $6_1 = 0, $7_1 = 0, $8_1 = 0, $9_1 = 0, $10_1 = 0;
  block : {
   if (($3_1 | 0) <= 0) {
    break block
   }
   $9_1 = $3_1 & 1;
   if (($3_1 | 0) != 1) {
    $10_1 = $3_1 & 2147483646;
    $3_1 = $0_1;
    $6_1 = $2_1;
    $7_1 = $1_1;
    while (1) {
     $5_1 = HEAPF32[$7_1 >> 2];
     HEAPF32[$3_1 >> 2] = $5_1 + Math_fround(Math_fround(HEAPF32[$6_1 >> 2] - $5_1) * $4_1);
     $5_1 = HEAPF32[$7_1 + 4 >> 2];
     HEAPF32[$3_1 + 4 >> 2] = $5_1 + Math_fround(Math_fround(HEAPF32[$6_1 + 4 >> 2] - $5_1) * $4_1);
     $3_1 = $3_1 + 8 | 0;
     $6_1 = $6_1 + 8 | 0;
     $7_1 = $7_1 + 8 | 0;
     $8_1 = $8_1 + 2 | 0;
     if (($10_1 | 0) != ($8_1 | 0)) {
      continue
     }
     break;
    };
   }
   if (!$9_1) {
    break block
   }
   $3_1 = $1_1;
   $1_1 = $8_1 << 2;
   $5_1 = HEAPF32[$3_1 + $1_1 >> 2];
   HEAPF32[$0_1 + $1_1 >> 2] = $5_1 + Math_fround(Math_fround(HEAPF32[$1_1 + $2_1 >> 2] - $5_1) * $4_1);
  }
 }
 
 function $8($0_1, $1_1, $2_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = Math_fround($1_1);
  $2_1 = Math_fround($2_1);
  var wasm2js_i32$0 = 0, wasm2js_f32$0 = Math_fround(0);
  (wasm2js_i32$0 = 1168, wasm2js_f32$0 = $9($0_1, $1_1, $2_1, 1172)), HEAPF32[wasm2js_i32$0 >> 2] = wasm2js_f32$0;
  return 1168;
 }
 
 function $9($0_1, $1_1, $2_1, $3_1) {
  var $4_1 = 0, $5_1 = Math_fround(0), $6_1 = Math_fround(0), $7_1 = Math_fround(0), $8_1 = 0, $9_1 = 0, $10_1 = 0, $11_1 = Math_fround(0), $12_1 = 0, $13_1 = 0, $14_1 = Math_fround(0), $15 = Math_fround(0), $16 = Math_fround(0), $17 = Math_fround(0), $18 = Math_fround(0), $19 = Math_fround(0), $20 = Math_fround(0), $21 = Math_fround(0);
  $5_1 = Math_fround(9.0);
  $17 = HEAPF32[288];
  $6_1 = Math_fround(Math_fround($0_1 - HEAPF32[285]) * $17);
  block : {
   if (!($6_1 >= Math_fround(0.0))) {
    break block
   }
   $18 = HEAPF32[289];
   $1_1 = Math_fround(Math_fround($1_1 - HEAPF32[286]) * $18);
   if (!($1_1 >= Math_fround(0.0))) {
    break block
   }
   $19 = HEAPF32[290];
   $7_1 = Math_fround(Math_fround($2_1 - HEAPF32[287]) * $19);
   if (!($7_1 >= Math_fround(0.0))) {
    break block
   }
   $10_1 = HEAP32[282];
   if (!($6_1 < Math_fround($10_1 - 1 | 0))) {
    break block
   }
   $12_1 = HEAP32[283];
   if (!($1_1 < Math_fround($12_1 - 1 | 0))) {
    break block
   }
   if (!($7_1 < Math_fround(HEAP32[284] - 1 | 0))) {
    break block
   }
   $8_1 = HEAP32[281];
   if (Math_fround(Math_abs($6_1)) < Math_fround(2147483648.0)) {
    $9_1 = ~~$6_1
   } else {
    $9_1 = -2147483648
   }
   $4_1 = $8_1 + ($9_1 << 2) | 0;
   if (Math_fround(Math_abs($1_1)) < Math_fround(2147483648.0)) {
    $8_1 = ~~$1_1
   } else {
    $8_1 = -2147483648
   }
   if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
    $13_1 = ~~$7_1
   } else {
    $13_1 = -2147483648
   }
   $4_1 = $4_1 + (Math_imul($8_1 + Math_imul($13_1, $12_1) | 0, $10_1) << 2) | 0;
   $0_1 = HEAPF32[$4_1 >> 2];
   $5_1 = Math_fround($6_1 - Math_fround($9_1 | 0));
   $14_1 = Math_fround(HEAPF32[$4_1 + 4 >> 2] - $0_1);
   $2_1 = Math_fround($0_1 + Math_fround($5_1 * $14_1));
   $11_1 = Math_fround($1_1 - Math_fround($8_1 | 0));
   $8_1 = $10_1 << 2;
   $0_1 = HEAPF32[$8_1 + $4_1 >> 2];
   $9_1 = $8_1 + 4 | 0;
   $1_1 = Math_fround(HEAPF32[$9_1 + $4_1 >> 2] - $0_1);
   $15 = Math_fround(Math_fround($0_1 + Math_fround($5_1 * $1_1)) - $2_1);
   $16 = Math_fround($2_1 + Math_fround($11_1 * $15));
   $4_1 = $4_1 + (Math_imul($10_1, $12_1) << 2) | 0;
   $2_1 = HEAPF32[$4_1 >> 2];
   $0_1 = HEAPF32[$4_1 + $8_1 >> 2];
   $20 = Math_fround(HEAPF32[$4_1 + $9_1 >> 2] - $0_1);
   $21 = Math_fround($0_1 + Math_fround($5_1 * $20));
   $6_1 = Math_fround(HEAPF32[$4_1 + 4 >> 2] - $2_1);
   $0_1 = Math_fround($2_1 + Math_fround($5_1 * $6_1));
   $5_1 = Math_fround($21 - $0_1);
   $0_1 = Math_fround($0_1 + Math_fround($11_1 * $5_1));
   $7_1 = Math_fround($7_1 - Math_fround($13_1 | 0));
   block4 : {
    if (!$3_1) {
     $2_1 = Math_fround($0_1 - $16);
     break block4;
    }
    $2_1 = Math_fround($0_1 - $16);
    HEAPF32[$3_1 + 8 >> 2] = $19 * $2_1;
    HEAPF32[$3_1 + 4 >> 2] = $18 * Math_fround($15 + Math_fround($7_1 * Math_fround($5_1 - $15)));
    $0_1 = Math_fround($14_1 + Math_fround($11_1 * Math_fround($1_1 - $14_1)));
    HEAPF32[$3_1 >> 2] = $17 * Math_fround($0_1 + Math_fround($7_1 * Math_fround(Math_fround($6_1 + Math_fround($11_1 * Math_fround($20 - $6_1))) - $0_1)));
   }
   $5_1 = Math_fround($16 + Math_fround($7_1 * $2_1));
  }
  return $5_1;
 }
 
 function $10($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1, $8_1, $9_1, $10_1, $11_1, $12_1, $13_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = $1_1 | 0;
  $2_1 = $2_1 | 0;
  $3_1 = $3_1 | 0;
  $4_1 = $4_1 | 0;
  $5_1 = $5_1 | 0;
  $6_1 = $6_1 | 0;
  $7_1 = $7_1 | 0;
  $8_1 = $8_1 | 0;
  $9_1 = $9_1 | 0;
  $10_1 = $10_1 | 0;
  $11_1 = $11_1 | 0;
  $12_1 = $12_1 | 0;
  $13_1 = $13_1 | 0;
  HEAP32[297] = $1_1;
  HEAPF32[296] = $0_1;
  HEAP32[298] = $2_1;
  HEAP32[299] = $3_1;
  HEAP32[300] = $4_1;
  HEAP32[301] = $5_1;
  HEAP32[302] = $6_1;
  HEAP32[303] = $7_1;
  HEAP32[304] = $8_1;
  HEAP32[305] = $9_1;
  HEAP32[306] = $10_1;
  HEAP32[307] = $11_1;
  HEAP32[308] = $12_1;
  HEAP32[309] = $13_1;
  HEAP32[310] = 0;
 }
 
 function $11($0_1) {
  $0_1 = $0_1 | 0;
  HEAP32[311] = $0_1;
 }
 
 function $12($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1, $8_1, $9_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = $1_1 | 0;
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  $6_1 = Math_fround($6_1);
  $7_1 = Math_fround($7_1);
  $8_1 = Math_fround($8_1);
  $9_1 = $9_1 | 0;
  var $10_1 = 0, $11_1 = 0, $12_1 = Math_fround(0), $13_1 = 0, $14_1 = Math_fround(0), $15 = 0, $16 = 0, $17 = 0, $18 = 0, $19 = 0, $20 = 0, $21 = 0, $22 = Math_fround(0), $23 = Math_fround(0), $24 = Math_fround(0), $25 = 0, $26 = Math_fround(0), $27 = 0, $28 = 0, $29 = Math_fround(0), $30 = Math_fround(0), $31 = Math_fround(0), $32 = Math_fround(0), $33 = 0, $34 = 0, $35 = 0, $36 = Math_fround(0), $37 = 0, $38 = Math_fround(0), $39 = 0, $40 = Math_fround(0), $41 = Math_fround(0), $42 = 0, $43 = 0, $44 = Math_fround(0), $45 = 0, $46 = 0, $47 = 0, $48 = 0, $49 = 0, $50 = 0, $51 = Math_fround(0), $52 = 0, $53 = Math_fround(0), $54 = 0, $55 = 0, $56 = Math_fround(0), $57 = 0, $58 = Math_fround(0), $59 = 0, $60 = 0, $61 = Math_fround(0), $62 = 0, $63 = 0, $64 = 0, $65 = 0, $66 = 0, $67 = 0, $68 = Math_fround(0), $69 = Math_fround(0), $70 = Math_fround(0), $71 = Math_fround(0), $72 = Math_fround(0), $73 = 0, $74 = 0, $75 = 0, $76 = Math_fround(0), $77 = Math_fround(0);
  $59 = global$0 - 16 | 0;
  global$0 = $59;
  $41 = Math_fround($1_1 | 0);
  $27 = HEAP32[257];
  block : {
   if (($27 | 0) <= 0) {
    break block
   }
   $16 = $27 & 7;
   $11_1 = HEAP32[311];
   if ($27 >>> 0 >= 8) {
    $13_1 = $27 & 2147483640;
    $10_1 = $11_1;
    while (1) {
     HEAP32[$10_1 >> 2] = 0;
     HEAP32[$10_1 + 4 >> 2] = 0;
     $18 = $10_1 + 24 | 0;
     HEAP32[$18 >> 2] = 0;
     HEAP32[$18 + 4 >> 2] = 0;
     $18 = $10_1 + 16 | 0;
     HEAP32[$18 >> 2] = 0;
     HEAP32[$18 + 4 >> 2] = 0;
     $18 = $10_1 + 8 | 0;
     HEAP32[$18 >> 2] = 0;
     HEAP32[$18 + 4 >> 2] = 0;
     $10_1 = $10_1 + 32 | 0;
     $15 = $15 + 8 | 0;
     if (($13_1 | 0) != ($15 | 0)) {
      continue
     }
     break;
    };
   }
   if (!$16) {
    break block
   }
   $10_1 = $11_1 + ($15 << 2) | 0;
   while (1) {
    HEAP32[$10_1 >> 2] = 0;
    $10_1 = $10_1 + 4 | 0;
    $16 = $16 - 1 | 0;
    if ($16) {
     continue
    }
    break;
   };
  }
  $51 = Math_fround($0_1 / $41);
  HEAP32[310] = 0;
  $36 = HEAPF32[296];
  block1 : {
   if ($36 <= Math_fround(0.0)) {
    break block1
   }
   $0_1 = Math_fround(Math_fround(Math_fround($0_1 * $7_1) * Math_fround(.25)) + $36);
   $41 = Math_fround($36 * Math_fround(2.200000047683716));
   $13_1 = $0_1 < $41;
   $11_1 = 0;
   $18 = HEAP32[301];
   $33 = HEAP32[300];
   block2 : {
    if (($33 | 0) < 0) {
     break block2
    }
    $10_1 = $33 + 1 | 0;
    $16 = $10_1 & 7;
    if ($33 >>> 0 >= 7) {
     $15 = $10_1 & -8;
     $10_1 = $18;
     while (1) {
      HEAP32[$10_1 >> 2] = 0;
      HEAP32[$10_1 + 4 >> 2] = 0;
      $17 = $10_1 + 24 | 0;
      HEAP32[$17 >> 2] = 0;
      HEAP32[$17 + 4 >> 2] = 0;
      $17 = $10_1 + 16 | 0;
      HEAP32[$17 >> 2] = 0;
      HEAP32[$17 + 4 >> 2] = 0;
      $17 = $10_1 + 8 | 0;
      HEAP32[$17 >> 2] = 0;
      HEAP32[$17 + 4 >> 2] = 0;
      $10_1 = $10_1 + 32 | 0;
      $11_1 = $11_1 + 8 | 0;
      if (($15 | 0) != ($11_1 | 0)) {
       continue
      }
      break;
     };
    }
    if (!$16) {
     break block2
    }
    $10_1 = $18 + ($11_1 << 2) | 0;
    while (1) {
     HEAP32[$10_1 >> 2] = 0;
     $10_1 = $10_1 + 4 | 0;
     $16 = $16 - 1 | 0;
     if ($16) {
      continue
     }
     break;
    };
   }
   $41 = $13_1 ? $0_1 : $41;
   $0_1 = Math_fround(Math_fround(1.0) / $8_1);
   $43 = $18 + ($33 << 2) | 0;
   $45 = HEAP32[302];
   $34 = HEAP32[303];
   $54 = HEAP32[265];
   $35 = HEAP32[261];
   $48 = HEAP32[258];
   block11 : {
    if (($48 | 0) > 0) {
     $25 = $18 + 16 | 0;
     $49 = $33 & 2147483644;
     $19 = $33 & 3;
     $20 = 1;
     while (1) {
      $37 = 0;
      while (1) {
       $10_1 = $54 + Math_imul($37, 12) | 0;
       $11_1 = $35 + Math_imul(HEAP32[$10_1 >> 2], 12) | 0;
       $8_1 = HEAPF32[$11_1 + 8 >> 2];
       $17 = $35 + Math_imul(HEAP32[$10_1 + 4 >> 2], 12) | 0;
       $22 = HEAPF32[$17 + 8 >> 2];
       $21 = $35 + Math_imul(HEAP32[$10_1 + 8 >> 2], 12) | 0;
       $12_1 = HEAPF32[$21 + 8 >> 2];
       $14_1 = $12_1 > $22 ? $22 : $12_1;
       $14_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($8_1 < $14_1 ? $8_1 : $14_1) - $41))));
       block3 : {
        if (Math_fround(Math_abs($14_1)) < Math_fround(2147483648.0)) {
         $15 = ~~$14_1;
         break block3;
        }
        $15 = -2147483648;
       }
       $22 = $12_1 < $22 ? $22 : $12_1;
       $8_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($41 + ($8_1 > $22 ? $8_1 : $22)))));
       block4 : {
        if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
         $16 = ~~$8_1;
         break block4;
        }
        $16 = -2147483648;
       }
       $8_1 = HEAPF32[$11_1 + 4 >> 2];
       $22 = HEAPF32[$17 + 4 >> 2];
       $12_1 = HEAPF32[$21 + 4 >> 2];
       $14_1 = $12_1 > $22 ? $22 : $12_1;
       $14_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($8_1 < $14_1 ? $8_1 : $14_1) - $41))));
       block5 : {
        if (Math_fround(Math_abs($14_1)) < Math_fround(2147483648.0)) {
         $13_1 = ~~$14_1;
         break block5;
        }
        $13_1 = -2147483648;
       }
       $22 = $12_1 < $22 ? $22 : $12_1;
       $8_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($41 + ($8_1 > $22 ? $8_1 : $22)))));
       block6 : {
        if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
         $10_1 = ~~$8_1;
         break block6;
        }
        $10_1 = -2147483648;
       }
       $8_1 = HEAPF32[$11_1 >> 2];
       $22 = HEAPF32[$17 >> 2];
       $12_1 = HEAPF32[$21 >> 2];
       $14_1 = $12_1 > $22 ? $22 : $12_1;
       $14_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($8_1 < $14_1 ? $8_1 : $14_1) - $41))));
       block7 : {
        if (Math_fround(Math_abs($14_1)) < Math_fround(2147483648.0)) {
         $17 = ~~$14_1;
         break block7;
        }
        $17 = -2147483648;
       }
       $21 = $17 + 6 | 0;
       $22 = $12_1 < $22 ? $22 : $12_1;
       $8_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($41 + ($8_1 > $22 ? $8_1 : $22)))));
       block8 : {
        if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
         $11_1 = ~~$8_1;
         break block8;
        }
        $11_1 = -2147483648;
       }
       $55 = ($11_1 - $17 | 0) > 6 ? $21 : $11_1;
       block9 : {
        if (($55 | 0) < ($17 | 0)) {
         break block9
        }
        $42 = ($10_1 - $13_1 | 0) > 6 ? $13_1 + 6 | 0 : $10_1;
        if (($42 | 0) < ($13_1 | 0)) {
         break block9
        }
        $10_1 = $16 - $15 | 0;
        if (($15 | 0) > ((($10_1 | 0) > 6 ? $15 + 6 | 0 : $16) | 0)) {
         break block9
        }
        block10 : {
         if (!($20 & 1)) {
          $11_1 = Math_imul($15, 83492791);
          $21 = (($10_1 | 0) >= 6 ? 6 : $10_1) + 1 | 0;
          break block10;
         }
         $28 = $15 + 1 | 0;
         $10_1 = ($10_1 | 0) >= 6 ? 6 : $10_1;
         $52 = $28 + $10_1 | 0;
         $46 = Math_imul($15, 83492791);
         $47 = $10_1 & 1;
         while (1) {
          $60 = Math_imul($17, 73856093);
          $21 = $13_1;
          while (1) {
           $39 = $60 ^ Math_imul($21, 19349663);
           $11_1 = $15;
           if (!$47) {
            $10_1 = $18 + ((($39 ^ $46) >>> 0) % ($33 >>> 0) << 2) | 0;
            HEAP32[$10_1 >> 2] = HEAP32[$10_1 >> 2] + 1;
            $11_1 = $28;
           }
           if (($15 | 0) != ($16 | 0)) {
            $10_1 = Math_imul($11_1, 83492791);
            $11_1 = $52 - $11_1 | 0;
            while (1) {
             $50 = $18 + ((($10_1 ^ $39) >>> 0) % ($33 >>> 0) << 2) | 0;
             HEAP32[$50 >> 2] = HEAP32[$50 >> 2] + 1;
             $50 = $18 + ((($39 ^ $10_1 + 83492791) >>> 0) % ($33 >>> 0) << 2) | 0;
             HEAP32[$50 >> 2] = HEAP32[$50 >> 2] + 1;
             $10_1 = $10_1 + 166985582 | 0;
             $11_1 = $11_1 - 2 | 0;
             if ($11_1) {
              continue
             }
             break;
            };
           }
           $10_1 = ($21 | 0) != ($42 | 0);
           $21 = $21 + 1 | 0;
           if ($10_1) {
            continue
           }
           break;
          };
          $10_1 = ($17 | 0) == ($55 | 0);
          $17 = $17 + 1 | 0;
          if (!$10_1) {
           continue
          }
          break;
         };
         break block9;
        }
        while (1) {
         $39 = Math_imul($17, 73856093);
         $15 = $13_1;
         while (1) {
          $52 = $39 ^ Math_imul($15, 19349663);
          $10_1 = $11_1;
          $16 = $21;
          while (1) {
           $46 = $18 + ((($10_1 ^ $52) >>> 0) % ($33 >>> 0) << 2) | 0;
           $47 = HEAP32[$46 >> 2];
           $28 = $47 - 1 | 0;
           HEAP32[$46 >> 2] = $28;
           if (($34 | 0) >= ($47 | 0)) {
            HEAP32[$45 + ($28 << 2) >> 2] = $37
           }
           $10_1 = $10_1 + 83492791 | 0;
           $16 = $16 - 1 | 0;
           if ($16) {
            continue
           }
           break;
          };
          $10_1 = ($15 | 0) != ($42 | 0);
          $15 = $15 + 1 | 0;
          if ($10_1) {
           continue
          }
          break;
         };
         $10_1 = ($17 | 0) == ($55 | 0);
         $17 = $17 + 1 | 0;
         if (!$10_1) {
          continue
         }
         break;
        };
       }
       $37 = $37 + 1 | 0;
       if (($48 | 0) != ($37 | 0)) {
        continue
       }
       break;
      };
      if (!($20 & 1)) {
       break block11
      }
      block12 : {
       if (($33 | 0) <= 0) {
        break block12
       }
       $16 = HEAP32[$18 >> 2];
       $10_1 = 1;
       if ($33 >>> 0 >= 4) {
        $11_1 = 0;
        $10_1 = $25;
        while (1) {
         $15 = $10_1 - 12 | 0;
         $13_1 = HEAP32[$15 >> 2] + $16 | 0;
         HEAP32[$15 >> 2] = $13_1;
         $15 = $10_1 - 8 | 0;
         $13_1 = $13_1 + HEAP32[$15 >> 2] | 0;
         HEAP32[$15 >> 2] = $13_1;
         $15 = $10_1 - 4 | 0;
         $13_1 = $13_1 + HEAP32[$15 >> 2] | 0;
         HEAP32[$15 >> 2] = $13_1;
         $16 = $13_1 + HEAP32[$10_1 >> 2] | 0;
         HEAP32[$10_1 >> 2] = $16;
         $10_1 = $10_1 + 16 | 0;
         $11_1 = $11_1 + 4 | 0;
         if (($49 | 0) != ($11_1 | 0)) {
          continue
         }
         break;
        };
        $10_1 = $11_1 + 1 | 0;
       }
       if (!$19) {
        break block12
       }
       $10_1 = $18 + ($10_1 << 2) | 0;
       $11_1 = $19;
       while (1) {
        $16 = HEAP32[$10_1 >> 2] + $16 | 0;
        HEAP32[$10_1 >> 2] = $16;
        $10_1 = $10_1 + 4 | 0;
        $11_1 = $11_1 - 1 | 0;
        if ($11_1) {
         continue
        }
        break;
       };
      }
      $20 = 0;
      if (($34 | 0) >= HEAP32[$43 >> 2]) {
       continue
      }
      break;
     };
     break block1;
    }
    if (($33 | 0) > 0) {
     $11_1 = $33 & 3;
     $16 = HEAP32[$18 >> 2];
     $10_1 = 1;
     if ($33 >>> 0 >= 4) {
      $10_1 = $18 + 16 | 0;
      $15 = $33 & 2147483644;
      while (1) {
       $20 = $10_1 - 12 | 0;
       $13_1 = HEAP32[$20 >> 2] + $16 | 0;
       HEAP32[$20 >> 2] = $13_1;
       $20 = $10_1 - 8 | 0;
       $13_1 = $13_1 + HEAP32[$20 >> 2] | 0;
       HEAP32[$20 >> 2] = $13_1;
       $20 = $10_1 - 4 | 0;
       $13_1 = $13_1 + HEAP32[$20 >> 2] | 0;
       HEAP32[$20 >> 2] = $13_1;
       $16 = $13_1 + HEAP32[$10_1 >> 2] | 0;
       HEAP32[$10_1 >> 2] = $16;
       $10_1 = $10_1 + 16 | 0;
       $19 = $19 + 4 | 0;
       if (($15 | 0) != ($19 | 0)) {
        continue
       }
       break;
      };
      $10_1 = $19 + 1 | 0;
     }
     if ($11_1) {
      $10_1 = $18 + ($10_1 << 2) | 0;
      while (1) {
       $16 = HEAP32[$10_1 >> 2] + $16 | 0;
       HEAP32[$10_1 >> 2] = $16;
       $10_1 = $10_1 + 4 | 0;
       $11_1 = $11_1 - 1 | 0;
       if ($11_1) {
        continue
       }
       break;
      };
     }
     $20 = 0;
     if (($34 | 0) >= HEAP32[$43 >> 2]) {
      break block11
     }
     break block1;
    }
    if (($34 | 0) < HEAP32[$43 >> 2]) {
     break block1
    }
   }
   $20 = 0;
   if (($27 | 0) <= 0) {
    break block1
   }
   $16 = HEAP32[297];
   if (($16 | 0) <= 0) {
    break block1
   }
   $68 = Math_fround(Math_fround($36 * Math_fround($36 * Math_fround(9.0))) * Math_fround(1.0e6));
   $49 = HEAP32[299];
   $52 = HEAP32[298];
   $46 = HEAP32[281];
   $34 = HEAP32[307];
   $37 = HEAP32[308];
   $43 = HEAP32[309];
   $47 = HEAP32[305];
   $60 = HEAP32[304];
   $15 = HEAP32[306];
   $17 = 0;
   while (1) {
    $10_1 = $17 << 2;
    block13 : {
     if (HEAP32[$10_1 + $15 >> 2] != ($17 | 0)) {
      break block13
     }
     $11_1 = $35 + Math_imul($17, 12) | 0;
     $58 = HEAPF32[$11_1 + 8 >> 2];
     $29 = HEAPF32[$11_1 + 4 >> 2];
     $56 = HEAPF32[$11_1 >> 2];
     $8_1 = Math_fround(Math_floor(Math_fround($0_1 * $56)));
     block14 : {
      if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
       $11_1 = ~~$8_1;
       break block14;
      }
      $11_1 = -2147483648;
     }
     $13_1 = Math_imul($11_1, 73856093);
     $8_1 = Math_fround(Math_floor(Math_fround($0_1 * $29)));
     block15 : {
      if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
       $11_1 = ~~$8_1;
       break block15;
      }
      $11_1 = -2147483648;
     }
     $13_1 = $13_1 ^ Math_imul($11_1, 19349663);
     $8_1 = Math_fround(Math_floor(Math_fround($0_1 * $58)));
     block16 : {
      if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
       $11_1 = ~~$8_1;
       break block16;
      }
      $11_1 = -2147483648;
     }
     $11_1 = ((($13_1 ^ Math_imul($11_1, 83492791)) >>> 0) % ($33 >>> 0) << 2) + $18 | 0;
     $21 = HEAP32[$11_1 >> 2];
     $50 = $11_1 + 4 | 0;
     $39 = HEAP32[$50 >> 2];
     if (($21 | 0) >= ($39 | 0)) {
      break block13
     }
     if (($16 | 0) <= ($20 | 0)) {
      break block13
     }
     $63 = $10_1 + $34 | 0;
     $64 = $10_1 + $43 | 0;
     $55 = $10_1 + $60 | 0;
     $57 = $37 + ($17 << 3) | 0;
     $65 = $57 + 4 | 0;
     $13_1 = $20;
     while (1) {
      $10_1 = $54 + Math_imul(HEAP32[$45 + ($21 << 2) >> 2], 12) | 0;
      $42 = HEAP32[$10_1 + 4 >> 2];
      $11_1 = $35 + Math_imul($42, 12) | 0;
      $25 = HEAP32[$10_1 >> 2];
      $19 = $35 + Math_imul($25, 12) | 0;
      $22 = HEAPF32[$19 >> 2];
      $31 = Math_fround(HEAPF32[$11_1 >> 2] - $22);
      $48 = HEAP32[$10_1 + 8 >> 2];
      $10_1 = $35 + Math_imul($48, 12) | 0;
      $40 = HEAPF32[$19 + 4 >> 2];
      $23 = Math_fround(HEAPF32[$10_1 + 4 >> 2] - $40);
      $32 = Math_fround(HEAPF32[$11_1 + 4 >> 2] - $40);
      $30 = Math_fround(HEAPF32[$10_1 >> 2] - $22);
      $8_1 = Math_fround(Math_fround($31 * $23) - Math_fround($32 * $30));
      $24 = HEAPF32[$19 + 8 >> 2];
      $26 = Math_fround(HEAPF32[$10_1 + 8 >> 2] - $24);
      $38 = Math_fround(HEAPF32[$11_1 + 8 >> 2] - $24);
      $12_1 = Math_fround(Math_fround($32 * $26) - Math_fround($38 * $23));
      $14_1 = Math_fround(Math_fround($38 * $30) - Math_fround($31 * $26));
      $61 = Math_fround(Math_fround($8_1 * $8_1) + Math_fround(Math_fround($12_1 * $12_1) + Math_fround($14_1 * $14_1)));
      block17 : {
       if ($61 < Math_fround(1.0000000168623835e-16)) {
        break block17
       }
       $24 = Math_fround($58 - $24);
       $44 = Math_fround($56 - $22);
       $40 = Math_fround($29 - $40);
       $53 = Math_fround(Math_fround(Math_fround($24 * $8_1) + Math_fround(Math_fround($44 * $12_1) + Math_fround($40 * $14_1))) / Math_fround(Math_sqrt($61)));
       $22 = Math_fround(Math_abs($53));
       if ($41 < $22) {
        break block17
       }
       $31 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($40 * $31) - Math_fround($44 * $32)) * $8_1) + Math_fround(Math_fround(Math_fround(Math_fround($24 * $32) - Math_fround($40 * $38)) * $12_1) + Math_fround(Math_fround(Math_fround($44 * $38) - Math_fround($24 * $31)) * $14_1))) / $61);
       if ($31 < Math_fround(-.05000000074505806)) {
        break block17
       }
       $44 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($44 * $23) - Math_fround($40 * $30)) * $8_1) + Math_fround(Math_fround(Math_fround(Math_fround($40 * $26) - Math_fround($24 * $23)) * $12_1) + Math_fround(Math_fround(Math_fround($24 * $30) - Math_fround($44 * $26)) * $14_1))) / $61);
       if ($44 < Math_fround(-.05000000074505806)) {
        break block17
       }
       $40 = Math_fround(Math_fround(Math_fround(1.0) - $44) - $31);
       if ($40 < Math_fround(-.05000000074505806)) {
        break block17
       }
       $28 = $25 << 2;
       $10_1 = HEAP32[$55 >> 2];
       $62 = HEAP32[$55 + 4 >> 2];
       if (($10_1 | 0) < ($62 | 0)) {
        $66 = HEAP32[$15 + ($48 << 2) >> 2];
        $73 = HEAP32[$15 + ($42 << 2) >> 2];
        $74 = HEAP32[$15 + $28 >> 2];
        $11_1 = $10_1 + 1 | 0;
        $10_1 = $47 + ($10_1 << 2) | 0;
        $19 = 0;
        while (1) {
         block18 : {
          $75 = $19;
          $19 = HEAP32[$10_1 >> 2];
          $67 = ($19 | 0) == ($74 | 0) | ($19 | 0) == ($73 | 0) | ($19 | 0) == ($66 | 0);
          $19 = $67 ? 1 : $75;
          if ($67) {
           break block18
          }
          $10_1 = $10_1 + 4 | 0;
          $67 = ($11_1 | 0) < ($62 | 0);
          $11_1 = $11_1 + 1 | 0;
          if ($67) {
           continue
          }
         }
         break;
        };
        if ($19) {
         break block17
        }
       }
       if (HEAP32[$64 >> 2] == HEAP32[$28 + $43 >> 2]) {
        $10_1 = $37 + ($25 << 3) | 0;
        $24 = Math_fround(HEAPF32[$57 >> 2] - HEAPF32[$10_1 >> 2]);
        $26 = Math_fround($24 * $24);
        $24 = Math_fround(HEAPF32[$65 >> 2] - HEAPF32[$10_1 + 4 >> 2]);
        if ($68 > Math_fround($26 + Math_fround($24 * $24))) {
         break block17
        }
       }
       $24 = $53 >= Math_fround(0.0) ? Math_fround(1.0) : Math_fround(-1.0);
       $10_1 = HEAP32[$63 >> 2];
       $11_1 = HEAP32[$28 + $34 >> 2];
       block19 : {
        if (($10_1 | 0) == ($11_1 | 0)) {
         break block19
        }
        if (!$46) {
         break block19
        }
        if (!($9($56, $29, $58, $59 + 4 | 0) < Math_fround(1.0))) {
         break block19
        }
        $8_1 = ($10_1 | 0) > ($11_1 | 0) ^ Math_fround(Math_fround(Math_fround($12_1 * HEAPF32[$59 + 4 >> 2]) + Math_fround($14_1 * HEAPF32[$59 + 8 >> 2])) + Math_fround($8_1 * HEAPF32[$59 + 12 >> 2])) > Math_fround(0.0) ? Math_fround(-1.0) : Math_fround(1.0);
        $10_1 = $8_1 != $24;
        $24 = $10_1 ? $8_1 : $24;
        $22 = $10_1 ? Math_fround(-$22) : $22;
       }
       $10_1 = $52 + ($13_1 << 4) | 0;
       HEAP32[$10_1 >> 2] = $17;
       HEAP32[$10_1 + 4 >> 2] = $25;
       HEAP32[$10_1 + 8 >> 2] = $42;
       HEAP32[$10_1 + 12 >> 2] = $48;
       $20 = $13_1 + 1 | 0;
       HEAP32[310] = $20;
       $10_1 = $49 + Math_imul($13_1, 20) | 0;
       HEAPF32[$10_1 >> 2] = $40;
       $8_1 = Math_fround($22 + Math_fround(7.999999797903001e-04));
       HEAPF32[$10_1 + 16 >> 2] = $8_1 < $36 ? $8_1 : $36;
       HEAPF32[$10_1 + 12 >> 2] = $24;
       HEAPF32[$10_1 + 8 >> 2] = $31;
       HEAPF32[$10_1 + 4 >> 2] = $44;
       $39 = HEAP32[$50 >> 2];
       $13_1 = $20;
      }
      $21 = $21 + 1 | 0;
      if (($39 | 0) <= ($21 | 0)) {
       break block13
      }
      if (($13_1 | 0) < ($16 | 0)) {
       continue
      }
      break;
     };
    }
    $17 = $17 + 1 | 0;
    if (($17 | 0) >= ($27 | 0)) {
     break block1
    }
    if (($16 | 0) > ($20 | 0)) {
     continue
    }
    break;
   };
  }
  $44 = Math_fround(Math_fround(1.0) / $51);
  block20 : {
   if (($1_1 | 0) <= 0) {
    $28 = HEAP32[318];
    $22 = Math_fround(0.0);
    break block20;
   }
   $41 = Math_fround($51 * $7_1);
   $40 = Math_fround(Math_fround(1.0) / Math_fround($51 * $51));
   $55 = $1_1 - 1 | 0;
   $58 = Math_fround($44 * Math_fround(Math_fround(1.0) / Math_fround(Math_fround($51 * $4_1) + Math_fround(1.0))));
   $61 = Math_fround($51 * $3_1);
   $22 = Math_fround(0.0);
   $33 = 0;
   while (1) {
    if (($27 | 0) > 0) {
     $10_1 = 0;
     $28 = HEAP32[271];
     $19 = HEAP32[272];
     $11_1 = HEAP32[264];
     $35 = HEAP32[263];
     $34 = HEAP32[262];
     $37 = HEAP32[261];
     while (1) {
      $18 = $10_1 + $34 | 0;
      $15 = $10_1 + $37 | 0;
      HEAPF32[$18 >> 2] = HEAPF32[$15 >> 2];
      $17 = $18 + 4 | 0;
      $20 = $15 + 4 | 0;
      HEAPF32[$17 >> 2] = HEAPF32[$20 >> 2];
      $21 = $18 + 8 | 0;
      $16 = $15 + 8 | 0;
      HEAPF32[$21 >> 2] = HEAPF32[$16 >> 2];
      $13_1 = $10_1 + $35 | 0;
      block21 : {
       if (HEAPF32[$11_1 >> 2] <= Math_fround(0.0)) {
        HEAP32[$13_1 >> 2] = 0;
        HEAP32[$13_1 + 8 >> 2] = 0;
        HEAP32[$13_1 + 4 >> 2] = 0;
        break block21;
       }
       $25 = $13_1 + 8 | 0;
       HEAPF32[$25 >> 2] = HEAPF32[$25 >> 2] - $61;
       $0_1 = Math_fround(HEAPF32[$15 >> 2] + Math_fround($51 * HEAPF32[$13_1 >> 2]));
       HEAPF32[$15 >> 2] = $0_1;
       HEAPF32[$20 >> 2] = HEAPF32[$20 >> 2] + Math_fround($51 * HEAPF32[$13_1 + 4 >> 2]);
       HEAPF32[$16 >> 2] = HEAPF32[$16 >> 2] + Math_fround($51 * HEAPF32[$25 >> 2]);
       $3_1 = Math_fround($51 * HEAPF32[$19 >> 2]);
       if (!($3_1 > Math_fround(0.0))) {
        break block21
       }
       $8_1 = $0_1;
       $3_1 = $3_1 > Math_fround(.8999999761581421) ? Math_fround(.8999999761581421) : $3_1;
       $13_1 = $10_1 + $28 | 0;
       $0_1 = Math_fround($3_1 * Math_fround(HEAPF32[$13_1 >> 2] - $0_1));
       HEAPF32[$15 >> 2] = $8_1 + $0_1;
       HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + $0_1;
       $8_1 = HEAPF32[$20 >> 2];
       $0_1 = Math_fround($3_1 * Math_fround(HEAPF32[$13_1 + 4 >> 2] - $8_1));
       HEAPF32[$20 >> 2] = $8_1 + $0_1;
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] + $0_1;
       $0_1 = $3_1;
       $3_1 = HEAPF32[$16 >> 2];
       $0_1 = Math_fround($0_1 * Math_fround(HEAPF32[$13_1 + 8 >> 2] - $3_1));
       HEAPF32[$16 >> 2] = $3_1 + $0_1;
       HEAPF32[$21 >> 2] = HEAPF32[$21 >> 2] + $0_1;
      }
      $10_1 = $10_1 + 12 | 0;
      $11_1 = $11_1 + 4 | 0;
      $19 = $19 + 4 | 0;
      $27 = $27 - 1 | 0;
      if ($27) {
       continue
      }
      break;
     };
    }
    $10_1 = HEAP32[258];
    block22 : {
     if (!($9_1 + $33 & 1)) {
      if (($10_1 | 0) > 0) {
       $10_1 = 0;
       while (1) {
        $13($10_1, $40);
        $10_1 = $10_1 + 1 | 0;
        if (($10_1 | 0) < HEAP32[258]) {
         continue
        }
        break;
       };
      }
      if (HEAP32[259] <= 0) {
       break block22
      }
      $10_1 = 0;
      while (1) {
       $14($10_1, $40);
       $10_1 = $10_1 + 1 | 0;
       if (($10_1 | 0) < HEAP32[259]) {
        continue
       }
       break;
      };
      break block22;
     }
     if (($10_1 | 0) > 0) {
      $10_1 = $10_1 + 1 | 0;
      while (1) {
       $13($10_1 - 2 | 0, $40);
       $10_1 = $10_1 - 1 | 0;
       if ($10_1 >>> 0 > 1) {
        continue
       }
       break;
      };
     }
     $10_1 = HEAP32[259];
     if (($10_1 | 0) <= 0) {
      break block22
     }
     $10_1 = $10_1 + 1 | 0;
     while (1) {
      $14($10_1 - 2 | 0, $40);
      $10_1 = $10_1 - 1 | 0;
      if ($10_1 >>> 0 > 1) {
       continue
      }
      break;
     };
    }
    $21 = HEAP32[310];
    if (($21 | 0) > 0) {
     $10_1 = HEAP32[262];
     $13_1 = HEAP32[264];
     $11_1 = HEAP32[261];
     $15 = HEAP32[299];
     $16 = HEAP32[298];
     while (1) {
      $45 = HEAP32[$16 + 8 >> 2];
      $25 = Math_imul($45, 3);
      $54 = $25 << 2;
      $27 = $54 + $11_1 | 0;
      $42 = HEAP32[$16 + 4 >> 2];
      $19 = Math_imul($42, 3);
      $48 = $19 << 2;
      $18 = $48 + $11_1 | 0;
      $0_1 = HEAPF32[$18 >> 2];
      $3_1 = Math_fround(HEAPF32[$27 >> 2] - $0_1);
      $49 = HEAP32[$16 + 12 >> 2];
      $28 = Math_imul($49, 3);
      $52 = $28 + 1 << 2;
      $37 = $52 + $11_1 | 0;
      $46 = $19 + 1 << 2;
      $20 = $46 + $11_1 | 0;
      $14_1 = HEAPF32[$20 >> 2];
      $24 = Math_fround(HEAPF32[$37 >> 2] - $14_1);
      $47 = $25 + 1 << 2;
      $17 = $47 + $11_1 | 0;
      $29 = Math_fround(HEAPF32[$17 >> 2] - $14_1);
      $60 = $28 << 2;
      $43 = $60 + $11_1 | 0;
      $12_1 = Math_fround(HEAPF32[$43 >> 2] - $0_1);
      $31 = Math_fround(Math_fround($3_1 * $24) - Math_fround($29 * $12_1));
      $50 = $28 + 2 << 2;
      $39 = $50 + $11_1 | 0;
      $63 = $19 + 2 << 2;
      $19 = $63 + $11_1 | 0;
      $23 = HEAPF32[$19 >> 2];
      $32 = Math_fround(HEAPF32[$39 >> 2] - $23);
      $64 = $25 + 2 << 2;
      $25 = $64 + $11_1 | 0;
      $30 = Math_fround(HEAPF32[$25 >> 2] - $23);
      $8_1 = Math_fround(Math_fround($29 * $32) - Math_fround($30 * $24));
      $26 = Math_fround(Math_fround($30 * $12_1) - Math_fround($3_1 * $32));
      $38 = Math_fround(Math_fround($31 * $31) + Math_fround(Math_fround($8_1 * $8_1) + Math_fround($26 * $26)));
      block23 : {
       if ($38 < Math_fround(1.0000000168623835e-16)) {
        break block23
       }
       $38 = Math_fround(HEAPF32[$15 + 12 >> 2] / Math_fround(Math_sqrt($38)));
       $8_1 = Math_fround($8_1 * $38);
       $57 = HEAP32[$16 >> 2];
       $34 = Math_imul($57, 3);
       $65 = $34 << 2;
       $28 = $65 + $11_1 | 0;
       $56 = HEAPF32[$28 >> 2];
       $53 = Math_fround($56 - $0_1);
       $0_1 = HEAPF32[$15 + 4 >> 2];
       $53 = Math_fround($53 - Math_fround($0_1 * $3_1));
       $3_1 = HEAPF32[$15 + 8 >> 2];
       $53 = Math_fround($8_1 * Math_fround($53 - Math_fround($3_1 * $12_1)));
       $12_1 = Math_fround($26 * $38);
       $62 = $34 + 1 << 2;
       $35 = $62 + $11_1 | 0;
       $26 = HEAPF32[$35 >> 2];
       $24 = Math_fround($53 + Math_fround($12_1 * Math_fround(Math_fround(Math_fround($26 - $14_1) - Math_fround($0_1 * $29)) - Math_fround($3_1 * $24))));
       $14_1 = Math_fround($31 * $38);
       $66 = $34 + 2 << 2;
       $34 = $66 + $11_1 | 0;
       $38 = HEAPF32[$34 >> 2];
       $29 = Math_fround($24 + Math_fround($14_1 * Math_fround(Math_fround(Math_fround($38 - $23) - Math_fround($0_1 * $30)) - Math_fround($3_1 * $32))));
       $23 = HEAPF32[$15 + 16 >> 2];
       if ($29 >= $23) {
        break block23
       }
       $57 = $13_1 + ($57 << 2) | 0;
       $32 = HEAPF32[$57 >> 2];
       $24 = HEAPF32[$15 >> 2];
       $42 = $13_1 + ($42 << 2) | 0;
       $45 = $13_1 + ($45 << 2) | 0;
       $49 = $13_1 + ($49 << 2) | 0;
       $31 = Math_fround(Math_fround(Math_fround($32 + Math_fround($24 * Math_fround($24 * HEAPF32[$42 >> 2]))) + Math_fround($0_1 * Math_fround($0_1 * HEAPF32[$45 >> 2]))) + Math_fround($3_1 * Math_fround($3_1 * HEAPF32[$49 >> 2])));
       if ($31 <= Math_fround(0.0)) {
        break block23
       }
       $29 = Math_fround(Math_fround(Math_fround($23 - $29) / $31) * Math_fround(.5));
       $23 = Math_fround($32 * $29);
       HEAPF32[$35 >> 2] = $26 + Math_fround($12_1 * $23);
       HEAPF32[$28 >> 2] = $56 + Math_fround($8_1 * $23);
       HEAPF32[$34 >> 2] = $38 + Math_fround($14_1 * $23);
       $23 = Math_fround($29 * Math_fround(HEAPF32[$42 >> 2] * Math_fround(-$24)));
       HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + Math_fround($8_1 * $23);
       HEAPF32[$20 >> 2] = HEAPF32[$20 >> 2] + Math_fround($12_1 * $23);
       HEAPF32[$19 >> 2] = Math_fround($14_1 * $23) + HEAPF32[$19 >> 2];
       $23 = Math_fround($29 * Math_fround(HEAPF32[$45 >> 2] * Math_fround(-$0_1)));
       HEAPF32[$27 >> 2] = HEAPF32[$27 >> 2] + Math_fround($8_1 * $23);
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] + Math_fround($12_1 * $23);
       HEAPF32[$25 >> 2] = Math_fround($14_1 * $23) + HEAPF32[$25 >> 2];
       $29 = Math_fround($29 * Math_fround(HEAPF32[$49 >> 2] * Math_fround(-$3_1)));
       $23 = Math_fround(HEAPF32[$43 >> 2] + Math_fround($8_1 * $29));
       HEAPF32[$43 >> 2] = $23;
       $32 = Math_fround(HEAPF32[$37 >> 2] + Math_fround($12_1 * $29));
       HEAPF32[$37 >> 2] = $32;
       $29 = Math_fround(Math_fround($14_1 * $29) + HEAPF32[$39 >> 2]);
       HEAPF32[$39 >> 2] = $29;
       $30 = HEAPF32[$28 >> 2];
       $23 = Math_fround(Math_fround($30 - HEAPF32[$10_1 + $65 >> 2]) - Math_fround(Math_fround(Math_fround($24 * Math_fround(HEAPF32[$18 >> 2] - HEAPF32[$10_1 + $48 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$27 >> 2] - HEAPF32[$10_1 + $54 >> 2]))) + Math_fround($3_1 * Math_fround($23 - HEAPF32[$10_1 + $60 >> 2]))));
       $26 = HEAPF32[$35 >> 2];
       $32 = Math_fround(Math_fround($26 - HEAPF32[$10_1 + $62 >> 2]) - Math_fround(Math_fround(Math_fround($24 * Math_fround(HEAPF32[$20 >> 2] - HEAPF32[$10_1 + $46 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$17 >> 2] - HEAPF32[$10_1 + $47 >> 2]))) + Math_fround($3_1 * Math_fround($32 - HEAPF32[$10_1 + $52 >> 2]))));
       $38 = HEAPF32[$34 >> 2];
       $24 = Math_fround(Math_fround($38 - HEAPF32[$10_1 + $66 >> 2]) - Math_fround(Math_fround(Math_fround($24 * Math_fround(HEAPF32[$19 >> 2] - HEAPF32[$10_1 + $63 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$25 >> 2] - HEAPF32[$10_1 + $64 >> 2]))) + Math_fround($3_1 * Math_fround($29 - HEAPF32[$10_1 + $50 >> 2]))));
       $0_1 = Math_fround(Math_fround(Math_fround($8_1 * $23) + Math_fround($12_1 * $32)) + Math_fround($14_1 * $24));
       $3_1 = Math_fround(Math_fround(HEAPF32[$57 >> 2] * Math_fround(.30000001192092896)) / $31);
       HEAPF32[$35 >> 2] = $26 - Math_fround($3_1 * Math_fround($32 - Math_fround($12_1 * $0_1)));
       HEAPF32[$28 >> 2] = $30 - Math_fround($3_1 * Math_fround($23 - Math_fround($8_1 * $0_1)));
       HEAPF32[$34 >> 2] = $38 - Math_fround($3_1 * Math_fround($24 - Math_fround($14_1 * $0_1)));
      }
      $16 = $16 + 16 | 0;
      $15 = $15 + 20 | 0;
      $21 = $21 - 1 | 0;
      if ($21) {
       continue
      }
      break;
     };
    }
    $19 = HEAP32[260];
    if (($19 | 0) > 0) {
     $21 = 0;
     $27 = HEAP32[261];
     $20 = HEAP32[264];
     $17 = HEAP32[270];
     $25 = HEAP32[269];
     $13_1 = HEAP32[$25 >> 2];
     while (1) {
      $12_1 = Math_fround(0.0);
      $8_1 = Math_fround(0.0);
      $3_1 = Math_fround(0.0);
      $0_1 = Math_fround(0.0);
      $11_1 = $13_1;
      block25 : {
       block24 : {
        $21 = $21 + 1 | 0;
        $13_1 = HEAP32[$25 + ($21 << 2) >> 2];
        $16 = ($11_1 | 0) >= ($13_1 | 0);
        if ($16) {
         break block24
        }
        $15 = $13_1 - $11_1 | 0;
        $10_1 = $17 + ($11_1 << 2) | 0;
        while (1) {
         $18 = HEAP32[$10_1 >> 2];
         $14_1 = HEAPF32[$20 + ($18 << 2) >> 2];
         if (!($14_1 <= Math_fround(0.0))) {
          $14_1 = Math_fround(Math_fround(1.0) / $14_1);
          $18 = $27 + Math_imul($18, 12) | 0;
          $0_1 = Math_fround($0_1 + Math_fround($14_1 * HEAPF32[$18 >> 2]));
          $8_1 = Math_fround($8_1 + Math_fround($14_1 * HEAPF32[$18 + 8 >> 2]));
          $12_1 = Math_fround($12_1 + Math_fround($14_1 * HEAPF32[$18 + 4 >> 2]));
          $10_1 = $10_1 + 4 | 0;
          $3_1 = Math_fround($3_1 + $14_1);
          $15 = $15 - 1 | 0;
          if ($15) {
           continue
          }
          break block24;
         }
         break;
        };
        if (($18 | 0) < 0) {
         break block24
        }
        $10_1 = $27 + Math_imul($18, 12) | 0;
        $3_1 = HEAPF32[$10_1 >> 2];
        $8_1 = HEAPF32[$10_1 + 8 >> 2];
        $0_1 = HEAPF32[$10_1 + 4 >> 2];
        break block25;
       }
       $14_1 = Math_fround(Math_fround(1.0) / $3_1);
       $8_1 = Math_fround($8_1 * $14_1);
       $3_1 = Math_fround($14_1 * $0_1);
       $0_1 = Math_fround($12_1 * $14_1);
      }
      if (!$16) {
       $16 = $13_1 - $11_1 | 0;
       $10_1 = $17 + ($11_1 << 2) | 0;
       while (1) {
        $11_1 = HEAP32[$10_1 >> 2];
        if (!(HEAPF32[$20 + ($11_1 << 2) >> 2] <= Math_fround(0.0))) {
         $11_1 = $27 + Math_imul($11_1, 12) | 0;
         $12_1 = HEAPF32[$11_1 >> 2];
         HEAPF32[$11_1 >> 2] = $12_1 + Math_fround(Math_fround($3_1 - $12_1) * $6_1);
         $15 = $11_1 + 4 | 0;
         $12_1 = HEAPF32[$15 >> 2];
         HEAPF32[$15 >> 2] = $12_1 + Math_fround(Math_fround($0_1 - $12_1) * $6_1);
         $11_1 = $11_1 + 8 | 0;
         $12_1 = HEAPF32[$11_1 >> 2];
         HEAPF32[$11_1 >> 2] = $12_1 + Math_fround(Math_fround($8_1 - $12_1) * $6_1);
        }
        $10_1 = $10_1 + 4 | 0;
        $16 = $16 - 1 | 0;
        if ($16) {
         continue
        }
        break;
       };
      }
      if (($21 | 0) != ($19 | 0)) {
       continue
      }
      break;
     };
    }
    $28 = 0;
    HEAP32[318] = 0;
    $27 = HEAP32[257];
    $42 = HEAP32[281];
    block26 : {
     if ($42) {
      if (($27 | 0) <= 0) {
       break block26
      }
      $10_1 = 0;
      $38 = Math_fround(HEAP32[284] - 1 | 0);
      $13_1 = HEAP32[283];
      $56 = Math_fround($13_1 - 1 | 0);
      $35 = HEAP32[282];
      $68 = Math_fround($35 - 1 | 0);
      $3_1 = HEAPF32[290];
      $53 = HEAPF32[287];
      $24 = HEAPF32[289];
      $76 = HEAPF32[286];
      $29 = HEAPF32[288];
      $77 = HEAPF32[285];
      $11_1 = HEAP32[273];
      $21 = HEAP32[274];
      $16 = HEAP32[311];
      $48 = HEAP32[262];
      $49 = HEAP32[261];
      $15 = HEAP32[264];
      $54 = $35 + 1 << 2;
      $52 = Math_imul($13_1, $35) << 2;
      $19 = $27;
      while (1) {
       block27 : {
        if (HEAPF32[$15 >> 2] <= Math_fround(0.0)) {
         break block27
        }
        $25 = $10_1 + $49 | 0;
        $8_1 = HEAPF32[$25 >> 2];
        $34 = $10_1 + $48 | 0;
        $0_1 = Math_fround($8_1 - HEAPF32[$34 >> 2]);
        $26 = Math_fround($0_1 * $0_1);
        $37 = $25 + 4 | 0;
        $12_1 = HEAPF32[$37 >> 2];
        $46 = $34 + 4 | 0;
        $0_1 = Math_fround($12_1 - HEAPF32[$46 >> 2]);
        $26 = Math_fround($26 + Math_fround($0_1 * $0_1));
        $43 = $25 + 8 | 0;
        $14_1 = HEAPF32[$43 >> 2];
        $47 = $34 + 8 | 0;
        $0_1 = Math_fround($14_1 - HEAPF32[$47 >> 2]);
        $0_1 = Math_fround(HEAPF32[$16 >> 2] - Math_fround(Math_sqrt(Math_fround($26 + Math_fround($0_1 * $0_1)))));
        if ($0_1 > Math_fround(0.0)) {
         HEAPF32[$16 >> 2] = $0_1;
         break block27;
        }
        $0_1 = Math_fround(9.0);
        $8_1 = Math_fround(Math_fround($8_1 - $77) * $29);
        block28 : {
         if (!($8_1 >= Math_fround(0.0))) {
          break block28
         }
         $12_1 = Math_fround(Math_fround($12_1 - $76) * $24);
         if (!($12_1 >= Math_fround(0.0))) {
          break block28
         }
         $14_1 = Math_fround(Math_fround($14_1 - $53) * $3_1);
         if (!($14_1 >= Math_fround(0.0))) {
          break block28
         }
         if (!($8_1 < $68)) {
          break block28
         }
         if (!($12_1 < $56)) {
          break block28
         }
         if (!($14_1 < $38)) {
          break block28
         }
         if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
          $20 = ~~$8_1
         } else {
          $20 = -2147483648
         }
         $17 = $42 + ($20 << 2) | 0;
         if (Math_fround(Math_abs($12_1)) < Math_fround(2147483648.0)) {
          $39 = ~~$12_1
         } else {
          $39 = -2147483648
         }
         if (Math_fround(Math_abs($14_1)) < Math_fround(2147483648.0)) {
          $18 = ~~$14_1
         } else {
          $18 = -2147483648
         }
         $17 = $17 + (Math_imul($35, $39 + Math_imul($18, $13_1) | 0) << 2) | 0;
         $45 = $17 + $52 | 0;
         $4_1 = HEAPF32[$45 >> 2];
         $0_1 = Math_fround($8_1 - Math_fround($20 | 0));
         $31 = Math_fround(HEAPF32[$45 + 4 >> 2] - $4_1);
         $4_1 = Math_fround($4_1 + Math_fround($0_1 * $31));
         $20 = $35 << 2;
         $30 = HEAPF32[$20 + $45 >> 2];
         $23 = Math_fround(HEAPF32[$45 + $54 >> 2] - $30);
         $7_1 = HEAPF32[$17 >> 2];
         $8_1 = Math_fround(HEAPF32[$17 + 4 >> 2] - $7_1);
         $36 = HEAPF32[$17 + $20 >> 2];
         $32 = Math_fround(HEAPF32[$17 + $54 >> 2] - $36);
         $26 = Math_fround($36 + Math_fround($0_1 * $32));
         $36 = Math_fround($7_1 + Math_fround($0_1 * $8_1));
         $7_1 = Math_fround($26 - $36);
         $26 = $36;
         $36 = Math_fround($12_1 - Math_fround($39 | 0));
         $12_1 = Math_fround($26 + Math_fround($36 * $7_1));
         $30 = Math_fround(Math_fround($30 + Math_fround($0_1 * $23)) - $4_1);
         $26 = Math_fround(Math_fround($4_1 + Math_fround($36 * $30)) - $12_1);
         $4_1 = Math_fround($3_1 * $26);
         $0_1 = Math_fround($14_1 - Math_fround($18 | 0));
         $7_1 = Math_fround($24 * Math_fround($7_1 + Math_fround($0_1 * Math_fround($30 - $7_1))));
         $8_1 = Math_fround($8_1 + Math_fround($36 * Math_fround($32 - $8_1)));
         $36 = Math_fround($29 * Math_fround($8_1 + Math_fround($0_1 * Math_fround(Math_fround($31 + Math_fround($36 * Math_fround($23 - $31))) - $8_1))));
         $0_1 = Math_fround($12_1 + Math_fround($0_1 * $26));
        }
        $12_1 = Math_fround(HEAPF32[$21 >> 2] + $2_1);
        if ($12_1 <= $0_1) {
         HEAPF32[$16 >> 2] = Math_fround($0_1 - $12_1) * Math_fround(.699999988079071);
         break block27;
        }
        HEAP32[$16 >> 2] = 0;
        $28 = $28 + 1 | 0;
        HEAP32[318] = $28;
        $14_1 = Math_fround(Math_sqrt(Math_fround(Math_fround($4_1 * $4_1) + Math_fround(Math_fround($7_1 * $7_1) + Math_fround($36 * $36)))));
        if ($14_1 < Math_fround(9.999999974752427e-07)) {
         break block27
        }
        $8_1 = Math_fround(1.0);
        $0_1 = Math_fround($12_1 - $0_1);
        $0_1 = $0_1 > Math_fround(.019999999552965164) ? Math_fround(.019999999552965164) : $0_1;
        $12_1 = Math_fround(Math_fround(1.0) / $14_1);
        $14_1 = Math_fround($36 * $12_1);
        $31 = Math_fround(Math_fround($0_1 * $14_1) + HEAPF32[$25 >> 2]);
        HEAPF32[$25 >> 2] = $31;
        $23 = Math_fround($7_1 * $12_1);
        $32 = Math_fround(Math_fround($0_1 * $23) + HEAPF32[$37 >> 2]);
        HEAPF32[$37 >> 2] = $32;
        $30 = Math_fround($4_1 * $12_1);
        $26 = Math_fround(Math_fround($0_1 * $30) + HEAPF32[$43 >> 2]);
        HEAPF32[$43 >> 2] = $26;
        $69 = Math_fround($31 - HEAPF32[$34 >> 2]);
        $70 = Math_fround($32 - HEAPF32[$46 >> 2]);
        $71 = Math_fround($26 - HEAPF32[$47 >> 2]);
        $12_1 = Math_fround(Math_fround(Math_fround($14_1 * $69) + Math_fround($23 * $70)) + Math_fround($30 * $71));
        $30 = Math_fround($71 - Math_fround($30 * $12_1));
        $14_1 = Math_fround($69 - Math_fround($14_1 * $12_1));
        $12_1 = Math_fround($70 - Math_fround($23 * $12_1));
        $23 = Math_fround(Math_sqrt(Math_fround(Math_fround($30 * $30) + Math_fround(Math_fround($14_1 * $14_1) + Math_fround($12_1 * $12_1)))));
        $0_1 = Math_fround($0_1 * HEAPF32[$11_1 >> 2]);
        if (!($23 <= $0_1)) {
         $8_1 = Math_fround(Math_fround($0_1 * Math_fround(.800000011920929)) / $23)
        }
        HEAPF32[$37 >> 2] = $32 - Math_fround($12_1 * $8_1);
        HEAPF32[$25 >> 2] = $31 - Math_fround($14_1 * $8_1);
        HEAPF32[$43 >> 2] = $26 - Math_fround($30 * $8_1);
       }
       $15 = $15 + 4 | 0;
       $10_1 = $10_1 + 12 | 0;
       $16 = $16 + 4 | 0;
       $21 = $21 + 4 | 0;
       $11_1 = $11_1 + 4 | 0;
       $19 = $19 - 1 | 0;
       if ($19) {
        continue
       }
       break;
      };
     }
     if (($27 | 0) <= 0) {
      break block26
     }
     $10_1 = 0;
     $18 = HEAP32[263];
     $20 = HEAP32[262];
     $17 = HEAP32[261];
     $16 = HEAP32[264];
     $19 = ($33 | 0) != ($55 | 0);
     $15 = $27;
     while (1) {
      block32 : {
       if (HEAPF32[$16 >> 2] <= Math_fround(0.0)) {
        break block32
       }
       $11_1 = $10_1 + $17 | 0;
       $13_1 = $10_1 + $20 | 0;
       $14_1 = HEAPF32[$13_1 >> 2];
       $0_1 = Math_fround(HEAPF32[$11_1 >> 2] - $14_1);
       $21 = $11_1 + 4 | 0;
       $25 = $13_1 + 4 | 0;
       $12_1 = Math_fround(HEAPF32[$21 >> 2] - HEAPF32[$25 >> 2]);
       $35 = $11_1 + 8 | 0;
       $13_1 = $13_1 + 8 | 0;
       $8_1 = Math_fround(HEAPF32[$35 >> 2] - HEAPF32[$13_1 >> 2]);
       $3_1 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($0_1 * $0_1) + Math_fround($12_1 * $12_1)) + Math_fround($8_1 * $8_1))));
       if ($41 < $3_1) {
        $3_1 = Math_fround($41 / $3_1);
        $0_1 = Math_fround($0_1 * $3_1);
        HEAPF32[$11_1 >> 2] = $14_1 + $0_1;
        $12_1 = Math_fround($12_1 * $3_1);
        HEAPF32[$21 >> 2] = $12_1 + HEAPF32[$25 >> 2];
        $8_1 = Math_fround($8_1 * $3_1);
        HEAPF32[$35 >> 2] = $8_1 + HEAPF32[$13_1 >> 2];
        $3_1 = $41;
       }
       $11_1 = $10_1 + $18 | 0;
       HEAPF32[$11_1 >> 2] = $58 * $0_1;
       HEAPF32[$11_1 + 8 >> 2] = $58 * $8_1;
       HEAPF32[$11_1 + 4 >> 2] = $58 * $12_1;
       if ($19) {
        break block32
       }
       $22 = $3_1 > $22 ? $3_1 : $22;
       $72 = Math_fround($72 + Math_fround($3_1 * $3_1));
      }
      $16 = $16 + 4 | 0;
      $10_1 = $10_1 + 12 | 0;
      $15 = $15 - 1 | 0;
      if ($15) {
       continue
      }
      break;
     };
    }
    block33 : {
     if (!($5_1 > Math_fround(0.0))) {
      break block33
     }
     $19 = HEAP32[258];
     if (($19 | 0) <= 0) {
      break block33
     }
     $21 = HEAP32[265];
     $15 = HEAP32[263];
     while (1) {
      $13_1 = $15 + Math_imul(HEAP32[$21 >> 2], 12) | 0;
      $3_1 = HEAPF32[$13_1 >> 2];
      $10_1 = $15 + Math_imul(HEAP32[$21 + 4 >> 2], 12) | 0;
      $11_1 = $15 + Math_imul(HEAP32[$21 + 8 >> 2], 12) | 0;
      $0_1 = Math_fround(Math_fround(Math_fround($3_1 + HEAPF32[$10_1 >> 2]) + HEAPF32[$11_1 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13_1 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $8_1 = HEAPF32[$13_1 + 4 >> 2];
      $3_1 = Math_fround(Math_fround(Math_fround($8_1 + HEAPF32[$10_1 + 4 >> 2]) + HEAPF32[$11_1 + 4 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13_1 + 4 >> 2] = $8_1 + Math_fround(Math_fround($3_1 - $8_1) * $5_1);
      $8_1 = HEAPF32[$10_1 >> 2];
      HEAPF32[$10_1 >> 2] = $8_1 + Math_fround(Math_fround($0_1 - $8_1) * $5_1);
      $8_1 = HEAPF32[$10_1 + 4 >> 2];
      HEAPF32[$10_1 + 4 >> 2] = $8_1 + Math_fround(Math_fround($3_1 - $8_1) * $5_1);
      $8_1 = HEAPF32[$11_1 >> 2];
      HEAPF32[$11_1 >> 2] = $8_1 + Math_fround(Math_fround($0_1 - $8_1) * $5_1);
      $0_1 = HEAPF32[$11_1 + 4 >> 2];
      HEAPF32[$11_1 + 4 >> 2] = $0_1 + Math_fround(Math_fround($3_1 - $0_1) * $5_1);
      $3_1 = HEAPF32[$13_1 + 8 >> 2];
      $0_1 = Math_fround(Math_fround(Math_fround($3_1 + HEAPF32[$10_1 + 8 >> 2]) + HEAPF32[$11_1 + 8 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13_1 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $3_1 = HEAPF32[$10_1 + 8 >> 2];
      HEAPF32[$10_1 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $3_1 = HEAPF32[$11_1 + 8 >> 2];
      HEAPF32[$11_1 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $21 = $21 + 12 | 0;
      $19 = $19 - 1 | 0;
      if ($19) {
       continue
      }
      break;
     };
    }
    $33 = $33 + 1 | 0;
    if (($33 | 0) != ($1_1 | 0)) {
     continue
    }
    break;
   };
   $20 = HEAP32[310];
  }
  HEAPF32[315] = $28 | 0;
  HEAPF32[314] = $20 | 0;
  HEAPF32[313] = $44 * $22;
  HEAPF32[312] = Math_fround($44 * Math_fround($44 * $72)) / Math_fround(($27 >>> 0 <= 1 ? 1 : $27) | 0);
  global$0 = $59 + 16 | 0;
  return 1248;
 }
 
 function $13($0_1, $1_1) {
  var $2_1 = Math_fround(0), $3_1 = Math_fround(0), $4_1 = Math_fround(0), $5_1 = 0, $6_1 = 0, $7_1 = Math_fround(0), $8_1 = Math_fround(0), $9_1 = Math_fround(0), $10_1 = Math_fround(0), $11_1 = Math_fround(0), $12_1 = Math_fround(0), $13_1 = Math_fround(0), $14_1 = Math_fround(0), $15 = Math_fround(0), $16 = Math_fround(0), $17 = Math_fround(0), $18 = Math_fround(0), $19 = 0, $20 = Math_fround(0), $21 = Math_fround(0), $22 = Math_fround(0), $23 = Math_fround(0), $24 = Math_fround(0), $25 = Math_fround(0), $26 = Math_fround(0), $27 = Math_fround(0), $28 = Math_fround(0), $29 = 0, $30 = 0, $31 = 0, $32 = Math_fround(0), $33 = Math_fround(0), $34 = Math_fround(0);
  block : {
   $6_1 = HEAP32[264];
   $5_1 = HEAP32[265] + Math_imul($0_1, 12) | 0;
   $29 = HEAP32[$5_1 >> 2];
   $24 = HEAPF32[$6_1 + ($29 << 2) >> 2];
   $30 = HEAP32[$5_1 + 4 >> 2];
   $25 = HEAPF32[$6_1 + ($30 << 2) >> 2];
   $31 = HEAP32[$5_1 + 8 >> 2];
   $26 = HEAPF32[$6_1 + ($31 << 2) >> 2];
   if (Math_fround(Math_fround($24 + $25) + $26) <= Math_fround(0.0)) {
    break block
   }
   $19 = HEAP32[266] + Math_imul($0_1, 24) | 0;
   $2_1 = HEAPF32[$19 + 20 >> 2];
   if ($2_1 <= Math_fround(0.0)) {
    break block
   }
   $27 = Math_fround($2_1 * HEAPF32[$19 + 16 >> 2]);
   $32 = HEAPF32[279];
   $33 = HEAPF32[280];
   $34 = HEAPF32[276];
   $2_1 = HEAPF32[$19 >> 2];
   $3_1 = HEAPF32[$19 + 4 >> 2];
   $4_1 = Math_fround($2_1 + $3_1);
   $5_1 = HEAP32[261];
   $0_1 = $5_1 + Math_imul($30, 12) | 0;
   $20 = HEAPF32[$0_1 >> 2];
   $6_1 = $5_1 + Math_imul($29, 12) | 0;
   $23 = HEAPF32[$6_1 >> 2];
   $5_1 = $5_1 + Math_imul($31, 12) | 0;
   $12_1 = HEAPF32[$5_1 >> 2];
   $17 = Math_fround(Math_fround(Math_fround($2_1 * $20) - Math_fround($4_1 * $23)) + Math_fround($3_1 * $12_1));
   $21 = HEAPF32[$0_1 + 4 >> 2];
   $15 = HEAPF32[$6_1 + 4 >> 2];
   $16 = HEAPF32[$5_1 + 4 >> 2];
   $8_1 = Math_fround(Math_fround(Math_fround($2_1 * $21) - Math_fround($4_1 * $15)) + Math_fround($3_1 * $16));
   $22 = HEAPF32[$0_1 + 8 >> 2];
   $13_1 = HEAPF32[$6_1 + 8 >> 2];
   $18 = HEAPF32[$5_1 + 8 >> 2];
   $7_1 = Math_fround(Math_fround(Math_fround($2_1 * $22) - Math_fround($4_1 * $13_1)) + Math_fround($3_1 * $18));
   $9_1 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($17 * $17) + Math_fround($8_1 * $8_1)) + Math_fround($7_1 * $7_1))));
   block1 : {
    if ($9_1 < Math_fround(9.999999974752427e-07)) {
     break block1
    }
    $11_1 = $3_1;
    $3_1 = Math_fround($26 * $3_1);
    $10_1 = $2_1;
    $2_1 = Math_fround($25 * $2_1);
    $14_1 = $4_1;
    $4_1 = Math_fround($24 * Math_fround(-$4_1));
    $10_1 = Math_fround(Math_fround($11_1 * $3_1) + Math_fround(Math_fround($10_1 * $2_1) - Math_fround($14_1 * $4_1)));
    if ($10_1 <= Math_fround(0.0)) {
     break block1
    }
    $14_1 = Math_fround($9_1 + Math_fround(-1.0));
    $12_1 = Math_fround(Math_fround($10_1 * $14_1) / Math_fround($10_1 + Math_fround($1_1 / Math_fround(Math_fround($27 * HEAPF32[275]) * ($14_1 < Math_fround(0.0) ? $33 : Math_fround(1.0))))));
    $11_1 = $13_1;
    $13_1 = HEAPF32[278];
    $13_1 = Math_fround(Math_fround(-($13_1 < Math_fround($14_1 - $12_1) ? Math_fround($14_1 - $13_1) : $12_1)) / Math_fround($10_1 * $9_1));
    $10_1 = Math_fround($7_1 * $13_1);
    HEAPF32[$6_1 + 8 >> 2] = $11_1 + Math_fround($4_1 * $10_1);
    $11_1 = $15;
    $15 = Math_fround($8_1 * $13_1);
    HEAPF32[$6_1 + 4 >> 2] = $11_1 + Math_fround($4_1 * $15);
    $11_1 = $4_1;
    $4_1 = Math_fround($17 * $13_1);
    HEAPF32[$6_1 >> 2] = $23 + Math_fround($11_1 * $4_1);
    HEAPF32[$0_1 + 8 >> 2] = HEAPF32[$0_1 + 8 >> 2] + Math_fround($2_1 * $10_1);
    HEAPF32[$0_1 + 4 >> 2] = HEAPF32[$0_1 + 4 >> 2] + Math_fround($2_1 * $15);
    HEAPF32[$0_1 >> 2] = HEAPF32[$0_1 >> 2] + Math_fround($2_1 * $4_1);
    $18 = Math_fround(Math_fround($3_1 * $10_1) + HEAPF32[$5_1 + 8 >> 2]);
    HEAPF32[$5_1 + 8 >> 2] = $18;
    $16 = Math_fround(Math_fround($3_1 * $15) + HEAPF32[$5_1 + 4 >> 2]);
    HEAPF32[$5_1 + 4 >> 2] = $16;
    $12_1 = Math_fround(Math_fround($3_1 * $4_1) + HEAPF32[$5_1 >> 2]);
    HEAPF32[$5_1 >> 2] = $12_1;
    $22 = HEAPF32[$0_1 + 8 >> 2];
    $13_1 = HEAPF32[$6_1 + 8 >> 2];
    $21 = HEAPF32[$0_1 + 4 >> 2];
    $15 = HEAPF32[$6_1 + 4 >> 2];
    $20 = HEAPF32[$0_1 >> 2];
    $23 = HEAPF32[$6_1 >> 2];
   }
   $2_1 = HEAPF32[$19 + 8 >> 2];
   $3_1 = HEAPF32[$19 + 12 >> 2];
   $4_1 = Math_fround($2_1 + $3_1);
   $10_1 = Math_fround(Math_fround(Math_fround($2_1 * $20) - Math_fround($4_1 * $23)) + Math_fround($3_1 * $12_1));
   $14_1 = Math_fround(Math_fround(Math_fround($2_1 * $21) - Math_fround($4_1 * $15)) + Math_fround($3_1 * $16));
   $17 = Math_fround(Math_fround(Math_fround($2_1 * $22) - Math_fround($4_1 * $13_1)) + Math_fround($3_1 * $18));
   $28 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($10_1 * $10_1) + Math_fround($14_1 * $14_1)) + Math_fround($17 * $17))));
   block2 : {
    if ($28 < Math_fround(9.999999974752427e-07)) {
     break block2
    }
    $8_1 = Math_fround($26 * $3_1);
    $7_1 = Math_fround($25 * $2_1);
    $9_1 = Math_fround($24 * Math_fround(-$4_1));
    $11_1 = Math_fround(Math_fround($3_1 * $8_1) + Math_fround(Math_fround($2_1 * $7_1) - Math_fround($4_1 * $9_1)));
    if ($11_1 <= Math_fround(0.0)) {
     break block2
    }
    $2_1 = Math_fround($28 + Math_fround(-1.0));
    $3_1 = Math_fround(Math_fround($11_1 * $2_1) / Math_fround($11_1 + Math_fround($1_1 / Math_fround(Math_fround($27 * $34) * ($2_1 < Math_fround(0.0) ? $33 : Math_fround(1.0))))));
    $2_1 = Math_fround(Math_fround(-(Math_fround($2_1 - $3_1) > $32 ? Math_fround($2_1 - $32) : $3_1)) / Math_fround($11_1 * $28));
    $3_1 = Math_fround($17 * $2_1);
    HEAPF32[$6_1 + 8 >> 2] = $13_1 + Math_fround($9_1 * $3_1);
    $4_1 = Math_fround($14_1 * $2_1);
    HEAPF32[$6_1 + 4 >> 2] = $15 + Math_fround($9_1 * $4_1);
    $2_1 = Math_fround($10_1 * $2_1);
    HEAPF32[$6_1 >> 2] = $23 + Math_fround($9_1 * $2_1);
    HEAPF32[$0_1 + 8 >> 2] = HEAPF32[$0_1 + 8 >> 2] + Math_fround($7_1 * $3_1);
    HEAPF32[$0_1 + 4 >> 2] = HEAPF32[$0_1 + 4 >> 2] + Math_fround($7_1 * $4_1);
    HEAPF32[$0_1 >> 2] = HEAPF32[$0_1 >> 2] + Math_fround($7_1 * $2_1);
    $18 = Math_fround(Math_fround($8_1 * $3_1) + HEAPF32[$5_1 + 8 >> 2]);
    HEAPF32[$5_1 + 8 >> 2] = $18;
    $16 = Math_fround(Math_fround($8_1 * $4_1) + HEAPF32[$5_1 + 4 >> 2]);
    HEAPF32[$5_1 + 4 >> 2] = $16;
    $12_1 = Math_fround(Math_fround($8_1 * $2_1) + HEAPF32[$5_1 >> 2]);
    HEAPF32[$5_1 >> 2] = $12_1;
    $2_1 = HEAPF32[$19 + 8 >> 2];
    $3_1 = HEAPF32[$19 + 12 >> 2];
    $4_1 = Math_fround($2_1 + $3_1);
    $22 = HEAPF32[$0_1 + 8 >> 2];
    $13_1 = HEAPF32[$6_1 + 8 >> 2];
    $17 = Math_fround(Math_fround(Math_fround($2_1 * $22) - Math_fround($4_1 * $13_1)) + Math_fround($3_1 * $18));
    $21 = HEAPF32[$0_1 + 4 >> 2];
    $15 = HEAPF32[$6_1 + 4 >> 2];
    $14_1 = Math_fround(Math_fround(Math_fround($2_1 * $21) - Math_fround($4_1 * $15)) + Math_fround($3_1 * $16));
    $20 = HEAPF32[$0_1 >> 2];
    $23 = HEAPF32[$6_1 >> 2];
    $10_1 = Math_fround(Math_fround(Math_fround($2_1 * $20) - Math_fround($4_1 * $23)) + Math_fround($3_1 * $12_1));
   }
   $8_1 = HEAPF32[$19 >> 2];
   $7_1 = HEAPF32[$19 + 4 >> 2];
   $9_1 = Math_fround($8_1 + $7_1);
   $12_1 = Math_fround(Math_fround(Math_fround($8_1 * $20) - Math_fround($9_1 * $23)) + Math_fround($7_1 * $12_1));
   $20 = Math_fround(Math_fround($7_1 * $10_1) + Math_fround($3_1 * $12_1));
   $16 = Math_fround(Math_fround(Math_fround($8_1 * $21) - Math_fround($9_1 * $15)) + Math_fround($7_1 * $16));
   $21 = Math_fround(Math_fround($7_1 * $14_1) + Math_fround($3_1 * $16));
   $11_1 = $3_1;
   $3_1 = Math_fround(Math_fround(Math_fround($8_1 * $22) - Math_fround($9_1 * $13_1)) + Math_fround($7_1 * $18));
   $7_1 = Math_fround(Math_fround($7_1 * $17) + Math_fround($11_1 * $3_1));
   $4_1 = Math_fround(-$4_1);
   $18 = Math_fround(Math_fround($12_1 * $4_1) - Math_fround($9_1 * $10_1));
   $22 = Math_fround(Math_fround($16 * $4_1) - Math_fround($9_1 * $14_1));
   $4_1 = Math_fround(Math_fround($3_1 * $4_1) - Math_fround($9_1 * $17));
   $9_1 = Math_fround(Math_fround($8_1 * $10_1) + Math_fround($2_1 * $12_1));
   $11_1 = Math_fround(Math_fround($8_1 * $14_1) + Math_fround($2_1 * $16));
   $2_1 = Math_fround(Math_fround($8_1 * $17) + Math_fround($2_1 * $3_1));
   $8_1 = Math_fround(Math_fround($26 * Math_fround(Math_fround(Math_fround($20 * $20) + Math_fround($21 * $21)) + Math_fround($7_1 * $7_1))) + Math_fround(Math_fround($24 * Math_fround(Math_fround(Math_fround($18 * $18) + Math_fround($22 * $22)) + Math_fround($4_1 * $4_1))) + Math_fround($25 * Math_fround(Math_fround(Math_fround($9_1 * $9_1) + Math_fround($11_1 * $11_1)) + Math_fround($2_1 * $2_1)))));
   if ($8_1 <= Math_fround(9.999999960041972e-13)) {
    break block
   }
   $1_1 = Math_fround(Math_fround(-Math_fround(Math_fround(Math_fround($12_1 * $10_1) + Math_fround($16 * $14_1)) + Math_fround($3_1 * $17))) / Math_fround($8_1 + Math_fround($1_1 / Math_fround($27 * HEAPF32[277]))));
   $3_1 = Math_fround($24 * $1_1);
   HEAPF32[$6_1 + 4 >> 2] = $15 + Math_fround($22 * $3_1);
   HEAPF32[$6_1 + 8 >> 2] = $13_1 + Math_fround($4_1 * $3_1);
   HEAPF32[$6_1 >> 2] = $23 + Math_fround($18 * $3_1);
   $3_1 = Math_fround($25 * $1_1);
   HEAPF32[$0_1 + 4 >> 2] = HEAPF32[$0_1 + 4 >> 2] + Math_fround($11_1 * $3_1);
   HEAPF32[$0_1 + 8 >> 2] = Math_fround($2_1 * $3_1) + HEAPF32[$0_1 + 8 >> 2];
   HEAPF32[$0_1 >> 2] = HEAPF32[$0_1 >> 2] + Math_fround($9_1 * $3_1);
   $1_1 = Math_fround($26 * $1_1);
   HEAPF32[$5_1 + 4 >> 2] = Math_fround($21 * $1_1) + HEAPF32[$5_1 + 4 >> 2];
   HEAPF32[$5_1 + 8 >> 2] = Math_fround($7_1 * $1_1) + HEAPF32[$5_1 + 8 >> 2];
   HEAPF32[$5_1 >> 2] = Math_fround($20 * $1_1) + HEAPF32[$5_1 >> 2];
  }
 }
 
 function $14($0_1, $1_1) {
  var $2_1 = 0, $3_1 = 0, $4_1 = 0, $5_1 = Math_fround(0), $6_1 = 0, $7_1 = Math_fround(0), $8_1 = Math_fround(0), $9_1 = 0, $10_1 = Math_fround(0), $11_1 = Math_fround(0), $12_1 = Math_fround(0), $13_1 = Math_fround(0), $14_1 = Math_fround(0), $15 = Math_fround(0), $16 = Math_fround(0), $17 = Math_fround(0);
  block : {
   $9_1 = HEAP32[268] + Math_imul($0_1, 20) | 0;
   $10_1 = HEAPF32[$9_1 >> 2];
   $2_1 = HEAP32[264];
   $0_1 = HEAP32[267] + ($0_1 << 4) | 0;
   $6_1 = HEAP32[$0_1 >> 2];
   $14_1 = Math_fround($10_1 * HEAPF32[$2_1 + ($6_1 << 2) >> 2]);
   $11_1 = HEAPF32[$9_1 + 4 >> 2];
   $3_1 = HEAP32[$0_1 + 4 >> 2];
   $15 = Math_fround($11_1 * HEAPF32[$2_1 + ($3_1 << 2) >> 2]);
   $12_1 = HEAPF32[$9_1 + 8 >> 2];
   $4_1 = HEAP32[$0_1 + 8 >> 2];
   $16 = Math_fround($12_1 * HEAPF32[$2_1 + ($4_1 << 2) >> 2]);
   $13_1 = HEAPF32[$9_1 + 12 >> 2];
   $0_1 = HEAP32[$0_1 + 12 >> 2];
   $17 = Math_fround($13_1 * HEAPF32[$2_1 + ($0_1 << 2) >> 2]);
   $7_1 = Math_fround(Math_fround(Math_fround(Math_fround($10_1 * $14_1) + Math_fround($11_1 * $15)) + Math_fround($12_1 * $16)) + Math_fround($13_1 * $17));
   if ($7_1 <= Math_fround(0.0)) {
    break block
   }
   $5_1 = HEAPF32[$9_1 + 16 >> 2];
   if ($5_1 <= Math_fround(0.0)) {
    break block
   }
   $2_1 = Math_imul($6_1, 12);
   $6_1 = HEAP32[261];
   $2_1 = $2_1 + $6_1 | 0;
   $8_1 = HEAPF32[$2_1 + 8 >> 2];
   $5_1 = Math_fround(Math_fround(-1.0) / Math_fround($7_1 + Math_fround($1_1 / $5_1)));
   $3_1 = $6_1 + Math_imul($3_1, 12) | 0;
   $4_1 = $6_1 + Math_imul($4_1, 12) | 0;
   $0_1 = $6_1 + Math_imul($0_1, 12) | 0;
   $7_1 = Math_fround($5_1 * Math_fround(Math_fround(Math_fround(Math_fround($10_1 * $8_1) + Math_fround($11_1 * HEAPF32[$3_1 + 8 >> 2])) + Math_fround($12_1 * HEAPF32[$4_1 + 8 >> 2])) + Math_fround($13_1 * HEAPF32[$0_1 + 8 >> 2])));
   HEAPF32[$2_1 + 8 >> 2] = $8_1 + Math_fround($14_1 * $7_1);
   $1_1 = HEAPF32[$2_1 + 4 >> 2];
   $8_1 = Math_fround($5_1 * Math_fround(Math_fround(Math_fround(Math_fround($10_1 * $1_1) + Math_fround($11_1 * HEAPF32[$3_1 + 4 >> 2])) + Math_fround($12_1 * HEAPF32[$4_1 + 4 >> 2])) + Math_fround($13_1 * HEAPF32[$0_1 + 4 >> 2])));
   HEAPF32[$2_1 + 4 >> 2] = $1_1 + Math_fround($14_1 * $8_1);
   $1_1 = HEAPF32[$2_1 >> 2];
   $5_1 = Math_fround($5_1 * Math_fround(Math_fround(Math_fround(Math_fround($10_1 * $1_1) + Math_fround($11_1 * HEAPF32[$3_1 >> 2])) + Math_fround($12_1 * HEAPF32[$4_1 >> 2])) + Math_fround($13_1 * HEAPF32[$0_1 >> 2])));
   HEAPF32[$2_1 >> 2] = $1_1 + Math_fround($14_1 * $5_1);
   HEAPF32[$3_1 + 8 >> 2] = Math_fround($15 * $7_1) + HEAPF32[$3_1 + 8 >> 2];
   HEAPF32[$3_1 + 4 >> 2] = Math_fround($15 * $8_1) + HEAPF32[$3_1 + 4 >> 2];
   HEAPF32[$3_1 >> 2] = Math_fround($15 * $5_1) + HEAPF32[$3_1 >> 2];
   HEAPF32[$4_1 + 8 >> 2] = Math_fround($16 * $7_1) + HEAPF32[$4_1 + 8 >> 2];
   HEAPF32[$4_1 + 4 >> 2] = Math_fround($16 * $8_1) + HEAPF32[$4_1 + 4 >> 2];
   HEAPF32[$4_1 >> 2] = Math_fround($16 * $5_1) + HEAPF32[$4_1 >> 2];
   HEAPF32[$0_1 + 8 >> 2] = Math_fround($17 * $7_1) + HEAPF32[$0_1 + 8 >> 2];
   HEAPF32[$0_1 + 4 >> 2] = Math_fround($17 * $8_1) + HEAPF32[$0_1 + 4 >> 2];
   HEAPF32[$0_1 >> 2] = Math_fround($17 * $5_1) + HEAPF32[$0_1 >> 2];
  }
 }
 
 function __wasm_memory_size() {
  return buffer.byteLength >> 16;
 }
 
 function __wasm_memory_grow(pagesToAdd) {
  pagesToAdd = pagesToAdd | 0;
  var oldPages = __wasm_memory_size() | 0;
  var newPages = oldPages + pagesToAdd | 0;
  if ((oldPages <= newPages) && (newPages < 65536)) {
   if (oldPages < newPages) {
    var newBuffer = new ArrayBuffer(newPages << 16);
    var newHEAP8 = new Int8Array(newBuffer);
    newHEAP8.set(HEAP8);
    HEAP8 = new Int8Array(newBuffer);
    HEAP16 = new Int16Array(newBuffer);
    HEAP32 = new Int32Array(newBuffer);
    HEAPU8 = new Uint8Array(newBuffer);
    HEAPU16 = new Uint16Array(newBuffer);
    HEAPU32 = new Uint32Array(newBuffer);
    HEAPF32 = new Float32Array(newBuffer);
    HEAPF64 = new Float64Array(newBuffer);
    buffer = newBuffer;
   }
   return oldPages;
  }
  return -1;
 }
 
 return {
  "memory": Object.create(Object.prototype, {
   "grow": {
    "value": __wasm_memory_grow
   }, 
   "buffer": {
    "get": function () {
     return buffer;
    }
    
   }
  }), 
  "reset": $0, 
  "__heap_base": {
   get value() {
    return global$1;
   }, 
   set value(_global$1) {
    global$1 = _global$1;
   }
  }, 
  "alloc": $1, 
  "mark": $2, 
  "release": $3, 
  "garment": $4, 
  "cloth": $5, 
  "body": $6, 
  "blend": $7, 
  "distance": $8, 
  "layers": $10, 
  "scratch": $11, 
  "step": $12
 };
}

export const make = () => asmFunc({});
