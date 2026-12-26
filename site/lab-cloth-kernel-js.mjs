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
 
 function $4($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1, $8_1, $9_1, $10_1, $11_1, $12_1, $13, $14, $15, $16) {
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
  $13 = $13 | 0;
  $14 = $14 | 0;
  $15 = $15 | 0;
  $16 = $16 | 0;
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
  HEAP32[270] = $13;
  HEAP32[271] = $14;
  HEAP32[272] = $15;
  HEAP32[273] = $16;
 }
 
 function $5($0_1, $1_1, $2_1, $3_1, $4_1, $5_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = Math_fround($1_1);
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  HEAPF32[275] = $1_1;
  HEAPF32[274] = $0_1;
  HEAPF32[276] = $2_1;
  HEAPF32[277] = $3_1;
  HEAPF32[278] = $4_1;
  HEAPF32[279] = $5_1;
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
  HEAP32[281] = $1_1;
  HEAP32[280] = $0_1;
  HEAP32[282] = $2_1;
  HEAP32[283] = $3_1;
  HEAPF32[284] = $4_1;
  HEAPF32[285] = $5_1;
  HEAPF32[286] = $6_1;
  HEAPF32[287] = Math_fround(1.0) / $7_1;
  HEAPF32[288] = Math_fround(1.0) / $8_1;
  HEAPF32[289] = Math_fround(1.0) / $9_1;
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
  var $4_1 = 0, $5_1 = Math_fround(0), $6_1 = Math_fround(0), $7_1 = Math_fround(0), $8_1 = 0, $9_1 = 0, $10_1 = 0, $11_1 = Math_fround(0), $12_1 = 0, $13 = 0, $14 = Math_fround(0), $15 = Math_fround(0), $16 = Math_fround(0), $17 = Math_fround(0), $18 = Math_fround(0), $19 = Math_fround(0), $20 = Math_fround(0), $21 = Math_fround(0);
  $5_1 = Math_fround(9.0);
  $17 = HEAPF32[287];
  $6_1 = Math_fround(Math_fround($0_1 - HEAPF32[284]) * $17);
  block : {
   if (!($6_1 >= Math_fround(0.0))) {
    break block
   }
   $18 = HEAPF32[288];
   $1_1 = Math_fround(Math_fround($1_1 - HEAPF32[285]) * $18);
   if (!($1_1 >= Math_fround(0.0))) {
    break block
   }
   $19 = HEAPF32[289];
   $7_1 = Math_fround(Math_fround($2_1 - HEAPF32[286]) * $19);
   if (!($7_1 >= Math_fround(0.0))) {
    break block
   }
   $10_1 = HEAP32[281];
   if (!($6_1 < Math_fround($10_1 - 1 | 0))) {
    break block
   }
   $12_1 = HEAP32[282];
   if (!($1_1 < Math_fround($12_1 - 1 | 0))) {
    break block
   }
   if (!($7_1 < Math_fround(HEAP32[283] - 1 | 0))) {
    break block
   }
   $8_1 = HEAP32[280];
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
    $13 = ~~$7_1
   } else {
    $13 = -2147483648
   }
   $4_1 = $4_1 + (Math_imul($8_1 + Math_imul($13, $12_1) | 0, $10_1) << 2) | 0;
   $0_1 = HEAPF32[$4_1 >> 2];
   $5_1 = Math_fround($6_1 - Math_fround($9_1 | 0));
   $14 = Math_fround(HEAPF32[$4_1 + 4 >> 2] - $0_1);
   $2_1 = Math_fround($0_1 + Math_fround($5_1 * $14));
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
   $7_1 = Math_fround($7_1 - Math_fround($13 | 0));
   block4 : {
    if (!$3_1) {
     $2_1 = Math_fround($0_1 - $16);
     break block4;
    }
    $2_1 = Math_fround($0_1 - $16);
    HEAPF32[$3_1 + 8 >> 2] = $19 * $2_1;
    HEAPF32[$3_1 + 4 >> 2] = $18 * Math_fround($15 + Math_fround($7_1 * Math_fround($5_1 - $15)));
    $0_1 = Math_fround($14 + Math_fround($11_1 * Math_fround($1_1 - $14)));
    HEAPF32[$3_1 >> 2] = $17 * Math_fround($0_1 + Math_fround($7_1 * Math_fround(Math_fround($6_1 + Math_fround($11_1 * Math_fround($20 - $6_1))) - $0_1)));
   }
   $5_1 = Math_fround($16 + Math_fround($7_1 * $2_1));
  }
  return $5_1;
 }
 
 function $10($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1, $8_1, $9_1, $10_1, $11_1) {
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
  HEAP32[308] = 0;
 }
 
 function $11($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = $1_1 | 0;
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  $6_1 = Math_fround($6_1);
  $7_1 = Math_fround($7_1);
  var $8_1 = 0, $9_1 = 0, $10_1 = Math_fround(0), $11_1 = 0, $12_1 = 0, $13 = 0, $14 = Math_fround(0), $15 = 0, $16 = Math_fround(0), $17 = 0, $18 = 0, $19 = 0, $20 = Math_fround(0), $21 = Math_fround(0), $22 = Math_fround(0), $23 = Math_fround(0), $24 = 0, $25 = 0, $26 = Math_fround(0), $27 = 0, $28 = 0, $29 = 0, $30 = Math_fround(0), $31 = 0, $32 = Math_fround(0), $33 = 0, $34 = Math_fround(0), $35 = 0, $36 = 0, $37 = 0, $38 = Math_fround(0), $39 = Math_fround(0), $40 = 0, $41 = 0, $42 = Math_fround(0), $43 = 0, $44 = Math_fround(0), $45 = 0, $46 = 0, $47 = 0, $48 = Math_fround(0), $49 = Math_fround(0), $50 = Math_fround(0), $51 = 0, $52 = Math_fround(0), $53 = 0, $54 = Math_fround(0), $55 = Math_fround(0), $56 = Math_fround(0), $57 = 0, $58 = 0, $59 = Math_fround(0), $60 = 0, $61 = Math_fround(0), $62 = 0, $63 = 0, $64 = Math_fround(0), $65 = 0, $66 = 0, $67 = Math_fround(0), $68 = Math_fround(0), $69 = Math_fround(0), $70 = Math_fround(0), $71 = Math_fround(0), $72 = Math_fround(0), $73 = Math_fround(0), $74 = Math_fround(0), $75 = Math_fround(0), $76 = Math_fround(0), $77 = 0, $78 = 0, $79 = 0, $80 = 0, $81 = Math_fround(0), $82 = Math_fround(0), $83 = Math_fround(0), $84 = Math_fround(0), $85 = Math_fround(0), $86 = Math_fround(0);
  $65 = global$0 - 16 | 0;
  global$0 = $65;
  $24 = HEAP32[257];
  block : {
   if (($24 | 0) <= 0) {
    break block
   }
   $11_1 = $24 & 7;
   $9_1 = HEAP32[272];
   if ($24 >>> 0 >= 8) {
    $17 = $24 & 2147483640;
    $8_1 = $9_1;
    while (1) {
     HEAP32[$8_1 >> 2] = 0;
     HEAP32[$8_1 + 4 >> 2] = 0;
     $13 = $8_1 + 24 | 0;
     HEAP32[$13 >> 2] = 0;
     HEAP32[$13 + 4 >> 2] = 0;
     $13 = $8_1 + 16 | 0;
     HEAP32[$13 >> 2] = 0;
     HEAP32[$13 + 4 >> 2] = 0;
     $13 = $8_1 + 8 | 0;
     HEAP32[$13 >> 2] = 0;
     HEAP32[$13 + 4 >> 2] = 0;
     $8_1 = $8_1 + 32 | 0;
     $15 = $15 + 8 | 0;
     if (($17 | 0) != ($15 | 0)) {
      continue
     }
     break;
    };
   }
   if (!$11_1) {
    break block
   }
   $8_1 = $9_1 + ($15 << 2) | 0;
   while (1) {
    HEAP32[$8_1 >> 2] = 0;
    $8_1 = $8_1 + 4 | 0;
    $11_1 = $11_1 - 1 | 0;
    if ($11_1) {
     continue
    }
    break;
   };
  }
  $42 = Math_fround($1_1 | 0);
  $35 = HEAP32[258];
  block1 : {
   if (($35 | 0) <= 0) {
    break block1
   }
   $11_1 = $35 & 7;
   $15 = 0;
   $9_1 = HEAP32[273];
   if ($35 >>> 0 >= 8) {
    $17 = $35 & 2147483640;
    $8_1 = $9_1;
    while (1) {
     HEAP32[$8_1 >> 2] = 0;
     HEAP32[$8_1 + 4 >> 2] = 0;
     $13 = $8_1 + 24 | 0;
     HEAP32[$13 >> 2] = 0;
     HEAP32[$13 + 4 >> 2] = 0;
     $13 = $8_1 + 16 | 0;
     HEAP32[$13 >> 2] = 0;
     HEAP32[$13 + 4 >> 2] = 0;
     $13 = $8_1 + 8 | 0;
     HEAP32[$13 >> 2] = 0;
     HEAP32[$13 + 4 >> 2] = 0;
     $8_1 = $8_1 + 32 | 0;
     $15 = $15 + 8 | 0;
     if (($17 | 0) != ($15 | 0)) {
      continue
     }
     break;
    };
   }
   if (!$11_1) {
    break block1
   }
   $8_1 = $9_1 + ($15 << 2) | 0;
   while (1) {
    HEAP32[$8_1 >> 2] = 0;
    $8_1 = $8_1 + 4 | 0;
    $11_1 = $11_1 - 1 | 0;
    if ($11_1) {
     continue
    }
    break;
   };
  }
  $54 = Math_fround($0_1 / $42);
  HEAP32[308] = 0;
  $23 = HEAPF32[296];
  block2 : {
   if ($23 <= Math_fround(0.0)) {
    break block2
   }
   $0_1 = Math_fround(Math_fround(Math_fround($0_1 * $6_1) * Math_fround(.25)) + $23);
   $42 = Math_fround($23 * Math_fround(2.200000047683716));
   $17 = $0_1 < $42;
   $9_1 = 0;
   $18 = HEAP32[301];
   $27 = HEAP32[300];
   block3 : {
    if (($27 | 0) < 0) {
     break block3
    }
    $8_1 = $27 + 1 | 0;
    $11_1 = $8_1 & 7;
    if ($27 >>> 0 >= 7) {
     $13 = $8_1 & -8;
     $8_1 = $18;
     while (1) {
      HEAP32[$8_1 >> 2] = 0;
      HEAP32[$8_1 + 4 >> 2] = 0;
      $15 = $8_1 + 24 | 0;
      HEAP32[$15 >> 2] = 0;
      HEAP32[$15 + 4 >> 2] = 0;
      $15 = $8_1 + 16 | 0;
      HEAP32[$15 >> 2] = 0;
      HEAP32[$15 + 4 >> 2] = 0;
      $15 = $8_1 + 8 | 0;
      HEAP32[$15 >> 2] = 0;
      HEAP32[$15 + 4 >> 2] = 0;
      $8_1 = $8_1 + 32 | 0;
      $9_1 = $9_1 + 8 | 0;
      if (($13 | 0) != ($9_1 | 0)) {
       continue
      }
      break;
     };
    }
    if (!$11_1) {
     break block3
    }
    $8_1 = $18 + ($9_1 << 2) | 0;
    while (1) {
     HEAP32[$8_1 >> 2] = 0;
     $8_1 = $8_1 + 4 | 0;
     $11_1 = $11_1 - 1 | 0;
     if ($11_1) {
      continue
     }
     break;
    };
   }
   $42 = $17 ? $0_1 : $42;
   $0_1 = Math_fround(Math_fround(1.0) / $7_1);
   $51 = $18 + ($27 << 2) | 0;
   $40 = HEAP32[302];
   $36 = HEAP32[303];
   $57 = HEAP32[264];
   $31 = HEAP32[260];
   block12 : {
    if (($35 | 0) > 0) {
     $28 = $18 + 16 | 0;
     $43 = $27 & 2147483644;
     $25 = $27 & 3;
     $12_1 = 1;
     while (1) {
      $29 = 0;
      while (1) {
       $8_1 = $57 + Math_imul($29, 12) | 0;
       $9_1 = $31 + Math_imul(HEAP32[$8_1 >> 2], 12) | 0;
       $7_1 = HEAPF32[$9_1 + 8 >> 2];
       $17 = $31 + Math_imul(HEAP32[$8_1 + 4 >> 2], 12) | 0;
       $10_1 = HEAPF32[$17 + 8 >> 2];
       $19 = $31 + Math_imul(HEAP32[$8_1 + 8 >> 2], 12) | 0;
       $14 = HEAPF32[$19 + 8 >> 2];
       $16 = $10_1 < $14 ? $10_1 : $14;
       $16 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $16 ? $7_1 : $16) - $42))));
       block4 : {
        if (Math_fround(Math_abs($16)) < Math_fround(2147483648.0)) {
         $11_1 = ~~$16;
         break block4;
        }
        $11_1 = -2147483648;
       }
       $10_1 = $10_1 > $14 ? $10_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($42 + ($7_1 > $10_1 ? $7_1 : $10_1)))));
       block5 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $15 = ~~$7_1;
         break block5;
        }
        $15 = -2147483648;
       }
       $7_1 = HEAPF32[$9_1 + 4 >> 2];
       $10_1 = HEAPF32[$17 + 4 >> 2];
       $14 = HEAPF32[$19 + 4 >> 2];
       $16 = $10_1 < $14 ? $10_1 : $14;
       $16 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $16 ? $7_1 : $16) - $42))));
       block6 : {
        if (Math_fround(Math_abs($16)) < Math_fround(2147483648.0)) {
         $13 = ~~$16;
         break block6;
        }
        $13 = -2147483648;
       }
       $10_1 = $10_1 > $14 ? $10_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($42 + ($7_1 > $10_1 ? $7_1 : $10_1)))));
       block7 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $8_1 = ~~$7_1;
         break block7;
        }
        $8_1 = -2147483648;
       }
       $7_1 = HEAPF32[$9_1 >> 2];
       $10_1 = HEAPF32[$17 >> 2];
       $14 = HEAPF32[$19 >> 2];
       $16 = $10_1 < $14 ? $10_1 : $14;
       $16 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $16 ? $7_1 : $16) - $42))));
       block8 : {
        if (Math_fround(Math_abs($16)) < Math_fround(2147483648.0)) {
         $19 = ~~$16;
         break block8;
        }
        $19 = -2147483648;
       }
       $17 = $19 + 6 | 0;
       $10_1 = $10_1 > $14 ? $10_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($42 + ($7_1 > $10_1 ? $7_1 : $10_1)))));
       block9 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $9_1 = ~~$7_1;
         break block9;
        }
        $9_1 = -2147483648;
       }
       $41 = ($9_1 - $19 | 0) > 6 ? $17 : $9_1;
       block10 : {
        if (($19 | 0) > ($41 | 0)) {
         break block10
        }
        $45 = ($8_1 - $13 | 0) > 6 ? $13 + 6 | 0 : $8_1;
        if (($45 | 0) < ($13 | 0)) {
         break block10
        }
        $8_1 = $15 - $11_1 | 0;
        if (($11_1 | 0) > ((($8_1 | 0) > 6 ? $11_1 + 6 | 0 : $15) | 0)) {
         break block10
        }
        block11 : {
         if (!($12_1 & 1)) {
          $9_1 = Math_imul($11_1, 83492791);
          $17 = (($8_1 | 0) >= 6 ? 6 : $8_1) + 1 | 0;
          break block11;
         }
         $33 = $11_1 + 1 | 0;
         $8_1 = ($8_1 | 0) >= 6 ? 6 : $8_1;
         $60 = $33 + $8_1 | 0;
         $46 = Math_imul($11_1, 83492791);
         $47 = $8_1 & 1;
         while (1) {
          $58 = Math_imul($19, 73856093);
          $17 = $13;
          while (1) {
           $37 = $58 ^ Math_imul($17, 19349663);
           $9_1 = $11_1;
           if (!$47) {
            $8_1 = $18 + ((($37 ^ $46) >>> 0) % ($27 >>> 0) << 2) | 0;
            HEAP32[$8_1 >> 2] = HEAP32[$8_1 >> 2] + 1;
            $9_1 = $33;
           }
           if (($11_1 | 0) != ($15 | 0)) {
            $8_1 = Math_imul($9_1, 83492791);
            $9_1 = $60 - $9_1 | 0;
            while (1) {
             $53 = $18 + ((($8_1 ^ $37) >>> 0) % ($27 >>> 0) << 2) | 0;
             HEAP32[$53 >> 2] = HEAP32[$53 >> 2] + 1;
             $53 = $18 + ((($37 ^ $8_1 + 83492791) >>> 0) % ($27 >>> 0) << 2) | 0;
             HEAP32[$53 >> 2] = HEAP32[$53 >> 2] + 1;
             $8_1 = $8_1 + 166985582 | 0;
             $9_1 = $9_1 - 2 | 0;
             if ($9_1) {
              continue
             }
             break;
            };
           }
           $8_1 = ($17 | 0) != ($45 | 0);
           $17 = $17 + 1 | 0;
           if ($8_1) {
            continue
           }
           break;
          };
          $8_1 = ($19 | 0) == ($41 | 0);
          $19 = $19 + 1 | 0;
          if (!$8_1) {
           continue
          }
          break;
         };
         break block10;
        }
        while (1) {
         $37 = Math_imul($19, 73856093);
         $15 = $13;
         while (1) {
          $60 = $37 ^ Math_imul($15, 19349663);
          $8_1 = $9_1;
          $11_1 = $17;
          while (1) {
           $46 = $18 + ((($8_1 ^ $60) >>> 0) % ($27 >>> 0) << 2) | 0;
           $47 = HEAP32[$46 >> 2];
           $33 = $47 - 1 | 0;
           HEAP32[$46 >> 2] = $33;
           if (($36 | 0) >= ($47 | 0)) {
            HEAP32[$40 + ($33 << 2) >> 2] = $29
           }
           $8_1 = $8_1 + 83492791 | 0;
           $11_1 = $11_1 - 1 | 0;
           if ($11_1) {
            continue
           }
           break;
          };
          $8_1 = ($15 | 0) != ($45 | 0);
          $15 = $15 + 1 | 0;
          if ($8_1) {
           continue
          }
          break;
         };
         $8_1 = ($19 | 0) == ($41 | 0);
         $19 = $19 + 1 | 0;
         if (!$8_1) {
          continue
         }
         break;
        };
       }
       $29 = $29 + 1 | 0;
       if (($35 | 0) != ($29 | 0)) {
        continue
       }
       break;
      };
      if (!($12_1 & 1)) {
       break block12
      }
      block13 : {
       if (($27 | 0) <= 0) {
        break block13
       }
       $11_1 = HEAP32[$18 >> 2];
       $8_1 = 1;
       if ($27 >>> 0 >= 4) {
        $9_1 = 0;
        $8_1 = $28;
        while (1) {
         $17 = $8_1 - 12 | 0;
         $12_1 = HEAP32[$17 >> 2] + $11_1 | 0;
         HEAP32[$17 >> 2] = $12_1;
         $17 = $8_1 - 8 | 0;
         $12_1 = $12_1 + HEAP32[$17 >> 2] | 0;
         HEAP32[$17 >> 2] = $12_1;
         $17 = $8_1 - 4 | 0;
         $12_1 = $12_1 + HEAP32[$17 >> 2] | 0;
         HEAP32[$17 >> 2] = $12_1;
         $11_1 = $12_1 + HEAP32[$8_1 >> 2] | 0;
         HEAP32[$8_1 >> 2] = $11_1;
         $8_1 = $8_1 + 16 | 0;
         $9_1 = $9_1 + 4 | 0;
         if (($43 | 0) != ($9_1 | 0)) {
          continue
         }
         break;
        };
        $8_1 = $9_1 + 1 | 0;
       }
       if (!$25) {
        break block13
       }
       $8_1 = $18 + ($8_1 << 2) | 0;
       $9_1 = $25;
       while (1) {
        $11_1 = HEAP32[$8_1 >> 2] + $11_1 | 0;
        HEAP32[$8_1 >> 2] = $11_1;
        $8_1 = $8_1 + 4 | 0;
        $9_1 = $9_1 - 1 | 0;
        if ($9_1) {
         continue
        }
        break;
       };
      }
      $12_1 = 0;
      if (($36 | 0) >= HEAP32[$51 >> 2]) {
       continue
      }
      break;
     };
     break block2;
    }
    if (($27 | 0) > 0) {
     $9_1 = $27 & 3;
     $11_1 = HEAP32[$18 >> 2];
     $8_1 = 1;
     if ($27 >>> 0 >= 4) {
      $8_1 = $18 + 16 | 0;
      $17 = $27 & 2147483644;
      $13 = 0;
      while (1) {
       $37 = $11_1;
       $11_1 = $8_1 - 12 | 0;
       $12_1 = $37 + HEAP32[$11_1 >> 2] | 0;
       HEAP32[$11_1 >> 2] = $12_1;
       $11_1 = $8_1 - 8 | 0;
       $12_1 = $12_1 + HEAP32[$11_1 >> 2] | 0;
       HEAP32[$11_1 >> 2] = $12_1;
       $11_1 = $8_1 - 4 | 0;
       $12_1 = $12_1 + HEAP32[$11_1 >> 2] | 0;
       HEAP32[$11_1 >> 2] = $12_1;
       $11_1 = $12_1 + HEAP32[$8_1 >> 2] | 0;
       HEAP32[$8_1 >> 2] = $11_1;
       $8_1 = $8_1 + 16 | 0;
       $13 = $13 + 4 | 0;
       if (($17 | 0) != ($13 | 0)) {
        continue
       }
       break;
      };
      $8_1 = $13 + 1 | 0;
     }
     if ($9_1) {
      $8_1 = $18 + ($8_1 << 2) | 0;
      while (1) {
       $11_1 = HEAP32[$8_1 >> 2] + $11_1 | 0;
       HEAP32[$8_1 >> 2] = $11_1;
       $8_1 = $8_1 + 4 | 0;
       $9_1 = $9_1 - 1 | 0;
       if ($9_1) {
        continue
       }
       break;
      };
     }
     $12_1 = 0;
     if (($36 | 0) >= HEAP32[$51 >> 2]) {
      break block12
     }
     break block2;
    }
    if (($36 | 0) < HEAP32[$51 >> 2]) {
     break block2
    }
   }
   $12_1 = 0;
   if (($24 | 0) <= 0) {
    break block2
   }
   $19 = HEAP32[297];
   if (($19 | 0) <= 0) {
    break block2
   }
   $37 = HEAP32[299];
   $41 = HEAP32[298];
   $45 = HEAP32[280];
   $43 = HEAP32[305];
   $60 = HEAP32[304];
   $46 = HEAP32[307];
   $47 = HEAP32[306];
   $15 = 0;
   while (1) {
    $9_1 = $15 << 2;
    $58 = $9_1 + $47 | 0;
    block14 : {
     if (HEAP32[$58 >> 2] < 0) {
      break block14
     }
     $8_1 = $31 + Math_imul($15, 12) | 0;
     $49 = HEAPF32[$8_1 + 8 >> 2];
     $44 = HEAPF32[$8_1 + 4 >> 2];
     $52 = HEAPF32[$8_1 >> 2];
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $52)));
     block15 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $8_1 = ~~$7_1;
       break block15;
      }
      $8_1 = -2147483648;
     }
     $13 = Math_imul($8_1, 73856093);
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $44)));
     block16 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $8_1 = ~~$7_1;
       break block16;
      }
      $8_1 = -2147483648;
     }
     $13 = $13 ^ Math_imul($8_1, 19349663);
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $49)));
     block17 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $8_1 = ~~$7_1;
       break block17;
      }
      $8_1 = -2147483648;
     }
     $17 = ((($13 ^ Math_imul($8_1, 83492791)) >>> 0) % ($27 >>> 0) << 2) + $18 | 0;
     $8_1 = HEAP32[$17 >> 2];
     $53 = $17 + 4 | 0;
     $29 = HEAP32[$53 >> 2];
     if (($8_1 | 0) >= ($29 | 0)) {
      break block14
     }
     if (($12_1 | 0) >= ($19 | 0)) {
      break block14
     }
     $25 = $9_1 + $60 | 0;
     $9_1 = $12_1;
     while (1) {
      $17 = HEAP32[$40 + ($8_1 << 2) >> 2];
      $28 = HEAP32[$46 + ($17 << 2) >> 2];
      $33 = HEAP32[$58 >> 2];
      block18 : {
       if (($28 | 0) == ($33 | 0)) {
        break block18
       }
       $17 = $57 + Math_imul($17, 12) | 0;
       $35 = HEAP32[$17 + 4 >> 2];
       $13 = $31 + Math_imul($35, 12) | 0;
       $36 = HEAP32[$17 >> 2];
       $11_1 = $31 + Math_imul($36, 12) | 0;
       $14 = HEAPF32[$11_1 >> 2];
       $21 = Math_fround(HEAPF32[$13 >> 2] - $14);
       $51 = HEAP32[$17 + 8 >> 2];
       $17 = $31 + Math_imul($51, 12) | 0;
       $26 = HEAPF32[$11_1 + 4 >> 2];
       $30 = Math_fround(HEAPF32[$17 + 4 >> 2] - $26);
       $34 = Math_fround(HEAPF32[$13 + 4 >> 2] - $26);
       $55 = Math_fround(HEAPF32[$17 >> 2] - $14);
       $10_1 = Math_fround(Math_fround($21 * $30) - Math_fround($34 * $55));
       $7_1 = HEAPF32[$11_1 + 8 >> 2];
       $38 = Math_fround(HEAPF32[$17 + 8 >> 2] - $7_1);
       $39 = Math_fround(HEAPF32[$13 + 8 >> 2] - $7_1);
       $16 = Math_fround(Math_fround($34 * $38) - Math_fround($39 * $30));
       $20 = Math_fround(Math_fround($39 * $55) - Math_fround($21 * $38));
       $59 = Math_fround(Math_fround($10_1 * $10_1) + Math_fround(Math_fround($16 * $16) + Math_fround($20 * $20)));
       if ($59 < Math_fround(1.0000000168623835e-16)) {
        break block18
       }
       $7_1 = Math_fround($49 - $7_1);
       $22 = Math_fround($52 - $14);
       $26 = Math_fround($44 - $26);
       $61 = Math_fround(Math_fround(Math_fround($7_1 * $10_1) + Math_fround(Math_fround($22 * $16) + Math_fround($26 * $20))) / Math_fround(Math_sqrt($59)));
       $14 = Math_fround(Math_abs($61));
       if ($42 < $14) {
        break block18
       }
       $21 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($26 * $21) - Math_fround($22 * $34)) * $10_1) + Math_fround(Math_fround(Math_fround(Math_fround($7_1 * $34) - Math_fround($26 * $39)) * $16) + Math_fround(Math_fround(Math_fround($22 * $39) - Math_fround($7_1 * $21)) * $20))) / $59);
       if ($21 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $22 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($22 * $30) - Math_fround($26 * $55)) * $10_1) + Math_fround(Math_fround(Math_fround(Math_fround($26 * $38) - Math_fround($7_1 * $30)) * $16) + Math_fround(Math_fround(Math_fround($7_1 * $55) - Math_fround($22 * $38)) * $20))) / $59);
       if ($22 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $26 = Math_fround(Math_fround(Math_fround(1.0) - $22) - $21);
       if ($26 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $17 = HEAP32[$25 >> 2];
       $66 = HEAP32[$25 + 4 >> 2];
       if (($17 | 0) < ($66 | 0)) {
        $13 = $17 + 1 | 0;
        $11_1 = $43 + ($17 << 2) | 0;
        $17 = 0;
        while (1) {
         block19 : {
          $62 = $17;
          $17 = HEAP32[$11_1 >> 2];
          $63 = ($17 | 0) == ($51 | 0) | (($17 | 0) == ($36 | 0) | ($17 | 0) == ($35 | 0));
          $17 = $63 ? 1 : $62;
          if ($63) {
           break block19
          }
          $11_1 = $11_1 + 4 | 0;
          $63 = ($13 | 0) < ($66 | 0);
          $13 = $13 + 1 | 0;
          if ($63) {
           continue
          }
         }
         break;
        };
        if ($17) {
         break block18
        }
       }
       $7_1 = $61 >= Math_fround(0.0) ? Math_fround(1.0) : Math_fround(-1.0);
       block20 : {
        if (($28 ^ $33) >>> 0 < 16) {
         break block20
        }
        if (!$45) {
         break block20
        }
        if (!($9($52, $44, $49, $65 + 4 | 0) < Math_fround(1.0))) {
         break block20
        }
        $10_1 = ($28 | 0) < ($33 | 0) ^ Math_fround(Math_fround(Math_fround($16 * HEAPF32[$65 + 4 >> 2]) + Math_fround($20 * HEAPF32[$65 + 8 >> 2])) + Math_fround($10_1 * HEAPF32[$65 + 12 >> 2])) > Math_fround(0.0) ? Math_fround(-1.0) : Math_fround(1.0);
        $12_1 = $10_1 != $7_1;
        $7_1 = $12_1 ? $10_1 : $7_1;
        $14 = $12_1 ? Math_fround(-$14) : $14;
       }
       $12_1 = $41 + ($9_1 << 4) | 0;
       HEAP32[$12_1 >> 2] = $15;
       HEAP32[$12_1 + 4 >> 2] = $36;
       HEAP32[$12_1 + 8 >> 2] = $35;
       HEAP32[$12_1 + 12 >> 2] = $51;
       $12_1 = $9_1 + 1 | 0;
       HEAP32[308] = $12_1;
       $9_1 = $37 + Math_imul($9_1, 20) | 0;
       HEAPF32[$9_1 >> 2] = $26;
       $10_1 = Math_fround($14 + Math_fround(7.999999797903001e-04));
       HEAPF32[$9_1 + 16 >> 2] = $10_1 < $23 ? $10_1 : $23;
       HEAPF32[$9_1 + 12 >> 2] = $7_1;
       HEAPF32[$9_1 + 8 >> 2] = $21;
       HEAPF32[$9_1 + 4 >> 2] = $22;
       $29 = HEAP32[$53 >> 2];
       $9_1 = $12_1;
      }
      $8_1 = $8_1 + 1 | 0;
      if (($29 | 0) <= ($8_1 | 0)) {
       break block14
      }
      if (($9_1 | 0) < ($19 | 0)) {
       continue
      }
      break;
     };
    }
    $15 = $15 + 1 | 0;
    if (($24 | 0) <= ($15 | 0)) {
     break block2
    }
    if (($12_1 | 0) < ($19 | 0)) {
     continue
    }
    break;
   };
  }
  $59 = Math_fround(Math_fround(1.0) / $54);
  block21 : {
   if (($1_1 | 0) <= 0) {
    $33 = HEAP32[318];
    $61 = Math_fround(0.0);
    $55 = Math_fround(0.0);
    break block21;
   }
   $42 = Math_fround($54 * $6_1);
   $67 = Math_fround(Math_fround(1.0) / Math_fround($54 * $54));
   $60 = $1_1 - 1 | 0;
   $81 = Math_fround($2_1 * Math_fround(.800000011920929));
   $82 = Math_fround($54 * $3_1);
   $73 = Math_fround($59 * Math_fround(Math_fround(1.0) / Math_fround(Math_fround($54 * $4_1) + Math_fround(1.0))));
   $83 = Math_fround($73 * Math_fround(.8500000238418579));
   $55 = Math_fround(0.0);
   $61 = Math_fround(0.0);
   $51 = 0;
   while (1) {
    if (($24 | 0) > 0) {
     $8_1 = 0;
     $28 = HEAP32[268];
     $13 = HEAP32[269];
     $9_1 = HEAP32[263];
     $33 = HEAP32[262];
     $27 = HEAP32[261];
     $31 = HEAP32[260];
     while (1) {
      $18 = $8_1 + $27 | 0;
      $17 = $8_1 + $31 | 0;
      HEAPF32[$18 >> 2] = HEAPF32[$17 >> 2];
      $19 = $18 + 4 | 0;
      $11_1 = $17 + 4 | 0;
      HEAPF32[$19 >> 2] = HEAPF32[$11_1 >> 2];
      $29 = $18 + 8 | 0;
      $15 = $17 + 8 | 0;
      HEAPF32[$29 >> 2] = HEAPF32[$15 >> 2];
      $12_1 = $8_1 + $33 | 0;
      block22 : {
       if (HEAPF32[$9_1 >> 2] <= Math_fround(0.0)) {
        HEAP32[$12_1 >> 2] = 0;
        HEAP32[$12_1 + 8 >> 2] = 0;
        HEAP32[$12_1 + 4 >> 2] = 0;
        break block22;
       }
       $25 = $12_1 + 8 | 0;
       HEAPF32[$25 >> 2] = HEAPF32[$25 >> 2] - $82;
       $0_1 = Math_fround(HEAPF32[$17 >> 2] + Math_fround($54 * HEAPF32[$12_1 >> 2]));
       HEAPF32[$17 >> 2] = $0_1;
       HEAPF32[$11_1 >> 2] = HEAPF32[$11_1 >> 2] + Math_fround($54 * HEAPF32[$12_1 + 4 >> 2]);
       HEAPF32[$15 >> 2] = HEAPF32[$15 >> 2] + Math_fround($54 * HEAPF32[$25 >> 2]);
       $3_1 = Math_fround($54 * HEAPF32[$13 >> 2]);
       if (!($3_1 > Math_fround(0.0))) {
        break block22
       }
       $4_1 = $0_1;
       $3_1 = $3_1 > Math_fround(.8999999761581421) ? Math_fround(.8999999761581421) : $3_1;
       $12_1 = $8_1 + $28 | 0;
       $0_1 = Math_fround($3_1 * Math_fround(HEAPF32[$12_1 >> 2] - $0_1));
       HEAPF32[$17 >> 2] = $4_1 + $0_1;
       HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + $0_1;
       $4_1 = HEAPF32[$11_1 >> 2];
       $0_1 = Math_fround($3_1 * Math_fround(HEAPF32[$12_1 + 4 >> 2] - $4_1));
       HEAPF32[$11_1 >> 2] = $4_1 + $0_1;
       HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + $0_1;
       $0_1 = $3_1;
       $3_1 = HEAPF32[$15 >> 2];
       $0_1 = Math_fround($0_1 * Math_fround(HEAPF32[$12_1 + 8 >> 2] - $3_1));
       HEAPF32[$15 >> 2] = $3_1 + $0_1;
       HEAPF32[$29 >> 2] = HEAPF32[$29 >> 2] + $0_1;
      }
      $8_1 = $8_1 + 12 | 0;
      $9_1 = $9_1 + 4 | 0;
      $13 = $13 + 4 | 0;
      $24 = $24 - 1 | 0;
      if ($24) {
       continue
      }
      break;
     };
    }
    $17 = HEAP32[258];
    $29 = ($17 | 0) <= 0;
    if (!$29) {
     $84 = HEAPF32[276];
     $74 = HEAPF32[277];
     $75 = HEAPF32[278];
     $76 = HEAPF32[279];
     $85 = HEAPF32[274];
     $86 = HEAPF32[275];
     $18 = HEAP32[260];
     $15 = HEAP32[263];
     $11_1 = HEAP32[265];
     $8_1 = HEAP32[264];
     $13 = $17;
     while (1) {
      $12_1 = HEAP32[$8_1 >> 2];
      $56 = HEAPF32[$15 + ($12_1 << 2) >> 2];
      $9_1 = HEAP32[$8_1 + 4 >> 2];
      $64 = HEAPF32[$15 + ($9_1 << 2) >> 2];
      $19 = HEAP32[$8_1 + 8 >> 2];
      $48 = HEAPF32[$15 + ($19 << 2) >> 2];
      block23 : {
       if (Math_fround(Math_fround($56 + $64) + $48) <= Math_fround(0.0)) {
        break block23
       }
       $0_1 = HEAPF32[$11_1 + 20 >> 2];
       if ($0_1 <= Math_fround(0.0)) {
        break block23
       }
       $68 = Math_fround($0_1 * HEAPF32[$11_1 + 16 >> 2]);
       $0_1 = HEAPF32[$11_1 >> 2];
       $25 = $11_1 + 4 | 0;
       $7_1 = HEAPF32[$25 >> 2];
       $10_1 = Math_fround($0_1 + $7_1);
       $9_1 = $18 + Math_imul($9_1, 12) | 0;
       $6_1 = HEAPF32[$9_1 >> 2];
       $24 = $18 + Math_imul($12_1, 12) | 0;
       $20 = HEAPF32[$24 >> 2];
       $12_1 = $18 + Math_imul($19, 12) | 0;
       $38 = HEAPF32[$12_1 >> 2];
       $16 = Math_fround(Math_fround(Math_fround($0_1 * $6_1) - Math_fround($10_1 * $20)) + Math_fround($7_1 * $38));
       $4_1 = HEAPF32[$9_1 + 4 >> 2];
       $23 = HEAPF32[$24 + 4 >> 2];
       $39 = HEAPF32[$12_1 + 4 >> 2];
       $26 = Math_fround(Math_fround(Math_fround($0_1 * $4_1) - Math_fround($10_1 * $23)) + Math_fround($7_1 * $39));
       $50 = HEAPF32[$9_1 + 8 >> 2];
       $22 = HEAPF32[$24 + 8 >> 2];
       $3_1 = HEAPF32[$12_1 + 8 >> 2];
       $21 = Math_fround(Math_fround(Math_fround($0_1 * $50) - Math_fround($10_1 * $22)) + Math_fround($7_1 * $3_1));
       $30 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($16 * $16) + Math_fround($26 * $26)) + Math_fround($21 * $21))));
       block24 : {
        if ($30 < Math_fround(9.999999974752427e-07)) {
         break block24
        }
        $32 = $7_1;
        $7_1 = Math_fround($48 * $7_1);
        $14 = $0_1;
        $0_1 = Math_fround($64 * $0_1);
        $34 = $10_1;
        $10_1 = Math_fround($56 * Math_fround(-$10_1));
        $14 = Math_fround(Math_fround($32 * $7_1) + Math_fround(Math_fround($14 * $0_1) - Math_fround($34 * $10_1)));
        if ($14 <= Math_fround(0.0)) {
         break block24
        }
        $3_1 = Math_fround($30 + Math_fround(-1.0));
        $4_1 = Math_fround(Math_fround($14 * $3_1) / Math_fround($14 + Math_fround($67 / Math_fround(Math_fround($68 * $85) * ($3_1 < Math_fround(0.0) ? $76 : Math_fround(1.0))))));
        $3_1 = Math_fround(Math_fround(-(Math_fround($3_1 - $4_1) > $74 ? Math_fround($3_1 - $74) : $4_1)) / Math_fround($14 * $30));
        $4_1 = Math_fround($21 * $3_1);
        HEAPF32[$24 + 8 >> 2] = $22 + Math_fround($10_1 * $4_1);
        $6_1 = Math_fround($26 * $3_1);
        HEAPF32[$24 + 4 >> 2] = $23 + Math_fround($10_1 * $6_1);
        $22 = $10_1;
        $10_1 = Math_fround($16 * $3_1);
        HEAPF32[$24 >> 2] = $20 + Math_fround($22 * $10_1);
        HEAPF32[$9_1 + 8 >> 2] = Math_fround($0_1 * $4_1) + HEAPF32[$9_1 + 8 >> 2];
        HEAPF32[$9_1 + 4 >> 2] = Math_fround($0_1 * $6_1) + HEAPF32[$9_1 + 4 >> 2];
        HEAPF32[$9_1 >> 2] = Math_fround($0_1 * $10_1) + HEAPF32[$9_1 >> 2];
        $3_1 = Math_fround(Math_fround($7_1 * $4_1) + HEAPF32[$12_1 + 8 >> 2]);
        HEAPF32[$12_1 + 8 >> 2] = $3_1;
        $39 = Math_fround(Math_fround($7_1 * $6_1) + HEAPF32[$12_1 + 4 >> 2]);
        HEAPF32[$12_1 + 4 >> 2] = $39;
        $38 = Math_fround(Math_fround($7_1 * $10_1) + HEAPF32[$12_1 >> 2]);
        HEAPF32[$12_1 >> 2] = $38;
        $50 = HEAPF32[$9_1 + 8 >> 2];
        $22 = HEAPF32[$24 + 8 >> 2];
        $4_1 = HEAPF32[$9_1 + 4 >> 2];
        $23 = HEAPF32[$24 + 4 >> 2];
        $6_1 = HEAPF32[$9_1 >> 2];
        $20 = HEAPF32[$24 >> 2];
       }
       $19 = $11_1 + 8 | 0;
       $10_1 = HEAPF32[$19 >> 2];
       $28 = $11_1 + 12 | 0;
       $0_1 = HEAPF32[$28 >> 2];
       $16 = Math_fround($10_1 + $0_1);
       $26 = Math_fround(Math_fround($3_1 * $0_1) + Math_fround(Math_fround($50 * $10_1) - Math_fround($22 * $16)));
       $7_1 = Math_fround(Math_fround($38 * $0_1) + Math_fround(Math_fround($6_1 * $10_1) - Math_fround($20 * $16)));
       $14 = Math_fround(Math_fround($39 * $0_1) + Math_fround(Math_fround($4_1 * $10_1) - Math_fround($23 * $16)));
       $69 = Math_fround(Math_sqrt(Math_fround(Math_fround($26 * $26) + Math_fround(Math_fround($7_1 * $7_1) + Math_fround($14 * $14)))));
       block25 : {
        if ($69 < Math_fround(9.999999974752427e-07)) {
         break block25
        }
        $21 = Math_fround($48 * $0_1);
        $30 = Math_fround($64 * $10_1);
        $34 = Math_fround($56 * Math_fround(-$16));
        $32 = Math_fround(Math_fround($0_1 * $21) + Math_fround(Math_fround($10_1 * $30) - Math_fround($16 * $34)));
        if ($32 <= Math_fround(0.0)) {
         break block25
        }
        $0_1 = Math_fround($69 + Math_fround(-1.0));
        $3_1 = Math_fround(Math_fround($32 * $0_1) / Math_fround($32 + Math_fround($67 / Math_fround(Math_fround($68 * $86) * ($0_1 < Math_fround(0.0) ? $76 : Math_fround(1.0))))));
        $0_1 = Math_fround(Math_fround(-(Math_fround($0_1 - $3_1) > $75 ? Math_fround($0_1 - $75) : $3_1)) / Math_fround($32 * $69));
        $3_1 = Math_fround($26 * $0_1);
        HEAPF32[$24 + 8 >> 2] = $22 + Math_fround($34 * $3_1);
        $4_1 = Math_fround($14 * $0_1);
        HEAPF32[$24 + 4 >> 2] = $23 + Math_fround($34 * $4_1);
        $0_1 = Math_fround($7_1 * $0_1);
        HEAPF32[$24 >> 2] = $20 + Math_fround($34 * $0_1);
        HEAPF32[$9_1 + 8 >> 2] = Math_fround($30 * $3_1) + HEAPF32[$9_1 + 8 >> 2];
        HEAPF32[$9_1 + 4 >> 2] = Math_fround($30 * $4_1) + HEAPF32[$9_1 + 4 >> 2];
        HEAPF32[$9_1 >> 2] = Math_fround($30 * $0_1) + HEAPF32[$9_1 >> 2];
        $3_1 = Math_fround(Math_fround($21 * $3_1) + HEAPF32[$12_1 + 8 >> 2]);
        HEAPF32[$12_1 + 8 >> 2] = $3_1;
        $39 = Math_fround(Math_fround($21 * $4_1) + HEAPF32[$12_1 + 4 >> 2]);
        HEAPF32[$12_1 + 4 >> 2] = $39;
        $38 = Math_fround(Math_fround($21 * $0_1) + HEAPF32[$12_1 >> 2]);
        HEAPF32[$12_1 >> 2] = $38;
        $10_1 = HEAPF32[$19 >> 2];
        $0_1 = HEAPF32[$28 >> 2];
        $16 = Math_fround($10_1 + $0_1);
        $50 = HEAPF32[$9_1 + 8 >> 2];
        $22 = HEAPF32[$24 + 8 >> 2];
        $26 = Math_fround(Math_fround($3_1 * $0_1) + Math_fround(Math_fround($10_1 * $50) - Math_fround($16 * $22)));
        $4_1 = HEAPF32[$9_1 + 4 >> 2];
        $23 = HEAPF32[$24 + 4 >> 2];
        $14 = Math_fround(Math_fround($39 * $0_1) + Math_fround(Math_fround($10_1 * $4_1) - Math_fround($16 * $23)));
        $6_1 = HEAPF32[$9_1 >> 2];
        $20 = HEAPF32[$24 >> 2];
        $7_1 = Math_fround(Math_fround($38 * $0_1) + Math_fround(Math_fround($10_1 * $6_1) - Math_fround($16 * $20)));
       }
       $21 = HEAPF32[$11_1 >> 2];
       $30 = HEAPF32[$25 >> 2];
       $34 = Math_fround($21 + $30);
       $3_1 = Math_fround(Math_fround($3_1 * $30) + Math_fround(Math_fround($50 * $21) - Math_fround($22 * $34)));
       $50 = Math_fround(Math_fround($26 * $30) + Math_fround($0_1 * $3_1));
       $6_1 = Math_fround(Math_fround($38 * $30) + Math_fround(Math_fround($6_1 * $21) - Math_fround($20 * $34)));
       $38 = Math_fround(Math_fround($7_1 * $30) + Math_fround($0_1 * $6_1));
       $32 = $0_1;
       $0_1 = Math_fround(Math_fround($39 * $30) + Math_fround(Math_fround($4_1 * $21) - Math_fround($23 * $34)));
       $4_1 = Math_fround(Math_fround($14 * $30) + Math_fround($32 * $0_1));
       $16 = Math_fround(-$16);
       $30 = Math_fround(Math_fround($3_1 * $16) - Math_fround($26 * $34));
       $39 = Math_fround(Math_fround($6_1 * $16) - Math_fround($7_1 * $34));
       $16 = Math_fround(Math_fround($0_1 * $16) - Math_fround($14 * $34));
       $34 = Math_fround(Math_fround($26 * $21) + Math_fround($10_1 * $3_1));
       $32 = Math_fround(Math_fround($7_1 * $21) + Math_fround($10_1 * $6_1));
       $10_1 = Math_fround(Math_fround($14 * $21) + Math_fround($10_1 * $0_1));
       $21 = Math_fround(Math_fround($48 * Math_fround(Math_fround($50 * $50) + Math_fround(Math_fround($38 * $38) + Math_fround($4_1 * $4_1)))) + Math_fround(Math_fround($56 * Math_fround(Math_fround($30 * $30) + Math_fround(Math_fround($39 * $39) + Math_fround($16 * $16)))) + Math_fround($64 * Math_fround(Math_fround($34 * $34) + Math_fround(Math_fround($32 * $32) + Math_fround($10_1 * $10_1))))));
       if ($21 <= Math_fround(9.999999960041972e-13)) {
        break block23
       }
       $0_1 = Math_fround(Math_fround(-Math_fround(Math_fround($26 * $3_1) + Math_fround(Math_fround($7_1 * $6_1) + Math_fround($14 * $0_1)))) / Math_fround($21 + Math_fround($67 / Math_fround($68 * $84))));
       $3_1 = Math_fround($56 * $0_1);
       HEAPF32[$24 + 4 >> 2] = $23 + Math_fround($16 * $3_1);
       HEAPF32[$24 + 8 >> 2] = $22 + Math_fround($30 * $3_1);
       HEAPF32[$24 >> 2] = $20 + Math_fround($39 * $3_1);
       $3_1 = Math_fround($64 * $0_1);
       HEAPF32[$9_1 + 4 >> 2] = HEAPF32[$9_1 + 4 >> 2] + Math_fround($10_1 * $3_1);
       HEAPF32[$9_1 + 8 >> 2] = Math_fround($34 * $3_1) + HEAPF32[$9_1 + 8 >> 2];
       HEAPF32[$9_1 >> 2] = HEAPF32[$9_1 >> 2] + Math_fround($32 * $3_1);
       $0_1 = Math_fround($48 * $0_1);
       HEAPF32[$12_1 + 4 >> 2] = Math_fround($4_1 * $0_1) + HEAPF32[$12_1 + 4 >> 2];
       HEAPF32[$12_1 + 8 >> 2] = Math_fround($50 * $0_1) + HEAPF32[$12_1 + 8 >> 2];
       HEAPF32[$12_1 >> 2] = Math_fround($38 * $0_1) + HEAPF32[$12_1 >> 2];
      }
      $11_1 = $11_1 + 24 | 0;
      $8_1 = $8_1 + 12 | 0;
      $13 = $13 - 1 | 0;
      if ($13) {
       continue
      }
      break;
     };
    }
    $24 = HEAP32[259];
    if (($24 | 0) > 0) {
     $15 = HEAP32[263];
     $19 = HEAP32[260];
     $8_1 = HEAP32[267];
     $11_1 = HEAP32[266];
     while (1) {
      $0_1 = HEAPF32[$8_1 >> 2];
      $9_1 = HEAP32[$11_1 >> 2];
      $3_1 = Math_fround($0_1 * HEAPF32[$15 + ($9_1 << 2) >> 2]);
      $4_1 = HEAPF32[$8_1 + 4 >> 2];
      $12_1 = HEAP32[$11_1 + 4 >> 2];
      $6_1 = Math_fround($4_1 * HEAPF32[$15 + ($12_1 << 2) >> 2]);
      $7_1 = HEAPF32[$8_1 + 8 >> 2];
      $13 = HEAP32[$11_1 + 8 >> 2];
      $10_1 = Math_fround($7_1 * HEAPF32[$15 + ($13 << 2) >> 2]);
      $14 = HEAPF32[$8_1 + 12 >> 2];
      $25 = HEAP32[$11_1 + 12 >> 2];
      $16 = Math_fround($14 * HEAPF32[$15 + ($25 << 2) >> 2]);
      $20 = Math_fround(Math_fround(Math_fround(Math_fround($0_1 * $3_1) + Math_fround($4_1 * $6_1)) + Math_fround($7_1 * $10_1)) + Math_fround($14 * $16));
      block26 : {
       if ($20 <= Math_fround(0.0)) {
        break block26
       }
       $23 = HEAPF32[$8_1 + 16 >> 2];
       if ($23 <= Math_fround(0.0)) {
        break block26
       }
       $22 = Math_fround(Math_fround(-1.0) / Math_fround($20 + Math_fround($67 / $23)));
       $18 = $19 + Math_imul($9_1, 12) | 0;
       $23 = HEAPF32[$18 + 8 >> 2];
       $9_1 = $19 + Math_imul($12_1, 12) | 0;
       $12_1 = $19 + Math_imul($13, 12) | 0;
       $13 = $19 + Math_imul($25, 12) | 0;
       $20 = Math_fround($22 * Math_fround(Math_fround(Math_fround(Math_fround($0_1 * $23) + Math_fround($4_1 * HEAPF32[$9_1 + 8 >> 2])) + Math_fround($7_1 * HEAPF32[$12_1 + 8 >> 2])) + Math_fround($14 * HEAPF32[$13 + 8 >> 2])));
       HEAPF32[$18 + 8 >> 2] = $23 + Math_fround($3_1 * $20);
       $26 = HEAPF32[$18 + 4 >> 2];
       $23 = Math_fround($22 * Math_fround(Math_fround(Math_fround(Math_fround($0_1 * $26) + Math_fround($4_1 * HEAPF32[$9_1 + 4 >> 2])) + Math_fround($7_1 * HEAPF32[$12_1 + 4 >> 2])) + Math_fround($14 * HEAPF32[$13 + 4 >> 2])));
       HEAPF32[$18 + 4 >> 2] = $26 + Math_fround($3_1 * $23);
       $32 = $22;
       $22 = HEAPF32[$18 >> 2];
       $0_1 = Math_fround($32 * Math_fround(Math_fround(Math_fround(Math_fround($0_1 * $22) + Math_fround($4_1 * HEAPF32[$9_1 >> 2])) + Math_fround($7_1 * HEAPF32[$12_1 >> 2])) + Math_fround($14 * HEAPF32[$13 >> 2])));
       HEAPF32[$18 >> 2] = $22 + Math_fround($3_1 * $0_1);
       HEAPF32[$9_1 + 8 >> 2] = Math_fround($6_1 * $20) + HEAPF32[$9_1 + 8 >> 2];
       HEAPF32[$9_1 + 4 >> 2] = Math_fround($6_1 * $23) + HEAPF32[$9_1 + 4 >> 2];
       HEAPF32[$9_1 >> 2] = Math_fround($6_1 * $0_1) + HEAPF32[$9_1 >> 2];
       HEAPF32[$12_1 + 8 >> 2] = Math_fround($10_1 * $20) + HEAPF32[$12_1 + 8 >> 2];
       HEAPF32[$12_1 + 4 >> 2] = Math_fround($10_1 * $23) + HEAPF32[$12_1 + 4 >> 2];
       HEAPF32[$12_1 >> 2] = Math_fround($10_1 * $0_1) + HEAPF32[$12_1 >> 2];
       HEAPF32[$13 + 8 >> 2] = Math_fround($16 * $20) + HEAPF32[$13 + 8 >> 2];
       HEAPF32[$13 + 4 >> 2] = Math_fround($16 * $23) + HEAPF32[$13 + 4 >> 2];
       HEAPF32[$13 >> 2] = Math_fround($16 * $0_1) + HEAPF32[$13 >> 2];
      }
      $8_1 = $8_1 + 20 | 0;
      $11_1 = $11_1 + 16 | 0;
      $24 = $24 - 1 | 0;
      if ($24) {
       continue
      }
      break;
     };
    }
    block27 : {
     if ($29) {
      break block27
     }
     $8_1 = $17 + 1 | 0;
     while (1) {
      $12($8_1 - 2 | 0);
      $8_1 = $8_1 - 1 | 0;
      if ($8_1 >>> 0 > 1) {
       continue
      }
      break;
     };
     $17 = HEAP32[258];
     if (($17 | 0) <= 0) {
      break block27
     }
     $8_1 = 0;
     while (1) {
      $12($8_1);
      $8_1 = $8_1 + 1 | 0;
      $17 = HEAP32[258];
      if (($8_1 | 0) < ($17 | 0)) {
       continue
      }
      break;
     };
    }
    $24 = HEAP32[308];
    if (($24 | 0) > 0) {
     $8_1 = HEAP32[261];
     $12_1 = HEAP32[263];
     $9_1 = HEAP32[260];
     $15 = HEAP32[299];
     $11_1 = HEAP32[298];
     while (1) {
      $40 = HEAP32[$11_1 + 8 >> 2];
      $28 = Math_imul($40, 3);
      $57 = $28 << 2;
      $13 = $57 + $9_1 | 0;
      $41 = HEAP32[$11_1 + 4 >> 2];
      $25 = Math_imul($41, 3);
      $45 = $25 << 2;
      $18 = $45 + $9_1 | 0;
      $0_1 = HEAPF32[$18 >> 2];
      $3_1 = Math_fround(HEAPF32[$13 >> 2] - $0_1);
      $43 = HEAP32[$11_1 + 12 >> 2];
      $33 = Math_imul($43, 3);
      $46 = $33 + 1 << 2;
      $35 = $46 + $9_1 | 0;
      $47 = $25 + 1 << 2;
      $19 = $47 + $9_1 | 0;
      $7_1 = HEAPF32[$19 >> 2];
      $10_1 = Math_fround(HEAPF32[$35 >> 2] - $7_1);
      $58 = $28 + 1 << 2;
      $29 = $58 + $9_1 | 0;
      $14 = Math_fround(HEAPF32[$29 >> 2] - $7_1);
      $53 = $33 << 2;
      $36 = $53 + $9_1 | 0;
      $6_1 = Math_fround(HEAPF32[$36 >> 2] - $0_1);
      $16 = Math_fround(Math_fround($3_1 * $10_1) - Math_fround($14 * $6_1));
      $66 = $33 + 2 << 2;
      $37 = $66 + $9_1 | 0;
      $63 = $25 + 2 << 2;
      $25 = $63 + $9_1 | 0;
      $20 = HEAPF32[$25 >> 2];
      $23 = Math_fround(HEAPF32[$37 >> 2] - $20);
      $77 = $28 + 2 << 2;
      $28 = $9_1 + $77 | 0;
      $22 = Math_fround(HEAPF32[$28 >> 2] - $20);
      $4_1 = Math_fround(Math_fround($14 * $23) - Math_fround($22 * $10_1));
      $26 = Math_fround(Math_fround($22 * $6_1) - Math_fround($3_1 * $23));
      $21 = Math_fround(Math_fround($16 * $16) + Math_fround(Math_fround($4_1 * $4_1) + Math_fround($26 * $26)));
      block28 : {
       if ($21 < Math_fround(1.0000000168623835e-16)) {
        break block28
       }
       $21 = Math_fround(HEAPF32[$15 + 12 >> 2] / Math_fround(Math_sqrt($21)));
       $4_1 = Math_fround($4_1 * $21);
       $62 = HEAP32[$11_1 >> 2];
       $31 = Math_imul($62, 3);
       $78 = $31 << 2;
       $33 = $9_1 + $78 | 0;
       $30 = HEAPF32[$33 >> 2];
       $32 = Math_fround($30 - $0_1);
       $0_1 = HEAPF32[$15 + 4 >> 2];
       $32 = Math_fround($32 - Math_fround($0_1 * $3_1));
       $3_1 = HEAPF32[$15 + 8 >> 2];
       $32 = Math_fround($4_1 * Math_fround($32 - Math_fround($3_1 * $6_1)));
       $6_1 = Math_fround($26 * $21);
       $79 = $31 + 1 << 2;
       $27 = $9_1 + $79 | 0;
       $26 = HEAPF32[$27 >> 2];
       $10_1 = Math_fround($32 + Math_fround($6_1 * Math_fround(Math_fround(Math_fround($26 - $7_1) - Math_fround($0_1 * $14)) - Math_fround($3_1 * $10_1))));
       $7_1 = Math_fround($16 * $21);
       $80 = $31 + 2 << 2;
       $31 = $9_1 + $80 | 0;
       $21 = HEAPF32[$31 >> 2];
       $14 = Math_fround($10_1 + Math_fround($7_1 * Math_fround(Math_fround(Math_fround($21 - $20) - Math_fround($0_1 * $22)) - Math_fround($3_1 * $23))));
       $20 = HEAPF32[$15 + 16 >> 2];
       if ($14 >= $20) {
        break block28
       }
       $62 = $12_1 + ($62 << 2) | 0;
       $23 = HEAPF32[$62 >> 2];
       $10_1 = HEAPF32[$15 >> 2];
       $41 = $12_1 + ($41 << 2) | 0;
       $40 = $12_1 + ($40 << 2) | 0;
       $43 = $12_1 + ($43 << 2) | 0;
       $16 = Math_fround(Math_fround(Math_fround($23 + Math_fround($10_1 * Math_fround($10_1 * HEAPF32[$41 >> 2]))) + Math_fround($0_1 * Math_fround($0_1 * HEAPF32[$40 >> 2]))) + Math_fround($3_1 * Math_fround($3_1 * HEAPF32[$43 >> 2])));
       if ($16 <= Math_fround(0.0)) {
        break block28
       }
       $14 = Math_fround(Math_fround(Math_fround($20 - $14) / $16) * Math_fround(.5));
       $20 = Math_fround($23 * $14);
       HEAPF32[$27 >> 2] = $26 + Math_fround($6_1 * $20);
       HEAPF32[$33 >> 2] = $30 + Math_fround($4_1 * $20);
       HEAPF32[$31 >> 2] = $21 + Math_fround($7_1 * $20);
       $20 = Math_fround($14 * Math_fround(HEAPF32[$41 >> 2] * Math_fround(-$10_1)));
       HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + Math_fround($4_1 * $20);
       HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($6_1 * $20);
       HEAPF32[$25 >> 2] = Math_fround($7_1 * $20) + HEAPF32[$25 >> 2];
       $20 = Math_fround($14 * Math_fround(HEAPF32[$40 >> 2] * Math_fround(-$0_1)));
       HEAPF32[$13 >> 2] = HEAPF32[$13 >> 2] + Math_fround($4_1 * $20);
       HEAPF32[$29 >> 2] = HEAPF32[$29 >> 2] + Math_fround($6_1 * $20);
       HEAPF32[$28 >> 2] = Math_fround($7_1 * $20) + HEAPF32[$28 >> 2];
       $14 = Math_fround($14 * Math_fround(HEAPF32[$43 >> 2] * Math_fround(-$3_1)));
       $20 = Math_fround(HEAPF32[$36 >> 2] + Math_fround($4_1 * $14));
       HEAPF32[$36 >> 2] = $20;
       $23 = Math_fround(HEAPF32[$35 >> 2] + Math_fround($6_1 * $14));
       HEAPF32[$35 >> 2] = $23;
       $14 = Math_fround(Math_fround($7_1 * $14) + HEAPF32[$37 >> 2]);
       HEAPF32[$37 >> 2] = $14;
       $22 = HEAPF32[$33 >> 2];
       $20 = Math_fround(Math_fround($22 - HEAPF32[$8_1 + $78 >> 2]) - Math_fround(Math_fround(Math_fround($10_1 * Math_fround(HEAPF32[$18 >> 2] - HEAPF32[$8_1 + $45 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$13 >> 2] - HEAPF32[$8_1 + $57 >> 2]))) + Math_fround($3_1 * Math_fround($20 - HEAPF32[$8_1 + $53 >> 2]))));
       $26 = HEAPF32[$27 >> 2];
       $23 = Math_fround(Math_fround($26 - HEAPF32[$8_1 + $79 >> 2]) - Math_fround(Math_fround(Math_fround($10_1 * Math_fround(HEAPF32[$19 >> 2] - HEAPF32[$8_1 + $47 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$29 >> 2] - HEAPF32[$8_1 + $58 >> 2]))) + Math_fround($3_1 * Math_fround($23 - HEAPF32[$8_1 + $46 >> 2]))));
       $21 = HEAPF32[$31 >> 2];
       $10_1 = Math_fround(Math_fround($21 - HEAPF32[$8_1 + $80 >> 2]) - Math_fround(Math_fround(Math_fround($10_1 * Math_fround(HEAPF32[$25 >> 2] - HEAPF32[$8_1 + $63 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$28 >> 2] - HEAPF32[$8_1 + $77 >> 2]))) + Math_fround($3_1 * Math_fround($14 - HEAPF32[$8_1 + $66 >> 2]))));
       $0_1 = Math_fround(Math_fround(Math_fround($4_1 * $20) + Math_fround($6_1 * $23)) + Math_fround($7_1 * $10_1));
       $3_1 = Math_fround(Math_fround(HEAPF32[$62 >> 2] * Math_fround(.30000001192092896)) / $16);
       HEAPF32[$27 >> 2] = $26 - Math_fround($3_1 * Math_fround($23 - Math_fround($6_1 * $0_1)));
       HEAPF32[$33 >> 2] = $22 - Math_fround($3_1 * Math_fround($20 - Math_fround($4_1 * $0_1)));
       HEAPF32[$31 >> 2] = $21 - Math_fround($3_1 * Math_fround($10_1 - Math_fround($7_1 * $0_1)));
      }
      $11_1 = $11_1 + 16 | 0;
      $15 = $15 + 20 | 0;
      $24 = $24 - 1 | 0;
      if ($24) {
       continue
      }
      break;
     };
    }
    $33 = 0;
    HEAP32[318] = 0;
    $24 = HEAP32[257];
    $57 = HEAP32[280];
    block29 : {
     if (!$57) {
      break block29
     }
     if (($24 | 0) > 0) {
      $8_1 = 0;
      $30 = Math_fround(HEAP32[283] - 1 | 0);
      $18 = HEAP32[282];
      $34 = Math_fround($18 - 1 | 0);
      $27 = HEAP32[281];
      $38 = Math_fround($27 - 1 | 0);
      $3_1 = HEAPF32[289];
      $39 = HEAPF32[286];
      $20 = HEAPF32[288];
      $56 = HEAPF32[285];
      $23 = HEAPF32[287];
      $64 = HEAPF32[284];
      $9_1 = HEAP32[270];
      $12_1 = HEAP32[271];
      $11_1 = HEAP32[272];
      $46 = HEAP32[261];
      $47 = HEAP32[260];
      $15 = HEAP32[263];
      $41 = $27 + 1 << 2;
      $58 = Math_imul($18, $27) << 2;
      $13 = $24;
      while (1) {
       block31 : {
        if (HEAPF32[$15 >> 2] <= Math_fround(0.0)) {
         break block31
        }
        $28 = $8_1 + $47 | 0;
        $4_1 = HEAPF32[$28 >> 2];
        $31 = $8_1 + $46 | 0;
        $0_1 = Math_fround($4_1 - HEAPF32[$31 >> 2]);
        $7_1 = Math_fround($0_1 * $0_1);
        $35 = $28 + 4 | 0;
        $6_1 = HEAPF32[$35 >> 2];
        $45 = $31 + 4 | 0;
        $0_1 = Math_fround($6_1 - HEAPF32[$45 >> 2]);
        $10_1 = Math_fround($7_1 + Math_fround($0_1 * $0_1));
        $36 = $28 + 8 | 0;
        $7_1 = HEAPF32[$36 >> 2];
        $43 = $31 + 8 | 0;
        $0_1 = Math_fround($7_1 - HEAPF32[$43 >> 2]);
        $0_1 = Math_fround(HEAPF32[$11_1 >> 2] - Math_fround(Math_sqrt(Math_fround($10_1 + Math_fround($0_1 * $0_1)))));
        if ($0_1 > Math_fround(0.0)) {
         HEAPF32[$11_1 >> 2] = $0_1;
         break block31;
        }
        $0_1 = Math_fround(9.0);
        $4_1 = Math_fround(Math_fround($4_1 - $64) * $23);
        block32 : {
         if (!($4_1 >= Math_fround(0.0))) {
          break block32
         }
         $6_1 = Math_fround(Math_fround($6_1 - $56) * $20);
         if (!($6_1 >= Math_fround(0.0))) {
          break block32
         }
         $7_1 = Math_fround(Math_fround($7_1 - $39) * $3_1);
         if (!($7_1 >= Math_fround(0.0))) {
          break block32
         }
         if (!($4_1 < $38)) {
          break block32
         }
         if (!($6_1 < $34)) {
          break block32
         }
         if (!($7_1 < $30)) {
          break block32
         }
         if (Math_fround(Math_abs($4_1)) < Math_fround(2147483648.0)) {
          $29 = ~~$4_1
         } else {
          $29 = -2147483648
         }
         $25 = $57 + ($29 << 2) | 0;
         if (Math_fround(Math_abs($6_1)) < Math_fround(2147483648.0)) {
          $37 = ~~$6_1
         } else {
          $37 = -2147483648
         }
         if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
          $19 = ~~$7_1
         } else {
          $19 = -2147483648
         }
         $25 = $25 + (Math_imul($27, $37 + Math_imul($19, $18) | 0) << 2) | 0;
         $40 = $25 + $58 | 0;
         $10_1 = HEAPF32[$40 >> 2];
         $0_1 = Math_fround($4_1 - Math_fround($29 | 0));
         $14 = Math_fround(HEAPF32[$40 + 4 >> 2] - $10_1);
         $16 = Math_fround($10_1 + Math_fround($0_1 * $14));
         $29 = $27 << 2;
         $48 = HEAPF32[$29 + $40 >> 2];
         $22 = Math_fround(HEAPF32[$40 + $41 >> 2] - $48);
         $10_1 = HEAPF32[$25 >> 2];
         $4_1 = Math_fround(HEAPF32[$25 + 4 >> 2] - $10_1);
         $21 = HEAPF32[$25 + $29 >> 2];
         $26 = Math_fround(HEAPF32[$25 + $41 >> 2] - $21);
         $32 = Math_fround($21 + Math_fround($0_1 * $26));
         $21 = Math_fround($10_1 + Math_fround($0_1 * $4_1));
         $10_1 = Math_fround($32 - $21);
         $6_1 = Math_fround($6_1 - Math_fround($37 | 0));
         $21 = Math_fround($21 + Math_fround($6_1 * $10_1));
         $32 = $16;
         $16 = Math_fround(Math_fround($48 + Math_fround($0_1 * $22)) - $16);
         $48 = Math_fround(Math_fround($32 + Math_fround($6_1 * $16)) - $21);
         $70 = Math_fround($3_1 * $48);
         $0_1 = Math_fround($7_1 - Math_fround($19 | 0));
         $71 = Math_fround($20 * Math_fround($10_1 + Math_fround($0_1 * Math_fround($16 - $10_1))));
         $4_1 = Math_fround($4_1 + Math_fround($6_1 * Math_fround($26 - $4_1)));
         $72 = Math_fround($23 * Math_fround($4_1 + Math_fround($0_1 * Math_fround(Math_fround($14 + Math_fround($6_1 * Math_fround($22 - $14))) - $4_1))));
         $0_1 = Math_fround($21 + Math_fround($0_1 * $48));
        }
        $4_1 = Math_fround(HEAPF32[$12_1 >> 2] + $2_1);
        if ($4_1 <= $0_1) {
         HEAPF32[$11_1 >> 2] = Math_fround($0_1 - $4_1) * Math_fround(.699999988079071);
         break block31;
        }
        HEAP32[$11_1 >> 2] = 0;
        $33 = $33 + 1 | 0;
        HEAP32[318] = $33;
        $6_1 = Math_fround(Math_sqrt(Math_fround(Math_fround($70 * $70) + Math_fround(Math_fround($71 * $71) + Math_fround($72 * $72)))));
        if ($6_1 < Math_fround(9.999999974752427e-07)) {
         break block31
        }
        $10_1 = Math_fround(Math_fround(1.0) / $6_1);
        $6_1 = Math_fround($72 * $10_1);
        $7_1 = Math_fround($4_1 * Math_fround(.30000001192092896));
        $14 = Math_fround($7_1 - $0_1);
        $4_1 = Math_fround(Math_fround($4_1 - $0_1) * Math_fround(.20000000298023224));
        $0_1 = $0_1 < $7_1 ? ($4_1 < $14 ? $14 : $4_1) : $4_1;
        $0_1 = $0_1 > Math_fround(.019999999552965164) ? Math_fround(.019999999552965164) : $0_1;
        $4_1 = Math_fround(Math_fround($6_1 * $0_1) + HEAPF32[$28 >> 2]);
        HEAPF32[$28 >> 2] = $4_1;
        $7_1 = Math_fround($71 * $10_1);
        $14 = Math_fround(Math_fround($7_1 * $0_1) + HEAPF32[$35 >> 2]);
        HEAPF32[$35 >> 2] = $14;
        $10_1 = Math_fround($70 * $10_1);
        $16 = Math_fround(Math_fround($10_1 * $0_1) + HEAPF32[$36 >> 2]);
        HEAPF32[$36 >> 2] = $16;
        $22 = HEAPF32[$31 >> 2];
        $26 = Math_fround($4_1 - $22);
        $21 = HEAPF32[$45 >> 2];
        $48 = Math_fround($14 - $21);
        $50 = HEAPF32[$43 >> 2];
        $14 = Math_fround($16 - $50);
        $4_1 = Math_fround(Math_fround(Math_fround($6_1 * $26) + Math_fround($7_1 * $48)) + Math_fround($10_1 * $14));
        $14 = Math_fround($14 - Math_fround($10_1 * $4_1));
        $16 = $0_1 < $4_1 ? $0_1 : $4_1;
        if ($16 > Math_fround(0.0)) {
         HEAPF32[$45 >> 2] = $21 + Math_fround($7_1 * $16);
         HEAPF32[$31 >> 2] = $22 + Math_fround($6_1 * $16);
         HEAPF32[$43 >> 2] = $50 + Math_fround($10_1 * $16);
        }
        $10_1 = Math_fround(1.0);
        $6_1 = Math_fround($26 - Math_fround($6_1 * $4_1));
        $4_1 = Math_fround($48 - Math_fround($7_1 * $4_1));
        $7_1 = Math_fround(Math_sqrt(Math_fround(Math_fround($14 * $14) + Math_fround(Math_fround($6_1 * $6_1) + Math_fround($4_1 * $4_1)))));
        $0_1 = Math_fround($0_1 * HEAPF32[$9_1 >> 2]);
        if (!($7_1 <= $0_1)) {
         $10_1 = Math_fround(Math_fround($0_1 * Math_fround(.800000011920929)) / $7_1)
        }
        HEAPF32[$28 >> 2] = HEAPF32[$28 >> 2] - Math_fround($6_1 * $10_1);
        HEAPF32[$35 >> 2] = HEAPF32[$35 >> 2] - Math_fround($4_1 * $10_1);
        HEAPF32[$36 >> 2] = HEAPF32[$36 >> 2] - Math_fround($14 * $10_1);
       }
       $15 = $15 + 4 | 0;
       $8_1 = $8_1 + 12 | 0;
       $11_1 = $11_1 + 4 | 0;
       $12_1 = $12_1 + 4 | 0;
       $9_1 = $9_1 + 4 | 0;
       $13 = $13 - 1 | 0;
       if ($13) {
        continue
       }
       break;
      };
     }
     if (($17 | 0) <= 0) {
      break block29
     }
     $26 = Math_fround(HEAP32[283] - 1 | 0);
     $12_1 = HEAP32[282];
     $21 = Math_fround($12_1 - 1 | 0);
     $28 = HEAP32[281];
     $30 = Math_fround($28 - 1 | 0);
     $4_1 = HEAPF32[289];
     $34 = HEAPF32[286];
     $14 = HEAPF32[288];
     $38 = HEAPF32[285];
     $16 = HEAPF32[287];
     $39 = HEAPF32[284];
     $27 = HEAP32[263];
     $31 = HEAP32[271];
     $35 = HEAP32[261];
     $9_1 = HEAP32[273];
     $36 = HEAP32[260];
     $8_1 = HEAP32[264];
     $41 = $28 + 1 << 2;
     $45 = Math_imul($12_1, $28) << 2;
     $29 = $17;
     while (1) {
      $43 = HEAP32[$8_1 >> 2];
      $13 = Math_imul($43, 12);
      $15 = $13 + $36 | 0;
      $0_1 = HEAPF32[$15 >> 2];
      $46 = HEAP32[$8_1 + 8 >> 2];
      $11_1 = Math_imul($46, 12);
      $19 = $11_1 + $36 | 0;
      $3_1 = HEAPF32[$19 >> 2];
      $47 = HEAP32[$8_1 + 4 >> 2];
      $18 = Math_imul($47, 12);
      $25 = $18 + $36 | 0;
      $6_1 = HEAPF32[$25 >> 2];
      block37 : {
       block36 : {
        $7_1 = HEAPF32[$9_1 >> 2];
        if (!($7_1 > Math_fround(0.0))) {
         $10_1 = Math_fround(Math_fround($0_1 + $6_1) + $3_1);
         $3_1 = Math_fround(Math_fround(HEAPF32[$15 + 8 >> 2] + HEAPF32[$25 + 8 >> 2]) + HEAPF32[$19 + 8 >> 2]);
         $7_1 = Math_fround(Math_fround(HEAPF32[$15 + 4 >> 2] + HEAPF32[$25 + 4 >> 2]) + HEAPF32[$19 + 4 >> 2]);
         break block36;
        }
        $22 = $7_1;
        $10_1 = Math_fround(Math_fround($0_1 + $6_1) + $3_1);
        $13 = $13 + $35 | 0;
        $18 = $18 + $35 | 0;
        $11_1 = $11_1 + $35 | 0;
        $0_1 = Math_fround(Math_fround(Math_fround($10_1 - HEAPF32[$13 >> 2]) - HEAPF32[$18 >> 2]) - HEAPF32[$11_1 >> 2]);
        $3_1 = Math_fround($0_1 * $0_1);
        $7_1 = Math_fround(Math_fround(HEAPF32[$15 + 4 >> 2] + HEAPF32[$25 + 4 >> 2]) + HEAPF32[$19 + 4 >> 2]);
        $0_1 = Math_fround(Math_fround(Math_fround($7_1 - HEAPF32[$13 + 4 >> 2]) - HEAPF32[$18 + 4 >> 2]) - HEAPF32[$11_1 + 4 >> 2]);
        $6_1 = Math_fround($3_1 + Math_fround($0_1 * $0_1));
        $3_1 = Math_fround(Math_fround(HEAPF32[$15 + 8 >> 2] + HEAPF32[$25 + 8 >> 2]) + HEAPF32[$19 + 8 >> 2]);
        $0_1 = Math_fround(Math_fround(Math_fround($3_1 - HEAPF32[$13 + 8 >> 2]) - HEAPF32[$18 + 8 >> 2]) - HEAPF32[$11_1 + 8 >> 2]);
        $0_1 = Math_fround($22 + Math_fround(Math_fround(Math_sqrt(Math_fround($6_1 + Math_fround($0_1 * $0_1)))) * Math_fround(-.3333333432674408)));
        if (!($0_1 > Math_fround(0.0))) {
         break block36
        }
        HEAPF32[$9_1 >> 2] = $0_1;
        break block37;
       }
       $0_1 = Math_fround(9.0);
       $6_1 = Math_fround(Math_fround(Math_fround($10_1 * Math_fround(.3333333432674408)) - $39) * $16);
       block38 : {
        if (!($6_1 >= Math_fround(0.0))) {
         break block38
        }
        $7_1 = Math_fround(Math_fround(Math_fround($7_1 * Math_fround(.3333333432674408)) - $38) * $14);
        if (!($7_1 >= Math_fround(0.0))) {
         break block38
        }
        $3_1 = Math_fround(Math_fround(Math_fround($3_1 * Math_fround(.3333333432674408)) - $34) * $4_1);
        if (!($3_1 >= Math_fround(0.0))) {
         break block38
        }
        if (!($6_1 < $30)) {
         break block38
        }
        if (!($7_1 < $21)) {
         break block38
        }
        if (!($3_1 < $26)) {
         break block38
        }
        if (Math_fround(Math_abs($6_1)) < Math_fround(2147483648.0)) {
         $18 = ~~$6_1
        } else {
         $18 = -2147483648
        }
        $11_1 = $57 + ($18 << 2) | 0;
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $37 = ~~$7_1
        } else {
         $37 = -2147483648
        }
        if (Math_fround(Math_abs($3_1)) < Math_fround(2147483648.0)) {
         $13 = ~~$3_1
        } else {
         $13 = -2147483648
        }
        $11_1 = $11_1 + (Math_imul($28, $37 + Math_imul($13, $12_1) | 0) << 2) | 0;
        $40 = $11_1 + $45 | 0;
        $10_1 = HEAPF32[$40 >> 2];
        $0_1 = Math_fround($6_1 - Math_fround($18 | 0));
        $49 = Math_fround(HEAPF32[$40 + 4 >> 2] - $10_1);
        $44 = Math_fround($10_1 + Math_fround($0_1 * $49));
        $18 = $28 << 2;
        $52 = HEAPF32[$18 + $40 >> 2];
        $20 = Math_fround(HEAPF32[$40 + $41 >> 2] - $52);
        $10_1 = HEAPF32[$11_1 >> 2];
        $6_1 = Math_fround(HEAPF32[$11_1 + 4 >> 2] - $10_1);
        $22 = HEAPF32[$11_1 + $18 >> 2];
        $23 = Math_fround(HEAPF32[$11_1 + $41 >> 2] - $22);
        $32 = Math_fround($22 + Math_fround($0_1 * $23));
        $22 = Math_fround($10_1 + Math_fround($0_1 * $6_1));
        $10_1 = Math_fround($32 - $22);
        $7_1 = Math_fround($7_1 - Math_fround($37 | 0));
        $22 = Math_fround($22 + Math_fround($7_1 * $10_1));
        $32 = $44;
        $44 = Math_fround(Math_fround($52 + Math_fround($0_1 * $20)) - $44);
        $56 = Math_fround(Math_fround($32 + Math_fround($7_1 * $44)) - $22);
        $52 = Math_fround($4_1 * $56);
        $0_1 = Math_fround($3_1 - Math_fround($13 | 0));
        $44 = Math_fround($14 * Math_fround($10_1 + Math_fround($0_1 * Math_fround($44 - $10_1))));
        $3_1 = Math_fround($6_1 + Math_fround($7_1 * Math_fround($23 - $6_1)));
        $49 = Math_fround($16 * Math_fround($3_1 + Math_fround($0_1 * Math_fround(Math_fround($49 + Math_fround($7_1 * Math_fround($20 - $49))) - $3_1))));
        $0_1 = Math_fround($22 + Math_fround($0_1 * $56));
       }
       $13 = $43 << 2;
       $18 = $47 << 2;
       $11_1 = $46 << 2;
       $3_1 = Math_fround($81 + Math_fround(Math_fround(Math_fround(HEAPF32[$13 + $31 >> 2] + HEAPF32[$18 + $31 >> 2]) + HEAPF32[$11_1 + $31 >> 2]) * Math_fround(.3333333432674408)));
       if ($3_1 <= $0_1) {
        HEAPF32[$9_1 >> 2] = Math_fround($0_1 - $3_1) * Math_fround(.699999988079071);
        break block37;
       }
       HEAP32[$9_1 >> 2] = 0;
       $6_1 = Math_fround(Math_sqrt(Math_fround(Math_fround($52 * $52) + Math_fround(Math_fround($44 * $44) + Math_fround($49 * $49)))));
       if ($6_1 < Math_fround(9.999999974752427e-07)) {
        break block37
       }
       $7_1 = HEAPF32[$13 + $27 >> 2];
       $10_1 = HEAPF32[$18 + $27 >> 2];
       $20 = HEAPF32[$11_1 + $27 >> 2];
       $23 = Math_fround(Math_fround($7_1 + $10_1) + $20);
       if ($23 <= Math_fround(0.0)) {
        break block37
       }
       $32 = $7_1;
       $7_1 = Math_fround($3_1 * Math_fround(.30000001192092896));
       $22 = Math_fround($7_1 - $0_1);
       $3_1 = Math_fround(Math_fround($3_1 - $0_1) * Math_fround(.20000000298023224));
       $0_1 = $0_1 < $7_1 ? ($3_1 < $22 ? $22 : $3_1) : $3_1;
       $0_1 = Math_fround(($0_1 > Math_fround(.019999999552965164) ? Math_fround(.019999999552965164) : $0_1) * Math_fround(Math_fround(3.0) / Math_fround($6_1 * $23)));
       $3_1 = Math_fround($32 * $0_1);
       HEAPF32[$15 + 4 >> 2] = Math_fround($44 * $3_1) + HEAPF32[$15 + 4 >> 2];
       HEAPF32[$15 + 8 >> 2] = Math_fround($52 * $3_1) + HEAPF32[$15 + 8 >> 2];
       HEAPF32[$15 >> 2] = Math_fround($49 * $3_1) + HEAPF32[$15 >> 2];
       $3_1 = Math_fround($10_1 * $0_1);
       HEAPF32[$25 + 4 >> 2] = Math_fround($44 * $3_1) + HEAPF32[$25 + 4 >> 2];
       HEAPF32[$25 + 8 >> 2] = Math_fround($52 * $3_1) + HEAPF32[$25 + 8 >> 2];
       HEAPF32[$25 >> 2] = Math_fround($49 * $3_1) + HEAPF32[$25 >> 2];
       $0_1 = Math_fround($20 * $0_1);
       HEAPF32[$19 + 4 >> 2] = Math_fround($44 * $0_1) + HEAPF32[$19 + 4 >> 2];
       HEAPF32[$19 + 8 >> 2] = Math_fround($52 * $0_1) + HEAPF32[$19 + 8 >> 2];
       HEAPF32[$19 >> 2] = Math_fround($49 * $0_1) + HEAPF32[$19 >> 2];
      }
      $8_1 = $8_1 + 12 | 0;
      $9_1 = $9_1 + 4 | 0;
      $29 = $29 - 1 | 0;
      if ($29) {
       continue
      }
      break;
     };
    }
    if (($24 | 0) > 0) {
     $8_1 = 0;
     $15 = HEAP32[272];
     $18 = HEAP32[262];
     $19 = HEAP32[261];
     $29 = HEAP32[260];
     $11_1 = HEAP32[263];
     $25 = ($51 | 0) != ($60 | 0);
     $12_1 = $24;
     while (1) {
      block42 : {
       if (HEAPF32[$11_1 >> 2] <= Math_fround(0.0)) {
        break block42
       }
       $9_1 = $8_1 + $29 | 0;
       $13 = $8_1 + $19 | 0;
       $4_1 = HEAPF32[$13 >> 2];
       $0_1 = Math_fround(HEAPF32[$9_1 >> 2] - $4_1);
       $28 = $9_1 + 4 | 0;
       $27 = $13 + 4 | 0;
       $10_1 = Math_fround(HEAPF32[$28 >> 2] - HEAPF32[$27 >> 2]);
       $31 = $9_1 + 8 | 0;
       $13 = $13 + 8 | 0;
       $7_1 = Math_fround(HEAPF32[$31 >> 2] - HEAPF32[$13 >> 2]);
       $3_1 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($0_1 * $0_1) + Math_fround($10_1 * $10_1)) + Math_fround($7_1 * $7_1))));
       if ($42 < $3_1) {
        $3_1 = Math_fround($42 / $3_1);
        $0_1 = Math_fround($0_1 * $3_1);
        HEAPF32[$9_1 >> 2] = $4_1 + $0_1;
        $10_1 = Math_fround($10_1 * $3_1);
        HEAPF32[$28 >> 2] = $10_1 + HEAPF32[$27 >> 2];
        $7_1 = Math_fround($7_1 * $3_1);
        HEAPF32[$31 >> 2] = $7_1 + HEAPF32[$13 >> 2];
        $3_1 = $42;
       }
       $9_1 = $8_1 + $18 | 0;
       $4_1 = HEAPF32[$15 >> 2] <= Math_fround(0.0) ? $83 : $73;
       HEAPF32[$9_1 + 8 >> 2] = $7_1 * $4_1;
       HEAPF32[$9_1 + 4 >> 2] = $10_1 * $4_1;
       HEAPF32[$9_1 >> 2] = $0_1 * $4_1;
       if ($25) {
        break block42
       }
       $55 = $3_1 > $55 ? $3_1 : $55;
       $61 = Math_fround($61 + Math_fround($3_1 * $3_1));
      }
      $11_1 = $11_1 + 4 | 0;
      $8_1 = $8_1 + 12 | 0;
      $15 = $15 + 4 | 0;
      $12_1 = $12_1 - 1 | 0;
      if ($12_1) {
       continue
      }
      break;
     };
    }
    block43 : {
     if (!($5_1 > Math_fround(0.0))) {
      break block43
     }
     if (($17 | 0) <= 0) {
      break block43
     }
     $12_1 = HEAP32[264];
     $18 = HEAP32[262];
     while (1) {
      $13 = $18 + Math_imul(HEAP32[$12_1 >> 2], 12) | 0;
      $3_1 = HEAPF32[$13 >> 2];
      $8_1 = $18 + Math_imul(HEAP32[$12_1 + 4 >> 2], 12) | 0;
      $9_1 = $18 + Math_imul(HEAP32[$12_1 + 8 >> 2], 12) | 0;
      $0_1 = Math_fround(Math_fround(Math_fround($3_1 + HEAPF32[$8_1 >> 2]) + HEAPF32[$9_1 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $4_1 = HEAPF32[$13 + 4 >> 2];
      $3_1 = Math_fround(Math_fround(Math_fround($4_1 + HEAPF32[$8_1 + 4 >> 2]) + HEAPF32[$9_1 + 4 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13 + 4 >> 2] = $4_1 + Math_fround(Math_fround($3_1 - $4_1) * $5_1);
      $4_1 = HEAPF32[$8_1 >> 2];
      HEAPF32[$8_1 >> 2] = $4_1 + Math_fround(Math_fround($0_1 - $4_1) * $5_1);
      $4_1 = HEAPF32[$8_1 + 4 >> 2];
      HEAPF32[$8_1 + 4 >> 2] = $4_1 + Math_fround(Math_fround($3_1 - $4_1) * $5_1);
      $4_1 = HEAPF32[$9_1 >> 2];
      HEAPF32[$9_1 >> 2] = $4_1 + Math_fround(Math_fround($0_1 - $4_1) * $5_1);
      $0_1 = HEAPF32[$9_1 + 4 >> 2];
      HEAPF32[$9_1 + 4 >> 2] = $0_1 + Math_fround(Math_fround($3_1 - $0_1) * $5_1);
      $3_1 = HEAPF32[$13 + 8 >> 2];
      $0_1 = Math_fround(Math_fround(Math_fround($3_1 + HEAPF32[$8_1 + 8 >> 2]) + HEAPF32[$9_1 + 8 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $3_1 = HEAPF32[$8_1 + 8 >> 2];
      HEAPF32[$8_1 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $3_1 = HEAPF32[$9_1 + 8 >> 2];
      HEAPF32[$9_1 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $12_1 = $12_1 + 12 | 0;
      $17 = $17 - 1 | 0;
      if ($17) {
       continue
      }
      break;
     };
    }
    $51 = $51 + 1 | 0;
    if (($51 | 0) != ($1_1 | 0)) {
     continue
    }
    break;
   };
   $12_1 = HEAP32[308];
  }
  HEAPF32[315] = $33 | 0;
  HEAPF32[314] = $12_1 | 0;
  HEAPF32[313] = $59 * $55;
  HEAPF32[312] = Math_fround($59 * Math_fround($59 * $61)) / Math_fround(($24 >>> 0 <= 1 ? 1 : $24) | 0);
  global$0 = $65 + 16 | 0;
  return 1248;
 }
 
 function $12($0_1) {
  var $1_1 = Math_fround(0), $2_1 = 0, $3_1 = Math_fround(0), $4_1 = Math_fround(0), $5_1 = Math_fround(0), $6_1 = 0, $7_1 = Math_fround(0), $8_1 = Math_fround(0), $9_1 = Math_fround(0), $10_1 = Math_fround(0), $11_1 = Math_fround(0), $12_1 = Math_fround(0), $13 = Math_fround(0), $14 = Math_fround(0), $15 = Math_fround(0), $16 = 0, $17 = Math_fround(0), $18 = Math_fround(0), $19 = Math_fround(0), $20 = Math_fround(0), $21 = Math_fround(0), $22 = Math_fround(0), $23 = Math_fround(0), $24 = 0, $25 = 0, $26 = 0, $27 = 0, $28 = Math_fround(0);
  block : {
   $16 = HEAP32[265] + Math_imul($0_1, 24) | 0;
   if (HEAPF32[$16 + 20 >> 2] <= Math_fround(0.0)) {
    break block
   }
   $2_1 = HEAP32[263];
   $0_1 = HEAP32[264] + Math_imul($0_1, 12) | 0;
   $6_1 = HEAP32[$0_1 >> 2];
   $24 = $2_1 + ($6_1 << 2) | 0;
   $25 = HEAP32[$0_1 + 8 >> 2];
   $26 = $2_1 + ($25 << 2) | 0;
   $0_1 = HEAP32[$0_1 + 4 >> 2];
   $27 = $2_1 + ($0_1 << 2) | 0;
   $28 = HEAPF32[278];
   $3_1 = HEAPF32[$16 >> 2];
   $4_1 = HEAPF32[$16 + 4 >> 2];
   $5_1 = Math_fround($3_1 + $4_1);
   $2_1 = HEAP32[260];
   $0_1 = $2_1 + Math_imul($0_1, 12) | 0;
   $12_1 = HEAPF32[$0_1 >> 2];
   $6_1 = $2_1 + Math_imul($6_1, 12) | 0;
   $17 = HEAPF32[$6_1 >> 2];
   $2_1 = $2_1 + Math_imul($25, 12) | 0;
   $11_1 = HEAPF32[$2_1 >> 2];
   $13 = Math_fround(Math_fround(Math_fround($3_1 * $12_1) - Math_fround($5_1 * $17)) + Math_fround($4_1 * $11_1));
   $14 = HEAPF32[$0_1 + 4 >> 2];
   $7_1 = HEAPF32[$6_1 + 4 >> 2];
   $18 = HEAPF32[$2_1 + 4 >> 2];
   $20 = Math_fround(Math_fround(Math_fround($3_1 * $14) - Math_fround($5_1 * $7_1)) + Math_fround($4_1 * $18));
   $21 = HEAPF32[$0_1 + 8 >> 2];
   $8_1 = HEAPF32[$6_1 + 8 >> 2];
   $19 = HEAPF32[$2_1 + 8 >> 2];
   $22 = Math_fround(Math_fround(Math_fround($3_1 * $21) - Math_fround($5_1 * $8_1)) + Math_fround($4_1 * $19));
   $10_1 = Math_fround(Math_fround(Math_fround($13 * $13) + Math_fround($20 * $20)) + Math_fround($22 * $22));
   $1_1 = Math_fround(HEAPF32[277] + Math_fround(1.0));
   block1 : {
    if ($10_1 <= Math_fround($1_1 * $1_1)) {
     if ($10_1 >= Math_fround(.64000004529953)) {
      break block1
     }
     $1_1 = Math_fround(.800000011920929);
     if ($10_1 < Math_fround(9.99999993922529e-09)) {
      break block1
     }
    }
    $9_1 = $3_1;
    $3_1 = Math_fround($3_1 * HEAPF32[$27 >> 2]);
    $15 = $5_1;
    $5_1 = Math_fround(HEAPF32[$24 >> 2] * Math_fround(-$5_1));
    $23 = $4_1;
    $4_1 = Math_fround($4_1 * HEAPF32[$26 >> 2]);
    $15 = Math_fround(Math_fround(Math_fround($9_1 * $3_1) - Math_fround($15 * $5_1)) + Math_fround($23 * $4_1));
    if ($15 <= Math_fround(0.0)) {
     break block1
    }
    $9_1 = $8_1;
    $8_1 = $1_1;
    $1_1 = Math_fround(Math_sqrt($10_1));
    $1_1 = Math_fround(Math_fround($8_1 - $1_1) / Math_fround($1_1 * $15));
    $8_1 = Math_fround($22 * $1_1);
    HEAPF32[$6_1 + 8 >> 2] = $9_1 + Math_fround($5_1 * $8_1);
    $9_1 = $7_1;
    $7_1 = Math_fround($20 * $1_1);
    HEAPF32[$6_1 + 4 >> 2] = $9_1 + Math_fround($5_1 * $7_1);
    $1_1 = Math_fround($13 * $1_1);
    HEAPF32[$6_1 >> 2] = $17 + Math_fround($5_1 * $1_1);
    HEAPF32[$0_1 + 8 >> 2] = Math_fround($3_1 * $8_1) + HEAPF32[$0_1 + 8 >> 2];
    HEAPF32[$0_1 + 4 >> 2] = Math_fround($3_1 * $7_1) + HEAPF32[$0_1 + 4 >> 2];
    HEAPF32[$0_1 >> 2] = Math_fround($3_1 * $1_1) + HEAPF32[$0_1 >> 2];
    $19 = Math_fround(Math_fround($4_1 * $8_1) + HEAPF32[$2_1 + 8 >> 2]);
    HEAPF32[$2_1 + 8 >> 2] = $19;
    $18 = Math_fround(Math_fround($4_1 * $7_1) + HEAPF32[$2_1 + 4 >> 2]);
    HEAPF32[$2_1 + 4 >> 2] = $18;
    $11_1 = Math_fround(Math_fround($4_1 * $1_1) + HEAPF32[$2_1 >> 2]);
    HEAPF32[$2_1 >> 2] = $11_1;
    $21 = HEAPF32[$0_1 + 8 >> 2];
    $8_1 = HEAPF32[$6_1 + 8 >> 2];
    $14 = HEAPF32[$0_1 + 4 >> 2];
    $7_1 = HEAPF32[$6_1 + 4 >> 2];
    $12_1 = HEAPF32[$0_1 >> 2];
    $17 = HEAPF32[$6_1 >> 2];
   }
   $3_1 = HEAPF32[$16 + 8 >> 2];
   $4_1 = HEAPF32[$16 + 12 >> 2];
   $5_1 = Math_fround($3_1 + $4_1);
   $12_1 = Math_fround(Math_fround(Math_fround($3_1 * $12_1) - Math_fround($5_1 * $17)) + Math_fround($4_1 * $11_1));
   $11_1 = Math_fround(Math_fround(Math_fround($3_1 * $14) - Math_fround($5_1 * $7_1)) + Math_fround($4_1 * $18));
   $13 = Math_fround(Math_fround(Math_fround($3_1 * $21) - Math_fround($5_1 * $8_1)) + Math_fround($4_1 * $19));
   $10_1 = Math_fround(Math_fround(Math_fround($12_1 * $12_1) + Math_fround($11_1 * $11_1)) + Math_fround($13 * $13));
   $1_1 = Math_fround($28 + Math_fround(1.0));
   if ($10_1 <= Math_fround($1_1 * $1_1)) {
    if ($10_1 >= Math_fround(.64000004529953)) {
     break block
    }
    $1_1 = Math_fround(.800000011920929);
    if ($10_1 < Math_fround(9.99999993922529e-09)) {
     break block
    }
   }
   $9_1 = $3_1;
   $3_1 = Math_fround($3_1 * HEAPF32[$27 >> 2]);
   $15 = $5_1;
   $5_1 = Math_fround(HEAPF32[$24 >> 2] * Math_fround(-$5_1));
   $23 = $4_1;
   $4_1 = Math_fround($4_1 * HEAPF32[$26 >> 2]);
   $14 = Math_fround(Math_fround(Math_fround($9_1 * $3_1) - Math_fround($15 * $5_1)) + Math_fround($23 * $4_1));
   if ($14 <= Math_fround(0.0)) {
    break block
   }
   $9_1 = $7_1;
   $7_1 = $1_1;
   $1_1 = Math_fround(Math_sqrt($10_1));
   $1_1 = Math_fround(Math_fround($7_1 - $1_1) / Math_fround($1_1 * $14));
   $7_1 = Math_fround($11_1 * $1_1);
   HEAPF32[$6_1 + 4 >> 2] = $9_1 + Math_fround($5_1 * $7_1);
   $9_1 = $8_1;
   $8_1 = Math_fround($13 * $1_1);
   HEAPF32[$6_1 + 8 >> 2] = $9_1 + Math_fround($5_1 * $8_1);
   $1_1 = Math_fround($12_1 * $1_1);
   HEAPF32[$6_1 >> 2] = $17 + Math_fround($5_1 * $1_1);
   HEAPF32[$0_1 + 4 >> 2] = Math_fround($3_1 * $7_1) + HEAPF32[$0_1 + 4 >> 2];
   HEAPF32[$0_1 + 8 >> 2] = Math_fround($3_1 * $8_1) + HEAPF32[$0_1 + 8 >> 2];
   HEAPF32[$0_1 >> 2] = Math_fround($3_1 * $1_1) + HEAPF32[$0_1 >> 2];
   HEAPF32[$2_1 + 4 >> 2] = Math_fround($4_1 * $7_1) + HEAPF32[$2_1 + 4 >> 2];
   HEAPF32[$2_1 + 8 >> 2] = Math_fround($4_1 * $8_1) + HEAPF32[$2_1 + 8 >> 2];
   HEAPF32[$2_1 >> 2] = Math_fround($4_1 * $1_1) + HEAPF32[$2_1 >> 2];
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
  "step": $11
 };
}

export const make = () => asmFunc({});
