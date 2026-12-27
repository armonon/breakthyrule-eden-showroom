// Built from tools/lab/cloth-kernel/kernel.c by tools/lab/cloth-kernel/build.mjs. Do not edit.

  var bufferView;
  var base64ReverseLookup = new Uint8Array(123/*'z'+1*/);
  for (var i = 25; i >= 0; --i) {
    base64ReverseLookup[48+i] = 52+i; // '0-9'
    base64ReverseLookup[65+i] = i; // 'A-Z'
    base64ReverseLookup[97+i] = 26+i; // 'a-z'
  }
  base64ReverseLookup[43] = 62; // '+'
  base64ReverseLookup[47] = 63; // '/'
  /** @noinline Inlining this function would mean expanding the base64 string 4x times in the source code, which Closure seems to be happy to do. */
  function base64DecodeToExistingUint8Array(uint8Array, offset, b64) {
    var b1, b2, i = 0, j = offset, bLength = b64.length, end = offset + (bLength*3>>2) - (b64[bLength-2] == '=') - (b64[bLength-1] == '=');
    for (; i < bLength; i += 4) {
      b1 = base64ReverseLookup[b64.charCodeAt(i+1)];
      b2 = base64ReverseLookup[b64.charCodeAt(i+2)];
      uint8Array[j++] = base64ReverseLookup[b64.charCodeAt(i)] << 2 | b1 >> 4;
      if (j < end) uint8Array[j++] = b1 << 4 | b2 >> 2;
      if (j < end) uint8Array[j++] = b2 << 6 | base64ReverseLookup[b64.charCodeAt(i+3)];
    }
  }
function initActiveSegments(imports) {
  base64DecodeToExistingUint8Array(bufferView, 1027, "PwAAAD8oa25O");
}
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
 var global$0 = 66832;
 var global$1 = 66832;
 function $0() {
  HEAP32[260] = 66832;
 }
 
 function $1($0_1) {
  $0_1 = $0_1 | 0;
  var $1_1 = 0, $2_1 = 0, $3_1 = 0, $4_1 = 0;
  $2_1 = HEAP32[260];
  $2_1 = ($2_1 ? $2_1 : 66832) + 15 & -16;
  $3_1 = $2_1 + $0_1 | 0;
  HEAP32[260] = $3_1;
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
  return HEAP32[260];
 }
 
 function $3($0_1) {
  $0_1 = $0_1 | 0;
  HEAP32[260] = $0_1;
 }
 
 function $4($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1, $8_1, $9_1, $10_1, $11_1, $12_1, $13_1, $14, $15, $16) {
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
  $14 = $14 | 0;
  $15 = $15 | 0;
  $16 = $16 | 0;
  HEAP32[262] = $1_1;
  HEAP32[261] = $0_1;
  HEAP32[263] = $2_1;
  HEAP32[264] = $3_1;
  HEAP32[265] = $4_1;
  HEAP32[266] = $5_1;
  HEAP32[267] = $6_1;
  HEAP32[268] = $7_1;
  HEAP32[269] = $8_1;
  HEAP32[270] = $9_1;
  HEAP32[271] = $10_1;
  HEAP32[272] = $11_1;
  HEAP32[273] = $12_1;
  HEAP32[274] = $13_1;
  HEAP32[275] = $14;
  HEAP32[276] = $15;
  HEAP32[277] = $16;
 }
 
 function $5($0_1, $1_1, $2_1, $3_1, $4_1, $5_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = Math_fround($1_1);
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  HEAPF32[279] = $1_1;
  HEAPF32[278] = $0_1;
  HEAPF32[280] = $2_1;
  HEAPF32[281] = $3_1;
  HEAPF32[282] = $4_1;
  HEAPF32[283] = $5_1;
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
  HEAP32[285] = $1_1;
  HEAP32[284] = $0_1;
  HEAP32[286] = $2_1;
  HEAP32[287] = $3_1;
  HEAPF32[288] = $4_1;
  HEAPF32[289] = $5_1;
  HEAPF32[290] = $6_1;
  HEAPF32[291] = Math_fround(1.0) / $7_1;
  HEAPF32[292] = Math_fround(1.0) / $8_1;
  HEAPF32[293] = Math_fround(1.0) / $9_1;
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
  (wasm2js_i32$0 = 1184, wasm2js_f32$0 = $9($0_1, $1_1, $2_1, 1188)), HEAPF32[wasm2js_i32$0 >> 2] = wasm2js_f32$0;
  return 1184;
 }
 
 function $9($0_1, $1_1, $2_1, $3_1) {
  var $4_1 = 0, $5_1 = Math_fround(0), $6_1 = Math_fround(0), $7_1 = Math_fround(0), $8_1 = 0, $9_1 = 0, $10_1 = 0, $11_1 = Math_fround(0), $12_1 = 0, $13_1 = 0, $14 = Math_fround(0), $15 = Math_fround(0), $16 = Math_fround(0), $17 = Math_fround(0), $18 = Math_fround(0), $19 = Math_fround(0), $20 = Math_fround(0), $21 = Math_fround(0);
  $5_1 = Math_fround(9.0);
  $17 = HEAPF32[291];
  $6_1 = Math_fround(Math_fround($0_1 - HEAPF32[288]) * $17);
  block : {
   if (!($6_1 >= Math_fround(0.0))) {
    break block
   }
   $18 = HEAPF32[292];
   $1_1 = Math_fround(Math_fround($1_1 - HEAPF32[289]) * $18);
   if (!($1_1 >= Math_fround(0.0))) {
    break block
   }
   $19 = HEAPF32[293];
   $7_1 = Math_fround(Math_fround($2_1 - HEAPF32[290]) * $19);
   if (!($7_1 >= Math_fround(0.0))) {
    break block
   }
   $10_1 = HEAP32[285];
   if (!($6_1 < Math_fround($10_1 - 1 | 0))) {
    break block
   }
   $12_1 = HEAP32[286];
   if (!($1_1 < Math_fround($12_1 - 1 | 0))) {
    break block
   }
   if (!($7_1 < Math_fround(HEAP32[287] - 1 | 0))) {
    break block
   }
   $8_1 = HEAP32[284];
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
   $7_1 = Math_fround($7_1 - Math_fround($13_1 | 0));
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
  HEAP32[301] = $1_1;
  HEAPF32[300] = $0_1;
  HEAP32[302] = $2_1;
  HEAP32[303] = $3_1;
  HEAP32[304] = $4_1;
  HEAP32[305] = $5_1;
  HEAP32[306] = $6_1;
  HEAP32[307] = $7_1;
  HEAP32[308] = $8_1;
  HEAP32[309] = $9_1;
  HEAP32[310] = $10_1;
  HEAP32[311] = $11_1;
  HEAP32[312] = 0;
 }
 
 function $11($0_1, $1_1, $2_1, $3_1, $4_1, $5_1) {
  $0_1 = $0_1 | 0;
  $1_1 = $1_1 | 0;
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = $5_1 | 0;
  HEAP32[314] = $0_1;
  HEAP32[313] = $5_1;
  HEAP32[315] = $1_1;
  HEAPF32[256] = $2_1;
  HEAPF32[257] = $3_1;
  HEAPF32[258] = $4_1;
 }
 
 function $12($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = $1_1 | 0;
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  $6_1 = Math_fround($6_1);
  $7_1 = Math_fround($7_1);
  var $8_1 = 0, $9_1 = Math_fround(0), $10_1 = 0, $11_1 = 0, $12_1 = 0, $13_1 = 0, $14 = Math_fround(0), $15 = Math_fround(0), $16 = 0, $17 = 0, $18 = 0, $19 = 0, $20 = 0, $21 = Math_fround(0), $22 = Math_fround(0), $23 = 0, $24 = Math_fround(0), $25 = Math_fround(0), $26 = Math_fround(0), $27 = 0, $28 = Math_fround(0), $29 = 0, $30 = 0, $31 = Math_fround(0), $32 = Math_fround(0), $33 = 0, $34 = 0, $35 = 0, $36 = Math_fround(0), $37 = 0, $38 = 0, $39 = 0, $40 = Math_fround(0), $41 = Math_fround(0), $42 = Math_fround(0), $43 = Math_fround(0), $44 = Math_fround(0), $45 = Math_fround(0), $46 = 0, $47 = 0, $48 = 0, $49 = 0, $50 = 0, $51 = 0, $52 = Math_fround(0), $53 = Math_fround(0), $54 = 0, $55 = Math_fround(0), $56 = Math_fround(0), $57 = Math_fround(0), $58 = 0, $59 = 0, $60 = Math_fround(0), $61 = Math_fround(0), $62 = Math_fround(0), $63 = Math_fround(0), $64 = Math_fround(0), $65 = 0, $66 = 0, $67 = 0, $68 = 0, $69 = 0, $70 = Math_fround(0), $71 = Math_fround(0), $72 = Math_fround(0), $73 = Math_fround(0), $74 = Math_fround(0), $75 = Math_fround(0), $76 = Math_fround(0), $77 = Math_fround(0), $78 = 0, $79 = 0, $80 = 0, $81 = 0, $82 = Math_fround(0), $83 = Math_fround(0), $84 = Math_fround(0), $85 = Math_fround(0), $86 = Math_fround(0), $87 = Math_fround(0), $88 = Math_fround(0);
  $68 = global$0 - 16 | 0;
  global$0 = $68;
  $20 = HEAP32[261];
  block : {
   if (($20 | 0) <= 0) {
    break block
   }
   $11_1 = $20 & 7;
   $16 = HEAP32[276];
   if ($20 >>> 0 >= 8) {
    $10_1 = $20 & 2147483640;
    $8_1 = $16;
    while (1) {
     HEAP32[$8_1 >> 2] = 0;
     HEAP32[$8_1 + 4 >> 2] = 0;
     $12_1 = $8_1 + 24 | 0;
     HEAP32[$12_1 >> 2] = 0;
     HEAP32[$12_1 + 4 >> 2] = 0;
     $12_1 = $8_1 + 16 | 0;
     HEAP32[$12_1 >> 2] = 0;
     HEAP32[$12_1 + 4 >> 2] = 0;
     $12_1 = $8_1 + 8 | 0;
     HEAP32[$12_1 >> 2] = 0;
     HEAP32[$12_1 + 4 >> 2] = 0;
     $8_1 = $8_1 + 32 | 0;
     $17 = $17 + 8 | 0;
     if (($10_1 | 0) != ($17 | 0)) {
      continue
     }
     break;
    };
   }
   if (!$11_1) {
    break block
   }
   $8_1 = $16 + ($17 << 2) | 0;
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
  $45 = Math_fround($1_1 | 0);
  $35 = HEAP32[262];
  block1 : {
   if (($35 | 0) <= 0) {
    break block1
   }
   $11_1 = $35 & 7;
   $17 = 0;
   $16 = HEAP32[277];
   if ($35 >>> 0 >= 8) {
    $10_1 = $35 & 2147483640;
    $8_1 = $16;
    while (1) {
     HEAP32[$8_1 >> 2] = 0;
     HEAP32[$8_1 + 4 >> 2] = 0;
     $12_1 = $8_1 + 24 | 0;
     HEAP32[$12_1 >> 2] = 0;
     HEAP32[$12_1 + 4 >> 2] = 0;
     $12_1 = $8_1 + 16 | 0;
     HEAP32[$12_1 >> 2] = 0;
     HEAP32[$12_1 + 4 >> 2] = 0;
     $12_1 = $8_1 + 8 | 0;
     HEAP32[$12_1 >> 2] = 0;
     HEAP32[$12_1 + 4 >> 2] = 0;
     $8_1 = $8_1 + 32 | 0;
     $17 = $17 + 8 | 0;
     if (($10_1 | 0) != ($17 | 0)) {
      continue
     }
     break;
    };
   }
   if (!$11_1) {
    break block1
   }
   $8_1 = $16 + ($17 << 2) | 0;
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
  $57 = Math_fround($0_1 / $45);
  HEAP32[312] = 0;
  $26 = HEAPF32[300];
  block2 : {
   if ($26 <= Math_fround(0.0)) {
    break block2
   }
   $0_1 = Math_fround(Math_fround(Math_fround($0_1 * $6_1) * Math_fround(.25)) + $26);
   $45 = Math_fround($26 * Math_fround(2.200000047683716));
   $10_1 = $0_1 < $45;
   $16 = 0;
   $23 = HEAP32[305];
   $29 = HEAP32[304];
   block3 : {
    if (($29 | 0) < 0) {
     break block3
    }
    $8_1 = $29 + 1 | 0;
    $11_1 = $8_1 & 7;
    if ($29 >>> 0 >= 7) {
     $12_1 = $8_1 & -8;
     $8_1 = $23;
     while (1) {
      HEAP32[$8_1 >> 2] = 0;
      HEAP32[$8_1 + 4 >> 2] = 0;
      $17 = $8_1 + 24 | 0;
      HEAP32[$17 >> 2] = 0;
      HEAP32[$17 + 4 >> 2] = 0;
      $17 = $8_1 + 16 | 0;
      HEAP32[$17 >> 2] = 0;
      HEAP32[$17 + 4 >> 2] = 0;
      $17 = $8_1 + 8 | 0;
      HEAP32[$17 >> 2] = 0;
      HEAP32[$17 + 4 >> 2] = 0;
      $8_1 = $8_1 + 32 | 0;
      $16 = $16 + 8 | 0;
      if (($12_1 | 0) != ($16 | 0)) {
       continue
      }
      break;
     };
    }
    if (!$11_1) {
     break block3
    }
    $8_1 = $23 + ($16 << 2) | 0;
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
   $45 = $10_1 ? $0_1 : $45;
   $0_1 = Math_fround(Math_fround(1.0) / $7_1);
   $38 = $23 + ($29 << 2) | 0;
   $39 = HEAP32[306];
   $37 = HEAP32[307];
   $46 = HEAP32[268];
   $33 = HEAP32[264];
   block12 : {
    if (($35 | 0) > 0) {
     $19 = $23 + 16 | 0;
     $47 = $29 & 2147483644;
     $30 = $29 & 3;
     $13_1 = 1;
     while (1) {
      $34 = 0;
      while (1) {
       $8_1 = $46 + Math_imul($34, 12) | 0;
       $16 = $33 + Math_imul(HEAP32[$8_1 >> 2], 12) | 0;
       $7_1 = HEAPF32[$16 + 8 >> 2];
       $10_1 = $33 + Math_imul(HEAP32[$8_1 + 4 >> 2], 12) | 0;
       $9_1 = HEAPF32[$10_1 + 8 >> 2];
       $18 = $33 + Math_imul(HEAP32[$8_1 + 8 >> 2], 12) | 0;
       $14 = HEAPF32[$18 + 8 >> 2];
       $15 = $9_1 < $14 ? $9_1 : $14;
       $15 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $15 ? $7_1 : $15) - $45))));
       block4 : {
        if (Math_fround(Math_abs($15)) < Math_fround(2147483648.0)) {
         $11_1 = ~~$15;
         break block4;
        }
        $11_1 = -2147483648;
       }
       $9_1 = $9_1 > $14 ? $9_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($45 + ($7_1 > $9_1 ? $7_1 : $9_1)))));
       block5 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $17 = ~~$7_1;
         break block5;
        }
        $17 = -2147483648;
       }
       $7_1 = HEAPF32[$16 + 4 >> 2];
       $9_1 = HEAPF32[$10_1 + 4 >> 2];
       $14 = HEAPF32[$18 + 4 >> 2];
       $15 = $9_1 < $14 ? $9_1 : $14;
       $15 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $15 ? $7_1 : $15) - $45))));
       block6 : {
        if (Math_fround(Math_abs($15)) < Math_fround(2147483648.0)) {
         $12_1 = ~~$15;
         break block6;
        }
        $12_1 = -2147483648;
       }
       $9_1 = $9_1 > $14 ? $9_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($45 + ($7_1 > $9_1 ? $7_1 : $9_1)))));
       block7 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $8_1 = ~~$7_1;
         break block7;
        }
        $8_1 = -2147483648;
       }
       $7_1 = HEAPF32[$16 >> 2];
       $9_1 = HEAPF32[$10_1 >> 2];
       $14 = HEAPF32[$18 >> 2];
       $15 = $9_1 < $14 ? $9_1 : $14;
       $15 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $15 ? $7_1 : $15) - $45))));
       block8 : {
        if (Math_fround(Math_abs($15)) < Math_fround(2147483648.0)) {
         $18 = ~~$15;
         break block8;
        }
        $18 = -2147483648;
       }
       $10_1 = $18 + 6 | 0;
       $9_1 = $9_1 > $14 ? $9_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($45 + ($7_1 > $9_1 ? $7_1 : $9_1)))));
       block9 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $16 = ~~$7_1;
         break block9;
        }
        $16 = -2147483648;
       }
       $48 = ($16 - $18 | 0) > 6 ? $10_1 : $16;
       block10 : {
        if (($18 | 0) > ($48 | 0)) {
         break block10
        }
        $50 = ($8_1 - $12_1 | 0) > 6 ? $12_1 + 6 | 0 : $8_1;
        if (($50 | 0) < ($12_1 | 0)) {
         break block10
        }
        $8_1 = $17 - $11_1 | 0;
        if (($11_1 | 0) > ((($8_1 | 0) > 6 ? $11_1 + 6 | 0 : $17) | 0)) {
         break block10
        }
        block11 : {
         if (!($13_1 & 1)) {
          $16 = Math_imul($11_1, 83492791);
          $10_1 = (($8_1 | 0) >= 6 ? 6 : $8_1) + 1 | 0;
          break block11;
         }
         $27 = $11_1 + 1 | 0;
         $8_1 = ($8_1 | 0) >= 6 ? 6 : $8_1;
         $49 = $27 + $8_1 | 0;
         $65 = Math_imul($11_1, 83492791);
         $51 = $8_1 & 1;
         while (1) {
          $58 = Math_imul($18, 73856093);
          $10_1 = $12_1;
          while (1) {
           $59 = $58 ^ Math_imul($10_1, 19349663);
           $16 = $11_1;
           if (!$51) {
            $8_1 = $23 + ((($59 ^ $65) >>> 0) % ($29 >>> 0) << 2) | 0;
            HEAP32[$8_1 >> 2] = HEAP32[$8_1 >> 2] + 1;
            $16 = $27;
           }
           if (($11_1 | 0) != ($17 | 0)) {
            $8_1 = Math_imul($16, 83492791);
            $16 = $49 - $16 | 0;
            while (1) {
             $54 = $23 + ((($8_1 ^ $59) >>> 0) % ($29 >>> 0) << 2) | 0;
             HEAP32[$54 >> 2] = HEAP32[$54 >> 2] + 1;
             $54 = $23 + ((($59 ^ $8_1 + 83492791) >>> 0) % ($29 >>> 0) << 2) | 0;
             HEAP32[$54 >> 2] = HEAP32[$54 >> 2] + 1;
             $8_1 = $8_1 + 166985582 | 0;
             $16 = $16 - 2 | 0;
             if ($16) {
              continue
             }
             break;
            };
           }
           $8_1 = ($10_1 | 0) != ($50 | 0);
           $10_1 = $10_1 + 1 | 0;
           if ($8_1) {
            continue
           }
           break;
          };
          $8_1 = ($18 | 0) == ($48 | 0);
          $18 = $18 + 1 | 0;
          if (!$8_1) {
           continue
          }
          break;
         };
         break block10;
        }
        while (1) {
         $59 = Math_imul($18, 73856093);
         $17 = $12_1;
         while (1) {
          $49 = $59 ^ Math_imul($17, 19349663);
          $8_1 = $16;
          $11_1 = $10_1;
          while (1) {
           $65 = $23 + ((($8_1 ^ $49) >>> 0) % ($29 >>> 0) << 2) | 0;
           $51 = HEAP32[$65 >> 2];
           $27 = $51 - 1 | 0;
           HEAP32[$65 >> 2] = $27;
           if (($37 | 0) >= ($51 | 0)) {
            HEAP32[$39 + ($27 << 2) >> 2] = $34
           }
           $8_1 = $8_1 + 83492791 | 0;
           $11_1 = $11_1 - 1 | 0;
           if ($11_1) {
            continue
           }
           break;
          };
          $8_1 = ($17 | 0) != ($50 | 0);
          $17 = $17 + 1 | 0;
          if ($8_1) {
           continue
          }
          break;
         };
         $8_1 = ($18 | 0) == ($48 | 0);
         $18 = $18 + 1 | 0;
         if (!$8_1) {
          continue
         }
         break;
        };
       }
       $34 = $34 + 1 | 0;
       if (($35 | 0) != ($34 | 0)) {
        continue
       }
       break;
      };
      if (!($13_1 & 1)) {
       break block12
      }
      block13 : {
       if (($29 | 0) <= 0) {
        break block13
       }
       $11_1 = HEAP32[$23 >> 2];
       $8_1 = 1;
       if ($29 >>> 0 >= 4) {
        $16 = 0;
        $8_1 = $19;
        while (1) {
         $10_1 = $8_1 - 12 | 0;
         $13_1 = HEAP32[$10_1 >> 2] + $11_1 | 0;
         HEAP32[$10_1 >> 2] = $13_1;
         $10_1 = $8_1 - 8 | 0;
         $13_1 = $13_1 + HEAP32[$10_1 >> 2] | 0;
         HEAP32[$10_1 >> 2] = $13_1;
         $10_1 = $8_1 - 4 | 0;
         $13_1 = $13_1 + HEAP32[$10_1 >> 2] | 0;
         HEAP32[$10_1 >> 2] = $13_1;
         $11_1 = $13_1 + HEAP32[$8_1 >> 2] | 0;
         HEAP32[$8_1 >> 2] = $11_1;
         $8_1 = $8_1 + 16 | 0;
         $16 = $16 + 4 | 0;
         if (($47 | 0) != ($16 | 0)) {
          continue
         }
         break;
        };
        $8_1 = $16 + 1 | 0;
       }
       if (!$30) {
        break block13
       }
       $8_1 = $23 + ($8_1 << 2) | 0;
       $16 = $30;
       while (1) {
        $11_1 = HEAP32[$8_1 >> 2] + $11_1 | 0;
        HEAP32[$8_1 >> 2] = $11_1;
        $8_1 = $8_1 + 4 | 0;
        $16 = $16 - 1 | 0;
        if ($16) {
         continue
        }
        break;
       };
      }
      $13_1 = 0;
      if (($37 | 0) >= HEAP32[$38 >> 2]) {
       continue
      }
      break;
     };
     break block2;
    }
    if (($29 | 0) > 0) {
     $16 = $29 & 3;
     $11_1 = HEAP32[$23 >> 2];
     $8_1 = 1;
     if ($29 >>> 0 >= 4) {
      $8_1 = $23 + 16 | 0;
      $12_1 = $29 & 2147483644;
      while (1) {
       $10_1 = $11_1;
       $11_1 = $8_1 - 12 | 0;
       $10_1 = $10_1 + HEAP32[$11_1 >> 2] | 0;
       HEAP32[$11_1 >> 2] = $10_1;
       $11_1 = $8_1 - 8 | 0;
       $10_1 = $10_1 + HEAP32[$11_1 >> 2] | 0;
       HEAP32[$11_1 >> 2] = $10_1;
       $11_1 = $8_1 - 4 | 0;
       $10_1 = $10_1 + HEAP32[$11_1 >> 2] | 0;
       HEAP32[$11_1 >> 2] = $10_1;
       $11_1 = $10_1 + HEAP32[$8_1 >> 2] | 0;
       HEAP32[$8_1 >> 2] = $11_1;
       $8_1 = $8_1 + 16 | 0;
       $27 = $27 + 4 | 0;
       if (($12_1 | 0) != ($27 | 0)) {
        continue
       }
       break;
      };
      $8_1 = $27 + 1 | 0;
     }
     if ($16) {
      $8_1 = $23 + ($8_1 << 2) | 0;
      while (1) {
       $11_1 = HEAP32[$8_1 >> 2] + $11_1 | 0;
       HEAP32[$8_1 >> 2] = $11_1;
       $8_1 = $8_1 + 4 | 0;
       $16 = $16 - 1 | 0;
       if ($16) {
        continue
       }
       break;
      };
     }
     if (($37 | 0) >= HEAP32[$38 >> 2]) {
      break block12
     }
     break block2;
    }
    if (($37 | 0) < HEAP32[$38 >> 2]) {
     break block2
    }
   }
   $13_1 = 0;
   if (($20 | 0) <= 0) {
    break block2
   }
   $17 = HEAP32[301];
   if (($17 | 0) <= 0) {
    break block2
   }
   $59 = HEAP32[303];
   $48 = HEAP32[302];
   $50 = HEAP32[284];
   $47 = HEAP32[309];
   $49 = HEAP32[308];
   $65 = HEAP32[311];
   $51 = HEAP32[310];
   $12_1 = 0;
   while (1) {
    $16 = $12_1 << 2;
    $58 = $16 + $51 | 0;
    block14 : {
     if (HEAP32[$58 >> 2] < 0) {
      break block14
     }
     $8_1 = $33 + Math_imul($12_1, 12) | 0;
     $25 = HEAPF32[$8_1 + 8 >> 2];
     $28 = HEAPF32[$8_1 + 4 >> 2];
     $55 = HEAPF32[$8_1 >> 2];
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $55)));
     block15 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $8_1 = ~~$7_1;
       break block15;
      }
      $8_1 = -2147483648;
     }
     $11_1 = Math_imul($8_1, 73856093);
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $28)));
     block16 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $8_1 = ~~$7_1;
       break block16;
      }
      $8_1 = -2147483648;
     }
     $11_1 = $11_1 ^ Math_imul($8_1, 19349663);
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $25)));
     block17 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $8_1 = ~~$7_1;
       break block17;
      }
      $8_1 = -2147483648;
     }
     $10_1 = ((($11_1 ^ Math_imul($8_1, 83492791)) >>> 0) % ($29 >>> 0) << 2) + $23 | 0;
     $8_1 = HEAP32[$10_1 >> 2];
     $54 = $10_1 + 4 | 0;
     $34 = HEAP32[$54 >> 2];
     if (($8_1 | 0) >= ($34 | 0)) {
      break block14
     }
     if (($13_1 | 0) >= ($17 | 0)) {
      break block14
     }
     $18 = $16 + $49 | 0;
     $16 = $13_1;
     while (1) {
      $10_1 = HEAP32[$39 + ($8_1 << 2) >> 2];
      $30 = HEAP32[$65 + ($10_1 << 2) >> 2];
      $19 = HEAP32[$58 >> 2];
      block18 : {
       if (($30 | 0) == ($19 | 0)) {
        break block18
       }
       $10_1 = $46 + Math_imul($10_1, 12) | 0;
       $35 = HEAP32[$10_1 + 4 >> 2];
       $11_1 = $33 + Math_imul($35, 12) | 0;
       $37 = HEAP32[$10_1 >> 2];
       $27 = $33 + Math_imul($37, 12) | 0;
       $21 = HEAPF32[$27 >> 2];
       $22 = Math_fround(HEAPF32[$11_1 >> 2] - $21);
       $38 = HEAP32[$10_1 + 8 >> 2];
       $10_1 = $33 + Math_imul($38, 12) | 0;
       $24 = HEAPF32[$27 + 4 >> 2];
       $61 = Math_fround(HEAPF32[$10_1 + 4 >> 2] - $24);
       $32 = Math_fround(HEAPF32[$11_1 + 4 >> 2] - $24);
       $36 = Math_fround(HEAPF32[$10_1 >> 2] - $21);
       $9_1 = Math_fround(Math_fround($22 * $61) - Math_fround($32 * $36));
       $7_1 = HEAPF32[$27 + 8 >> 2];
       $62 = Math_fround(HEAPF32[$10_1 + 8 >> 2] - $7_1);
       $63 = Math_fround(HEAPF32[$11_1 + 8 >> 2] - $7_1);
       $14 = Math_fround(Math_fround($32 * $62) - Math_fround($63 * $61));
       $15 = Math_fround(Math_fround($63 * $36) - Math_fround($22 * $62));
       $64 = Math_fround(Math_fround($9_1 * $9_1) + Math_fround(Math_fround($14 * $14) + Math_fround($15 * $15)));
       if ($64 < Math_fround(1.0000000168623835e-16)) {
        break block18
       }
       $7_1 = Math_fround($25 - $7_1);
       $21 = Math_fround($55 - $21);
       $24 = Math_fround($28 - $24);
       $60 = Math_fround(Math_fround(Math_fround($7_1 * $9_1) + Math_fround(Math_fround($21 * $14) + Math_fround($24 * $15))) / Math_fround(Math_sqrt($64)));
       $42 = Math_fround(Math_abs($60));
       if ($45 < $42) {
        break block18
       }
       $22 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($24 * $22) - Math_fround($21 * $32)) * $9_1) + Math_fround(Math_fround(Math_fround(Math_fround($7_1 * $32) - Math_fround($24 * $63)) * $14) + Math_fround(Math_fround(Math_fround($21 * $63) - Math_fround($7_1 * $22)) * $15))) / $64);
       if ($22 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $21 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($21 * $61) - Math_fround($24 * $36)) * $9_1) + Math_fround(Math_fround(Math_fround(Math_fround($24 * $62) - Math_fround($7_1 * $61)) * $14) + Math_fround(Math_fround(Math_fround($7_1 * $36) - Math_fround($21 * $62)) * $15))) / $64);
       if ($21 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $24 = Math_fround(Math_fround(Math_fround(1.0) - $21) - $22);
       if ($24 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $10_1 = HEAP32[$18 >> 2];
       $69 = HEAP32[$18 + 4 >> 2];
       if (($10_1 | 0) < ($69 | 0)) {
        $27 = $10_1 + 1 | 0;
        $11_1 = $47 + ($10_1 << 2) | 0;
        $10_1 = 0;
        while (1) {
         block19 : {
          $66 = $10_1;
          $10_1 = HEAP32[$11_1 >> 2];
          $67 = ($10_1 | 0) == ($38 | 0) | (($10_1 | 0) == ($37 | 0) | ($10_1 | 0) == ($35 | 0));
          $10_1 = $67 ? 1 : $66;
          if ($67) {
           break block19
          }
          $11_1 = $11_1 + 4 | 0;
          $67 = ($27 | 0) < ($69 | 0);
          $27 = $27 + 1 | 0;
          if ($67) {
           continue
          }
         }
         break;
        };
        if ($10_1) {
         break block18
        }
       }
       $7_1 = $60 >= Math_fround(0.0) ? Math_fround(1.0) : Math_fround(-1.0);
       block20 : {
        if (($19 ^ $30) >>> 0 < 16) {
         break block20
        }
        if (!$50) {
         break block20
        }
        if (!($9($55, $28, $25, $68 + 4 | 0) < Math_fround(1.0))) {
         break block20
        }
        $9_1 = ($19 | 0) > ($30 | 0) ^ Math_fround(Math_fround(Math_fround($14 * HEAPF32[$68 + 4 >> 2]) + Math_fround($15 * HEAPF32[$68 + 8 >> 2])) + Math_fround($9_1 * HEAPF32[$68 + 12 >> 2])) > Math_fround(0.0) ? Math_fround(-1.0) : Math_fround(1.0);
        $13_1 = $9_1 != $7_1;
        $7_1 = $13_1 ? $9_1 : $7_1;
        $42 = $13_1 ? Math_fround(-$42) : $42;
       }
       $13_1 = $48 + ($16 << 4) | 0;
       HEAP32[$13_1 >> 2] = $12_1;
       HEAP32[$13_1 + 4 >> 2] = $37;
       HEAP32[$13_1 + 8 >> 2] = $35;
       HEAP32[$13_1 + 12 >> 2] = $38;
       $13_1 = $16 + 1 | 0;
       HEAP32[312] = $13_1;
       $16 = $59 + Math_imul($16, 20) | 0;
       HEAPF32[$16 >> 2] = $24;
       $9_1 = Math_fround($42 + Math_fround(7.999999797903001e-04));
       HEAPF32[$16 + 16 >> 2] = $9_1 < $26 ? $9_1 : $26;
       HEAPF32[$16 + 12 >> 2] = $7_1;
       HEAPF32[$16 + 8 >> 2] = $22;
       HEAPF32[$16 + 4 >> 2] = $21;
       $34 = HEAP32[$54 >> 2];
       $16 = $13_1;
      }
      $8_1 = $8_1 + 1 | 0;
      if (($34 | 0) <= ($8_1 | 0)) {
       break block14
      }
      if (($16 | 0) < ($17 | 0)) {
       continue
      }
      break;
     };
    }
    $12_1 = $12_1 + 1 | 0;
    if (($20 | 0) <= ($12_1 | 0)) {
     break block2
    }
    if (($13_1 | 0) < ($17 | 0)) {
     continue
    }
    break;
   };
  }
  $62 = Math_fround(Math_fround(1.0) / $57);
  block21 : {
   if (($1_1 | 0) <= 0) {
    $34 = HEAP32[322];
    $63 = Math_fround(0.0);
    $61 = Math_fround(0.0);
    break block21;
   }
   $6_1 = Math_fround($57 * $6_1);
   $75 = Math_fround($57 * $57);
   $64 = Math_fround(Math_fround(1.0) / $75);
   $65 = $1_1 - 1 | 0;
   $45 = Math_fround($62 * Math_fround(Math_fround(1.0) / Math_fround(Math_fround($57 * $4_1) + Math_fround(1.0))));
   $82 = Math_fround($2_1 * Math_fround(.800000011920929));
   $83 = Math_fround($57 * Math_fround(.004000000189989805));
   $84 = Math_fround($57 * Math_fround(.019999999552965164));
   $85 = Math_fround($57 * $3_1);
   $61 = Math_fround(0.0);
   $63 = Math_fround(0.0);
   $59 = 0;
   while (1) {
    if (($20 | 0) > 0) {
     $8_1 = 0;
     $30 = HEAP32[272];
     $27 = HEAP32[273];
     $16 = HEAP32[267];
     $19 = HEAP32[266];
     $29 = HEAP32[265];
     $33 = HEAP32[264];
     while (1) {
      $12_1 = $8_1 + $29 | 0;
      $10_1 = $8_1 + $33 | 0;
      HEAPF32[$12_1 >> 2] = HEAPF32[$10_1 >> 2];
      $17 = $12_1 + 4 | 0;
      $11_1 = $10_1 + 4 | 0;
      HEAPF32[$17 >> 2] = HEAPF32[$11_1 >> 2];
      $34 = $12_1 + 8 | 0;
      $23 = $10_1 + 8 | 0;
      HEAPF32[$34 >> 2] = HEAPF32[$23 >> 2];
      $13_1 = $8_1 + $19 | 0;
      block22 : {
       if (HEAPF32[$16 >> 2] <= Math_fround(0.0)) {
        HEAP32[$13_1 >> 2] = 0;
        HEAP32[$13_1 + 8 >> 2] = 0;
        HEAP32[$13_1 + 4 >> 2] = 0;
        break block22;
       }
       $18 = $13_1 + 8 | 0;
       HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] - $85;
       $0_1 = Math_fround(HEAPF32[$10_1 >> 2] + Math_fround($57 * HEAPF32[$13_1 >> 2]));
       HEAPF32[$10_1 >> 2] = $0_1;
       HEAPF32[$11_1 >> 2] = HEAPF32[$11_1 >> 2] + Math_fround($57 * HEAPF32[$13_1 + 4 >> 2]);
       HEAPF32[$23 >> 2] = HEAPF32[$23 >> 2] + Math_fround($57 * HEAPF32[$18 >> 2]);
       $3_1 = Math_fround($57 * HEAPF32[$27 >> 2]);
       if (!($3_1 > Math_fround(0.0))) {
        break block22
       }
       $4_1 = $0_1;
       $3_1 = $3_1 > Math_fround(.8999999761581421) ? Math_fround(.8999999761581421) : $3_1;
       $13_1 = $8_1 + $30 | 0;
       $0_1 = Math_fround($3_1 * Math_fround(HEAPF32[$13_1 >> 2] - $0_1));
       HEAPF32[$10_1 >> 2] = $4_1 + $0_1;
       HEAPF32[$12_1 >> 2] = HEAPF32[$12_1 >> 2] + $0_1;
       $4_1 = HEAPF32[$11_1 >> 2];
       $0_1 = Math_fround($3_1 * Math_fround(HEAPF32[$13_1 + 4 >> 2] - $4_1));
       HEAPF32[$11_1 >> 2] = $4_1 + $0_1;
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] + $0_1;
       $0_1 = $3_1;
       $3_1 = HEAPF32[$23 >> 2];
       $0_1 = Math_fround($0_1 * Math_fround(HEAPF32[$13_1 + 8 >> 2] - $3_1));
       HEAPF32[$23 >> 2] = $3_1 + $0_1;
       HEAPF32[$34 >> 2] = HEAPF32[$34 >> 2] + $0_1;
      }
      $8_1 = $8_1 + 12 | 0;
      $16 = $16 + 4 | 0;
      $27 = $27 + 4 | 0;
      $20 = $20 - 1 | 0;
      if ($20) {
       continue
      }
      break;
     };
    }
    $16 = HEAP32[262];
    $30 = ($16 | 0) <= 0;
    if (!$30) {
     $70 = Math_fround($75 * HEAPF32[258]);
     $23 = HEAP32[267];
     $34 = HEAP32[264];
     $17 = HEAP32[268];
     $26 = HEAPF32[256];
     $11_1 = HEAP32[314];
     $8_1 = HEAP32[269];
     $10_1 = $16;
     while (1) {
      $0_1 = HEAPF32[$8_1 + 20 >> 2];
      block23 : {
       if ($0_1 <= Math_fround(0.0)) {
        break block23
       }
       $0_1 = Math_fround($0_1 * Math_fround($70 * HEAPF32[$8_1 + 16 >> 2]));
       $3_1 = Math_fround(-$0_1);
       $4_1 = Math_fround($26 * HEAPF32[$11_1 >> 2]);
       $43 = $0_1 < $4_1 ? $0_1 : $3_1 > $4_1 ? $3_1 : $4_1;
       HEAPF32[$11_1 >> 2] = $43;
       $13_1 = $11_1 + 4 | 0;
       $4_1 = Math_fround($26 * HEAPF32[$13_1 >> 2]);
       $44 = $0_1 < $4_1 ? $0_1 : $3_1 > $4_1 ? $3_1 : $4_1;
       HEAPF32[$13_1 >> 2] = $44;
       $13_1 = $11_1 + 8 | 0;
       $4_1 = Math_fround($26 * HEAPF32[$13_1 >> 2]);
       $0_1 = $0_1 < $4_1 ? $0_1 : $3_1 > $4_1 ? $3_1 : $4_1;
       HEAPF32[$13_1 >> 2] = $0_1;
       $3_1 = HEAPF32[$8_1 >> 2];
       $4_1 = HEAPF32[$8_1 + 4 >> 2];
       $7_1 = Math_fround($3_1 + $4_1);
       $18 = HEAP32[$17 + 4 >> 2];
       $13_1 = $34 + Math_imul($18, 12) | 0;
       $28 = HEAPF32[$13_1 >> 2];
       $19 = HEAP32[$17 >> 2];
       $20 = $34 + Math_imul($19, 12) | 0;
       $52 = HEAPF32[$20 >> 2];
       $27 = HEAP32[$17 + 8 >> 2];
       $12_1 = $34 + Math_imul($27, 12) | 0;
       $22 = HEAPF32[$12_1 >> 2];
       $21 = Math_fround(Math_fround(Math_fround($3_1 * $28) - Math_fround($7_1 * $52)) + Math_fround($4_1 * $22));
       $32 = HEAPF32[$13_1 + 4 >> 2];
       $40 = HEAPF32[$20 + 4 >> 2];
       $36 = HEAPF32[$12_1 + 4 >> 2];
       $24 = Math_fround(Math_fround(Math_fround($3_1 * $32) - Math_fround($7_1 * $40)) + Math_fround($4_1 * $36));
       $41 = HEAPF32[$13_1 + 8 >> 2];
       $31 = HEAPF32[$20 + 8 >> 2];
       $53 = HEAPF32[$12_1 + 8 >> 2];
       $25 = Math_fround(Math_fround(Math_fround($3_1 * $41) - Math_fround($7_1 * $31)) + Math_fround($4_1 * $53));
       $71 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($21 * $21) + Math_fround($24 * $24)) + Math_fround($25 * $25))));
       if ($71 < Math_fround(9.999999974752427e-07)) {
        break block23
       }
       $9_1 = HEAPF32[$8_1 + 8 >> 2];
       $14 = HEAPF32[$8_1 + 12 >> 2];
       $15 = Math_fround($9_1 + $14);
       $28 = Math_fround(Math_fround(Math_fround($9_1 * $28) - Math_fround($15 * $52)) + Math_fround($14 * $22));
       $22 = Math_fround(Math_fround(Math_fround($9_1 * $32) - Math_fround($15 * $40)) + Math_fround($14 * $36));
       $32 = Math_fround(Math_fround(Math_fround($9_1 * $41) - Math_fround($15 * $31)) + Math_fround($14 * $53));
       $53 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($28 * $28) + Math_fround($22 * $22)) + Math_fround($32 * $32))));
       if ($53 < Math_fround(9.999999974752427e-07)) {
        break block23
       }
       $36 = HEAPF32[$23 + ($27 << 2) >> 2];
       $41 = HEAPF32[$23 + ($18 << 2) >> 2];
       $56 = $40;
       $44 = Math_fround($44 / $53);
       $40 = Math_fround(Math_fround($0_1 * $24) + Math_fround($22 * $44));
       $15 = Math_fround(-$15);
       $53 = $24;
       $24 = Math_fround($43 / $71);
       $22 = Math_fround(Math_fround($0_1 * $22) + Math_fround($53 * $24));
       $43 = HEAPF32[$23 + ($19 << 2) >> 2];
       HEAPF32[$20 + 4 >> 2] = $56 + Math_fround(Math_fround(Math_fround($40 * $15) - Math_fround($7_1 * $22)) * $43);
       $56 = $31;
       $31 = Math_fround(Math_fround($0_1 * $25) + Math_fround($32 * $44));
       $25 = Math_fround(Math_fround($0_1 * $32) + Math_fround($25 * $24));
       HEAPF32[$20 + 8 >> 2] = $56 + Math_fround($43 * Math_fround(Math_fround($31 * $15) - Math_fround($7_1 * $25)));
       $32 = Math_fround(Math_fround($0_1 * $21) + Math_fround($28 * $44));
       $0_1 = Math_fround(Math_fround($0_1 * $28) + Math_fround($21 * $24));
       HEAPF32[$20 >> 2] = $52 + Math_fround($43 * Math_fround(Math_fround($32 * $15) - Math_fround($7_1 * $0_1)));
       HEAPF32[$13_1 + 4 >> 2] = Math_fround($41 * Math_fround(Math_fround($3_1 * $22) + Math_fround($9_1 * $40))) + HEAPF32[$13_1 + 4 >> 2];
       HEAPF32[$13_1 + 8 >> 2] = Math_fround($41 * Math_fround(Math_fround($3_1 * $25) + Math_fround($9_1 * $31))) + HEAPF32[$13_1 + 8 >> 2];
       HEAPF32[$13_1 >> 2] = Math_fround($41 * Math_fround(Math_fround($3_1 * $0_1) + Math_fround($9_1 * $32))) + HEAPF32[$13_1 >> 2];
       HEAPF32[$12_1 + 4 >> 2] = Math_fround($36 * Math_fround(Math_fround($4_1 * $22) + Math_fround($14 * $40))) + HEAPF32[$12_1 + 4 >> 2];
       HEAPF32[$12_1 + 8 >> 2] = Math_fround($36 * Math_fround(Math_fround($4_1 * $25) + Math_fround($14 * $31))) + HEAPF32[$12_1 + 8 >> 2];
       HEAPF32[$12_1 >> 2] = Math_fround($36 * Math_fround(Math_fround($4_1 * $0_1) + Math_fround($14 * $32))) + HEAPF32[$12_1 >> 2];
      }
      $8_1 = $8_1 + 24 | 0;
      $11_1 = $11_1 + 12 | 0;
      $17 = $17 + 12 | 0;
      $10_1 = $10_1 - 1 | 0;
      if ($10_1) {
       continue
      }
      break;
     };
    }
    $34 = HEAP32[263];
    $29 = ($34 | 0) <= 0;
    block24 : {
     if ($29) {
      break block24
     }
     $8_1 = HEAP32[315];
     $0_1 = HEAPF32[257];
     if ($0_1 <= Math_fround(0.0)) {
      $17 = $34 & 3;
      $19 = 0;
      if ($34 >>> 0 >= 4) {
       $13_1 = $34 & 2147483644;
       $11_1 = $8_1;
       while (1) {
        HEAP32[$11_1 >> 2] = 0;
        HEAP32[$11_1 + 4 >> 2] = 0;
        $10_1 = $11_1 + 8 | 0;
        HEAP32[$10_1 >> 2] = 0;
        HEAP32[$10_1 + 4 >> 2] = 0;
        $10_1 = $11_1 + 16 | 0;
        HEAP32[$10_1 >> 2] = 0;
        HEAP32[$10_1 + 4 >> 2] = 0;
        HEAP32[$11_1 + 32 >> 2] = 0;
        HEAP32[$11_1 + 44 >> 2] = 0;
        $10_1 = $11_1 + 24 | 0;
        HEAP32[$10_1 >> 2] = 0;
        HEAP32[$10_1 + 4 >> 2] = 0;
        $10_1 = $11_1 + 36 | 0;
        HEAP32[$10_1 >> 2] = 0;
        HEAP32[$10_1 + 4 >> 2] = 0;
        $11_1 = $11_1 + 48 | 0;
        $19 = $19 + 4 | 0;
        if (($13_1 | 0) != ($19 | 0)) {
         continue
        }
        break;
       };
      }
      if (!$17) {
       break block24
      }
      $8_1 = Math_imul($19, 12) + $8_1 | 0;
      while (1) {
       HEAP32[$8_1 >> 2] = 0;
       HEAP32[$8_1 + 4 >> 2] = 0;
       HEAP32[$8_1 + 8 >> 2] = 0;
       $8_1 = $8_1 + 12 | 0;
       $17 = $17 - 1 | 0;
       if ($17) {
        continue
       }
       break;
      };
      break block24;
     }
     $20 = HEAP32[264];
     $23 = HEAP32[267];
     $11_1 = HEAP32[270];
     $17 = HEAP32[271];
     $12_1 = $34;
     while (1) {
      $3_1 = Math_fround($0_1 * HEAPF32[$8_1 >> 2]);
      HEAPF32[$8_1 >> 2] = $3_1;
      $13_1 = $8_1 + 4 | 0;
      HEAPF32[$13_1 >> 2] = $0_1 * HEAPF32[$13_1 >> 2];
      $10_1 = $8_1 + 8 | 0;
      HEAPF32[$10_1 >> 2] = $0_1 * HEAPF32[$10_1 >> 2];
      $19 = HEAP32[$11_1 >> 2];
      $18 = $20 + Math_imul($19, 12) | 0;
      $4_1 = $3_1;
      $3_1 = Math_fround(HEAPF32[$23 + ($19 << 2) >> 2] * HEAPF32[$17 >> 2]);
      HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + Math_fround($4_1 * $3_1);
      $19 = $18 + 4 | 0;
      HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($3_1 * HEAPF32[$13_1 >> 2]);
      $18 = $18 + 8 | 0;
      HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + Math_fround($3_1 * HEAPF32[$10_1 >> 2]);
      $19 = HEAP32[$11_1 + 4 >> 2];
      $18 = $20 + Math_imul($19, 12) | 0;
      $3_1 = Math_fround(HEAPF32[$23 + ($19 << 2) >> 2] * HEAPF32[$17 + 4 >> 2]);
      HEAPF32[$18 >> 2] = Math_fround(HEAPF32[$8_1 >> 2] * $3_1) + HEAPF32[$18 >> 2];
      $19 = $18 + 4 | 0;
      HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($3_1 * HEAPF32[$13_1 >> 2]);
      $18 = $18 + 8 | 0;
      HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + Math_fround($3_1 * HEAPF32[$10_1 >> 2]);
      $19 = HEAP32[$11_1 + 8 >> 2];
      $18 = $20 + Math_imul($19, 12) | 0;
      $3_1 = Math_fround(HEAPF32[$23 + ($19 << 2) >> 2] * HEAPF32[$17 + 8 >> 2]);
      HEAPF32[$18 >> 2] = Math_fround(HEAPF32[$8_1 >> 2] * $3_1) + HEAPF32[$18 >> 2];
      $19 = $18 + 4 | 0;
      HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($3_1 * HEAPF32[$13_1 >> 2]);
      $18 = $18 + 8 | 0;
      HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + Math_fround($3_1 * HEAPF32[$10_1 >> 2]);
      $19 = HEAP32[$11_1 + 12 >> 2];
      $18 = $20 + Math_imul($19, 12) | 0;
      $3_1 = Math_fround(HEAPF32[$23 + ($19 << 2) >> 2] * HEAPF32[$17 + 12 >> 2]);
      HEAPF32[$18 >> 2] = Math_fround(HEAPF32[$8_1 >> 2] * $3_1) + HEAPF32[$18 >> 2];
      $19 = $18 + 4 | 0;
      HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($3_1 * HEAPF32[$13_1 >> 2]);
      $13_1 = $18 + 8 | 0;
      HEAPF32[$13_1 >> 2] = HEAPF32[$13_1 >> 2] + Math_fround($3_1 * HEAPF32[$10_1 >> 2]);
      $17 = $17 + 20 | 0;
      $8_1 = $8_1 + 12 | 0;
      $11_1 = $11_1 + 16 | 0;
      $12_1 = $12_1 - 1 | 0;
      if ($12_1) {
       continue
      }
      break;
     };
    }
    if (!$30) {
     $86 = HEAPF32[280];
     $71 = HEAPF32[281];
     $76 = HEAPF32[282];
     $77 = HEAPF32[283];
     $87 = HEAPF32[278];
     $88 = HEAPF32[279];
     $23 = HEAP32[264];
     $17 = HEAP32[267];
     $27 = HEAP32[314];
     $11_1 = HEAP32[269];
     $8_1 = HEAP32[268];
     $13_1 = $16;
     while (1) {
      $12_1 = HEAP32[$8_1 >> 2];
      $41 = HEAPF32[$17 + ($12_1 << 2) >> 2];
      $10_1 = HEAP32[$8_1 + 4 >> 2];
      $44 = HEAPF32[$17 + ($10_1 << 2) >> 2];
      $20 = HEAP32[$8_1 + 8 >> 2];
      $52 = HEAPF32[$17 + ($20 << 2) >> 2];
      block25 : {
       if (Math_fround(Math_fround($41 + $44) + $52) <= Math_fround(0.0)) {
        break block25
       }
       $0_1 = HEAPF32[$11_1 + 20 >> 2];
       if ($0_1 <= Math_fround(0.0)) {
        break block25
       }
       $70 = Math_fround($0_1 * HEAPF32[$11_1 + 16 >> 2]);
       $0_1 = HEAPF32[$11_1 >> 2];
       $18 = $11_1 + 4 | 0;
       $7_1 = HEAPF32[$18 >> 2];
       $9_1 = Math_fround($0_1 + $7_1);
       $10_1 = $23 + Math_imul($10_1, 12) | 0;
       $40 = HEAPF32[$10_1 >> 2];
       $12_1 = $23 + Math_imul($12_1, 12) | 0;
       $31 = HEAPF32[$12_1 >> 2];
       $20 = $23 + Math_imul($20, 12) | 0;
       $32 = HEAPF32[$20 >> 2];
       $21 = Math_fround(Math_fround(Math_fround($0_1 * $40) - Math_fround($9_1 * $31)) + Math_fround($7_1 * $32));
       $43 = HEAPF32[$10_1 + 4 >> 2];
       $4_1 = HEAPF32[$12_1 + 4 >> 2];
       $36 = HEAPF32[$20 + 4 >> 2];
       $24 = Math_fround(Math_fround(Math_fround($0_1 * $43) - Math_fround($9_1 * $4_1)) + Math_fround($7_1 * $36));
       $26 = HEAPF32[$10_1 + 8 >> 2];
       $3_1 = HEAPF32[$12_1 + 8 >> 2];
       $14 = HEAPF32[$20 + 8 >> 2];
       $25 = Math_fround(Math_fround(Math_fround($0_1 * $26) - Math_fround($9_1 * $3_1)) + Math_fround($7_1 * $14));
       $28 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($21 * $21) + Math_fround($24 * $24)) + Math_fround($25 * $25))));
       block26 : {
        if ($28 < Math_fround(9.999999974752427e-07)) {
         break block26
        }
        $56 = $7_1;
        $7_1 = Math_fround($52 * $7_1);
        $53 = $0_1;
        $0_1 = Math_fround($44 * $0_1);
        $15 = $9_1;
        $9_1 = Math_fround($41 * Math_fround(-$9_1));
        $15 = Math_fround(Math_fround($56 * $7_1) + Math_fround(Math_fround($53 * $0_1) - Math_fround($15 * $9_1)));
        if ($15 <= Math_fround(0.0)) {
         break block26
        }
        $3_1 = Math_fround($28 + Math_fround(-1.0));
        $4_1 = Math_fround($64 / Math_fround(Math_fround($70 * $87) * ($3_1 < Math_fround(0.0) ? $77 : Math_fround(1.0))));
        $14 = HEAPF32[$27 >> 2];
        $26 = Math_fround(Math_fround(Math_fround(-$3_1) - Math_fround($4_1 * $14)) / Math_fround($15 + $4_1));
        if ($71 < Math_fround($3_1 + Math_fround($15 * $26))) {
         $26 = Math_fround(Math_fround($71 - $3_1) / $15)
        }
        HEAPF32[$27 >> 2] = $14 + $26;
        $3_1 = Math_fround($26 / $28);
        $4_1 = Math_fround($25 * $3_1);
        HEAPF32[$12_1 + 8 >> 2] = Math_fround($9_1 * $4_1) + HEAPF32[$12_1 + 8 >> 2];
        $15 = Math_fround($24 * $3_1);
        HEAPF32[$12_1 + 4 >> 2] = Math_fround($9_1 * $15) + HEAPF32[$12_1 + 4 >> 2];
        $3_1 = Math_fround($21 * $3_1);
        HEAPF32[$12_1 >> 2] = HEAPF32[$12_1 >> 2] + Math_fround($9_1 * $3_1);
        HEAPF32[$10_1 + 8 >> 2] = Math_fround($0_1 * $4_1) + HEAPF32[$10_1 + 8 >> 2];
        HEAPF32[$10_1 + 4 >> 2] = Math_fround($0_1 * $15) + HEAPF32[$10_1 + 4 >> 2];
        HEAPF32[$10_1 >> 2] = Math_fround($0_1 * $3_1) + HEAPF32[$10_1 >> 2];
        $14 = Math_fround(Math_fround($7_1 * $4_1) + HEAPF32[$20 + 8 >> 2]);
        HEAPF32[$20 + 8 >> 2] = $14;
        $36 = Math_fround(Math_fround($7_1 * $15) + HEAPF32[$20 + 4 >> 2]);
        HEAPF32[$20 + 4 >> 2] = $36;
        $32 = Math_fround(Math_fround($7_1 * $3_1) + HEAPF32[$20 >> 2]);
        HEAPF32[$20 >> 2] = $32;
        $26 = HEAPF32[$10_1 + 8 >> 2];
        $3_1 = HEAPF32[$12_1 + 8 >> 2];
        $43 = HEAPF32[$10_1 + 4 >> 2];
        $4_1 = HEAPF32[$12_1 + 4 >> 2];
        $40 = HEAPF32[$10_1 >> 2];
        $31 = HEAPF32[$12_1 >> 2];
       }
       $19 = $11_1 + 8 | 0;
       $9_1 = HEAPF32[$19 >> 2];
       $33 = $11_1 + 12 | 0;
       $0_1 = HEAPF32[$33 >> 2];
       $15 = Math_fround($9_1 + $0_1);
       $21 = Math_fround(Math_fround($14 * $0_1) + Math_fround(Math_fround($26 * $9_1) - Math_fround($3_1 * $15)));
       $7_1 = Math_fround(Math_fround($32 * $0_1) + Math_fround(Math_fround($40 * $9_1) - Math_fround($31 * $15)));
       $24 = Math_fround(Math_fround($36 * $0_1) + Math_fround(Math_fround($43 * $9_1) - Math_fround($4_1 * $15)));
       $56 = Math_fround(Math_sqrt(Math_fround(Math_fround($21 * $21) + Math_fround(Math_fround($7_1 * $7_1) + Math_fround($24 * $24)))));
       block27 : {
        if ($56 < Math_fround(9.999999974752427e-07)) {
         break block27
        }
        $25 = Math_fround($52 * $0_1);
        $28 = Math_fround($44 * $9_1);
        $22 = Math_fround($41 * Math_fround(-$15));
        $53 = Math_fround(Math_fround($0_1 * $25) + Math_fround(Math_fround($9_1 * $28) - Math_fround($15 * $22)));
        if ($53 <= Math_fround(0.0)) {
         break block27
        }
        $0_1 = Math_fround($56 + Math_fround(-1.0));
        $3_1 = Math_fround($64 / Math_fround(Math_fround($70 * $88) * ($0_1 < Math_fround(0.0) ? $77 : Math_fround(1.0))));
        $35 = $27 + 4 | 0;
        $4_1 = HEAPF32[$35 >> 2];
        $9_1 = Math_fround(Math_fround(Math_fround(-$0_1) - Math_fround($3_1 * $4_1)) / Math_fround($53 + $3_1));
        if (Math_fround($0_1 + Math_fround($53 * $9_1)) > $76) {
         $9_1 = Math_fround(Math_fround($76 - $0_1) / $53)
        }
        HEAPF32[$35 >> 2] = $4_1 + $9_1;
        $0_1 = Math_fround($9_1 / $56);
        $3_1 = Math_fround($24 * $0_1);
        HEAPF32[$12_1 + 4 >> 2] = Math_fround($22 * $3_1) + HEAPF32[$12_1 + 4 >> 2];
        $4_1 = Math_fround($21 * $0_1);
        HEAPF32[$12_1 + 8 >> 2] = Math_fround($22 * $4_1) + HEAPF32[$12_1 + 8 >> 2];
        $0_1 = Math_fround($7_1 * $0_1);
        HEAPF32[$12_1 >> 2] = HEAPF32[$12_1 >> 2] + Math_fround($22 * $0_1);
        HEAPF32[$10_1 + 4 >> 2] = Math_fround($28 * $3_1) + HEAPF32[$10_1 + 4 >> 2];
        HEAPF32[$10_1 + 8 >> 2] = Math_fround($28 * $4_1) + HEAPF32[$10_1 + 8 >> 2];
        HEAPF32[$10_1 >> 2] = Math_fround($28 * $0_1) + HEAPF32[$10_1 >> 2];
        $36 = Math_fround(Math_fround($25 * $3_1) + HEAPF32[$20 + 4 >> 2]);
        HEAPF32[$20 + 4 >> 2] = $36;
        $14 = Math_fround(Math_fround($25 * $4_1) + HEAPF32[$20 + 8 >> 2]);
        HEAPF32[$20 + 8 >> 2] = $14;
        $32 = Math_fround(Math_fround($25 * $0_1) + HEAPF32[$20 >> 2]);
        HEAPF32[$20 >> 2] = $32;
        $9_1 = HEAPF32[$19 >> 2];
        $0_1 = HEAPF32[$33 >> 2];
        $15 = Math_fround($9_1 + $0_1);
        $26 = HEAPF32[$10_1 + 8 >> 2];
        $3_1 = HEAPF32[$12_1 + 8 >> 2];
        $21 = Math_fround(Math_fround($14 * $0_1) + Math_fround(Math_fround($9_1 * $26) - Math_fround($15 * $3_1)));
        $43 = HEAPF32[$10_1 + 4 >> 2];
        $4_1 = HEAPF32[$12_1 + 4 >> 2];
        $24 = Math_fround(Math_fround($36 * $0_1) + Math_fround(Math_fround($9_1 * $43) - Math_fround($15 * $4_1)));
        $40 = HEAPF32[$10_1 >> 2];
        $31 = HEAPF32[$12_1 >> 2];
        $7_1 = Math_fround(Math_fround($32 * $0_1) + Math_fround(Math_fround($9_1 * $40) - Math_fround($15 * $31)));
       }
       $25 = HEAPF32[$11_1 >> 2];
       $28 = HEAPF32[$18 >> 2];
       $22 = Math_fround($25 + $28);
       $3_1 = Math_fround(Math_fround($14 * $28) + Math_fround(Math_fround($26 * $25) - Math_fround($3_1 * $22)));
       $26 = Math_fround(Math_fround($21 * $28) + Math_fround($0_1 * $3_1));
       $14 = Math_fround(Math_fround($32 * $28) + Math_fround(Math_fround($40 * $25) - Math_fround($31 * $22)));
       $32 = Math_fround(Math_fround($7_1 * $28) + Math_fround($0_1 * $14));
       $31 = $0_1;
       $0_1 = Math_fround(Math_fround($36 * $28) + Math_fround(Math_fround($43 * $25) - Math_fround($4_1 * $22)));
       $4_1 = Math_fround(Math_fround($24 * $28) + Math_fround($31 * $0_1));
       $15 = Math_fround(-$15);
       $28 = Math_fround(Math_fround($3_1 * $15) - Math_fround($21 * $22));
       $36 = Math_fround(Math_fround($14 * $15) - Math_fround($7_1 * $22));
       $15 = Math_fround(Math_fround($0_1 * $15) - Math_fround($24 * $22));
       $22 = Math_fround(Math_fround($21 * $25) + Math_fround($9_1 * $3_1));
       $40 = Math_fround(Math_fround($7_1 * $25) + Math_fround($9_1 * $14));
       $9_1 = Math_fround(Math_fround($24 * $25) + Math_fround($9_1 * $0_1));
       $25 = Math_fround(Math_fround($52 * Math_fround(Math_fround($26 * $26) + Math_fround(Math_fround($32 * $32) + Math_fround($4_1 * $4_1)))) + Math_fround(Math_fround($41 * Math_fround(Math_fround($28 * $28) + Math_fround(Math_fround($36 * $36) + Math_fround($15 * $15)))) + Math_fround($44 * Math_fround(Math_fround($22 * $22) + Math_fround(Math_fround($40 * $40) + Math_fround($9_1 * $9_1))))));
       if ($25 <= Math_fround(9.999999960041972e-13)) {
        break block25
       }
       $7_1 = Math_fround(-Math_fround(Math_fround($21 * $3_1) + Math_fround(Math_fround($7_1 * $14) + Math_fround($24 * $0_1))));
       $18 = $27 + 8 | 0;
       $3_1 = HEAPF32[$18 >> 2];
       $0_1 = Math_fround($64 / Math_fround($70 * $86));
       $0_1 = Math_fround(Math_fround($7_1 - Math_fround($3_1 * $0_1)) / Math_fround($25 + $0_1));
       HEAPF32[$18 >> 2] = $3_1 + $0_1;
       $3_1 = Math_fround($41 * $0_1);
       HEAPF32[$12_1 + 4 >> 2] = HEAPF32[$12_1 + 4 >> 2] + Math_fround($15 * $3_1);
       HEAPF32[$12_1 + 8 >> 2] = HEAPF32[$12_1 + 8 >> 2] + Math_fround($28 * $3_1);
       HEAPF32[$12_1 >> 2] = HEAPF32[$12_1 >> 2] + Math_fround($36 * $3_1);
       $3_1 = Math_fround($44 * $0_1);
       HEAPF32[$10_1 + 4 >> 2] = Math_fround($9_1 * $3_1) + HEAPF32[$10_1 + 4 >> 2];
       HEAPF32[$10_1 + 8 >> 2] = Math_fround($22 * $3_1) + HEAPF32[$10_1 + 8 >> 2];
       HEAPF32[$10_1 >> 2] = Math_fround($40 * $3_1) + HEAPF32[$10_1 >> 2];
       $0_1 = Math_fround($52 * $0_1);
       HEAPF32[$20 + 4 >> 2] = Math_fround($4_1 * $0_1) + HEAPF32[$20 + 4 >> 2];
       HEAPF32[$20 + 8 >> 2] = Math_fround($26 * $0_1) + HEAPF32[$20 + 8 >> 2];
       HEAPF32[$20 >> 2] = Math_fround($32 * $0_1) + HEAPF32[$20 >> 2];
      }
      $11_1 = $11_1 + 24 | 0;
      $8_1 = $8_1 + 12 | 0;
      $27 = $27 + 12 | 0;
      $13_1 = $13_1 - 1 | 0;
      if ($13_1) {
       continue
      }
      break;
     };
    }
    if (!$29) {
     $19 = HEAP32[315];
     $23 = HEAP32[267];
     $17 = HEAP32[264];
     $8_1 = HEAP32[271];
     $11_1 = HEAP32[270];
     while (1) {
      $4_1 = HEAPF32[$8_1 >> 2];
      $12_1 = HEAP32[$11_1 >> 2];
      $18 = $23 + ($12_1 << 2) | 0;
      $27 = $8_1 + 4 | 0;
      $7_1 = HEAPF32[$27 >> 2];
      $20 = HEAP32[$11_1 + 4 >> 2];
      $29 = $23 + ($20 << 2) | 0;
      $33 = $8_1 + 8 | 0;
      $9_1 = HEAPF32[$33 >> 2];
      $10_1 = HEAP32[$11_1 + 8 >> 2];
      $35 = $23 + ($10_1 << 2) | 0;
      $37 = $8_1 + 12 | 0;
      $14 = HEAPF32[$37 >> 2];
      $13_1 = HEAP32[$11_1 + 12 >> 2];
      $38 = $23 + ($13_1 << 2) | 0;
      $0_1 = Math_fround(Math_fround(Math_fround(Math_fround($4_1 * Math_fround($4_1 * HEAPF32[$18 >> 2])) + Math_fround($7_1 * Math_fround($7_1 * HEAPF32[$29 >> 2]))) + Math_fround($9_1 * Math_fround($9_1 * HEAPF32[$35 >> 2]))) + Math_fround($14 * Math_fround($14 * HEAPF32[$38 >> 2])));
      block28 : {
       if ($0_1 <= Math_fround(0.0)) {
        break block28
       }
       $3_1 = HEAPF32[$8_1 + 16 >> 2];
       if ($3_1 <= Math_fround(0.0)) {
        break block28
       }
       $13_1 = $17 + Math_imul($13_1, 12) | 0;
       $21 = HEAPF32[$13_1 >> 2];
       $10_1 = $17 + Math_imul($10_1, 12) | 0;
       $24 = HEAPF32[$10_1 >> 2];
       $12_1 = $17 + Math_imul($12_1, 12) | 0;
       $25 = HEAPF32[$12_1 >> 2];
       $20 = $17 + Math_imul($20, 12) | 0;
       $28 = HEAPF32[$20 >> 2];
       $22 = HEAPF32[$13_1 + 4 >> 2];
       $32 = HEAPF32[$10_1 + 4 >> 2];
       $36 = HEAPF32[$12_1 + 4 >> 2];
       $41 = HEAPF32[$20 + 4 >> 2];
       $15 = Math_fround($64 / $3_1);
       $26 = Math_fround(Math_fround(-1.0) / Math_fround($0_1 + $15));
       $39 = $19 + 8 | 0;
       $3_1 = HEAPF32[$39 >> 2];
       $0_1 = Math_fround($26 * Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($4_1 * HEAPF32[$12_1 + 8 >> 2]) + Math_fround($7_1 * HEAPF32[$20 + 8 >> 2])) + Math_fround($9_1 * HEAPF32[$10_1 + 8 >> 2])) + Math_fround($14 * HEAPF32[$13_1 + 8 >> 2])) + Math_fround($15 * $3_1)));
       HEAPF32[$39 >> 2] = $3_1 + $0_1;
       $3_1 = Math_fround(Math_fround(Math_fround(Math_fround($4_1 * $36) + Math_fround($7_1 * $41)) + Math_fround($9_1 * $32)) + Math_fround($14 * $22));
       $39 = $19 + 4 | 0;
       $22 = HEAPF32[$39 >> 2];
       $3_1 = Math_fround($26 * Math_fround($3_1 + Math_fround($15 * $22)));
       HEAPF32[$39 >> 2] = $22 + $3_1;
       $4_1 = Math_fround(Math_fround(Math_fround(Math_fround($4_1 * $25) + Math_fround($7_1 * $28)) + Math_fround($9_1 * $24)) + Math_fround($14 * $21));
       $7_1 = HEAPF32[$19 >> 2];
       $4_1 = Math_fround($26 * Math_fround($4_1 + Math_fround($15 * $7_1)));
       HEAPF32[$19 >> 2] = $7_1 + $4_1;
       $9_1 = HEAPF32[$37 >> 2];
       $14 = HEAPF32[$33 >> 2];
       $15 = HEAPF32[$27 >> 2];
       $26 = HEAPF32[$38 >> 2];
       $21 = HEAPF32[$35 >> 2];
       $24 = HEAPF32[$29 >> 2];
       $7_1 = Math_fround(HEAPF32[$18 >> 2] * HEAPF32[$8_1 >> 2]);
       HEAPF32[$12_1 + 4 >> 2] = Math_fround($3_1 * $7_1) + HEAPF32[$12_1 + 4 >> 2];
       HEAPF32[$12_1 + 8 >> 2] = Math_fround($0_1 * $7_1) + HEAPF32[$12_1 + 8 >> 2];
       HEAPF32[$12_1 >> 2] = Math_fround($4_1 * $7_1) + HEAPF32[$12_1 >> 2];
       $7_1 = Math_fround($24 * $15);
       HEAPF32[$20 + 4 >> 2] = Math_fround($3_1 * $7_1) + HEAPF32[$20 + 4 >> 2];
       HEAPF32[$20 + 8 >> 2] = Math_fround($0_1 * $7_1) + HEAPF32[$20 + 8 >> 2];
       HEAPF32[$20 >> 2] = Math_fround($4_1 * $7_1) + HEAPF32[$20 >> 2];
       $7_1 = Math_fround($21 * $14);
       HEAPF32[$10_1 + 4 >> 2] = Math_fround($3_1 * $7_1) + HEAPF32[$10_1 + 4 >> 2];
       HEAPF32[$10_1 + 8 >> 2] = Math_fround($0_1 * $7_1) + HEAPF32[$10_1 + 8 >> 2];
       HEAPF32[$10_1 >> 2] = Math_fround($4_1 * $7_1) + HEAPF32[$10_1 >> 2];
       $7_1 = $3_1;
       $3_1 = Math_fround($26 * $9_1);
       HEAPF32[$13_1 + 4 >> 2] = Math_fround($7_1 * $3_1) + HEAPF32[$13_1 + 4 >> 2];
       HEAPF32[$13_1 + 8 >> 2] = Math_fround($0_1 * $3_1) + HEAPF32[$13_1 + 8 >> 2];
       HEAPF32[$13_1 >> 2] = Math_fround($4_1 * $3_1) + HEAPF32[$13_1 >> 2];
      }
      $19 = $19 + 12 | 0;
      $8_1 = $8_1 + 20 | 0;
      $11_1 = $11_1 + 16 | 0;
      $34 = $34 - 1 | 0;
      if ($34) {
       continue
      }
      break;
     };
    }
    if (!$30) {
     $8_1 = $16 + 1 | 0;
     while (1) {
      $13($8_1 - 2 | 0, $84);
      $8_1 = $8_1 - 1 | 0;
      if ($8_1 >>> 0 > 1) {
       continue
      }
      break;
     };
    }
    $10_1 = HEAP32[262];
    if (($10_1 | 0) > 0) {
     $8_1 = 0;
     while (1) {
      $13($8_1, Math_fround(0.0));
      $8_1 = $8_1 + 1 | 0;
      $10_1 = HEAP32[262];
      if (($8_1 | 0) < ($10_1 | 0)) {
       continue
      }
      break;
     };
    }
    $13_1 = HEAP32[312];
    if (($13_1 | 0) > 0) {
     $8_1 = HEAP32[265];
     $12_1 = HEAP32[267];
     $16 = HEAP32[264];
     $17 = HEAP32[303];
     $11_1 = HEAP32[302];
     while (1) {
      $39 = HEAP32[$11_1 + 8 >> 2];
      $19 = Math_imul($39, 3);
      $46 = $19 << 2;
      $20 = $46 + $16 | 0;
      $48 = HEAP32[$11_1 + 4 >> 2];
      $30 = Math_imul($48, 3);
      $50 = $30 << 2;
      $23 = $50 + $16 | 0;
      $0_1 = HEAPF32[$23 >> 2];
      $3_1 = Math_fround(HEAPF32[$20 >> 2] - $0_1);
      $47 = HEAP32[$11_1 + 12 >> 2];
      $27 = Math_imul($47, 3);
      $49 = $27 + 1 << 2;
      $35 = $49 + $16 | 0;
      $51 = $30 + 1 << 2;
      $34 = $51 + $16 | 0;
      $9_1 = HEAPF32[$34 >> 2];
      $14 = Math_fround(HEAPF32[$35 >> 2] - $9_1);
      $58 = $19 + 1 << 2;
      $18 = $58 + $16 | 0;
      $15 = Math_fround(HEAPF32[$18 >> 2] - $9_1);
      $54 = $27 << 2;
      $37 = $54 + $16 | 0;
      $7_1 = Math_fround(HEAPF32[$37 >> 2] - $0_1);
      $26 = Math_fround(Math_fround($3_1 * $14) - Math_fround($15 * $7_1));
      $69 = $27 + 2 << 2;
      $38 = $69 + $16 | 0;
      $67 = $30 + 2 << 2;
      $30 = $67 + $16 | 0;
      $21 = HEAPF32[$30 >> 2];
      $24 = Math_fround(HEAPF32[$38 >> 2] - $21);
      $78 = $19 + 2 << 2;
      $19 = $16 + $78 | 0;
      $25 = Math_fround(HEAPF32[$19 >> 2] - $21);
      $4_1 = Math_fround(Math_fround($15 * $24) - Math_fround($25 * $14));
      $28 = Math_fround(Math_fround($25 * $7_1) - Math_fround($3_1 * $24));
      $22 = Math_fround(Math_fround($26 * $26) + Math_fround(Math_fround($4_1 * $4_1) + Math_fround($28 * $28)));
      block29 : {
       if ($22 < Math_fround(1.0000000168623835e-16)) {
        break block29
       }
       $22 = Math_fround(HEAPF32[$17 + 12 >> 2] / Math_fround(Math_sqrt($22)));
       $4_1 = Math_fround($4_1 * $22);
       $66 = HEAP32[$11_1 >> 2];
       $33 = Math_imul($66, 3);
       $79 = $33 << 2;
       $27 = $16 + $79 | 0;
       $32 = HEAPF32[$27 >> 2];
       $31 = Math_fround($32 - $0_1);
       $0_1 = HEAPF32[$17 + 4 >> 2];
       $31 = Math_fround($31 - Math_fround($0_1 * $3_1));
       $3_1 = HEAPF32[$17 + 8 >> 2];
       $31 = Math_fround($4_1 * Math_fround($31 - Math_fround($3_1 * $7_1)));
       $7_1 = Math_fround($28 * $22);
       $80 = $33 + 1 << 2;
       $29 = $16 + $80 | 0;
       $28 = HEAPF32[$29 >> 2];
       $31 = Math_fround($31 + Math_fround($7_1 * Math_fround(Math_fround(Math_fround($28 - $9_1) - Math_fround($0_1 * $15)) - Math_fround($3_1 * $14))));
       $9_1 = Math_fround($26 * $22);
       $81 = $33 + 2 << 2;
       $33 = $16 + $81 | 0;
       $22 = HEAPF32[$33 >> 2];
       $15 = Math_fround($31 + Math_fround($9_1 * Math_fround(Math_fround(Math_fround($22 - $21) - Math_fround($0_1 * $25)) - Math_fround($3_1 * $24))));
       $21 = HEAPF32[$17 + 16 >> 2];
       if ($15 >= $21) {
        break block29
       }
       $66 = $12_1 + ($66 << 2) | 0;
       $24 = HEAPF32[$66 >> 2];
       $14 = HEAPF32[$17 >> 2];
       $48 = $12_1 + ($48 << 2) | 0;
       $39 = $12_1 + ($39 << 2) | 0;
       $47 = $12_1 + ($47 << 2) | 0;
       $26 = Math_fround(Math_fround(Math_fround($24 + Math_fround($14 * Math_fround($14 * HEAPF32[$48 >> 2]))) + Math_fround($0_1 * Math_fround($0_1 * HEAPF32[$39 >> 2]))) + Math_fround($3_1 * Math_fround($3_1 * HEAPF32[$47 >> 2])));
       if ($26 <= Math_fround(0.0)) {
        break block29
       }
       $15 = Math_fround(Math_fround(Math_fround($21 - $15) / $26) * Math_fround(.5));
       $21 = Math_fround($24 * $15);
       HEAPF32[$29 >> 2] = $28 + Math_fround($7_1 * $21);
       HEAPF32[$27 >> 2] = $32 + Math_fround($4_1 * $21);
       HEAPF32[$33 >> 2] = $22 + Math_fround($9_1 * $21);
       $21 = Math_fround($15 * Math_fround(HEAPF32[$48 >> 2] * Math_fround(-$14)));
       HEAPF32[$23 >> 2] = HEAPF32[$23 >> 2] + Math_fround($4_1 * $21);
       HEAPF32[$34 >> 2] = HEAPF32[$34 >> 2] + Math_fround($7_1 * $21);
       HEAPF32[$30 >> 2] = Math_fround($9_1 * $21) + HEAPF32[$30 >> 2];
       $21 = Math_fround($15 * Math_fround(HEAPF32[$39 >> 2] * Math_fround(-$0_1)));
       HEAPF32[$20 >> 2] = HEAPF32[$20 >> 2] + Math_fround($4_1 * $21);
       HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + Math_fround($7_1 * $21);
       HEAPF32[$19 >> 2] = Math_fround($9_1 * $21) + HEAPF32[$19 >> 2];
       $15 = Math_fround($15 * Math_fround(HEAPF32[$47 >> 2] * Math_fround(-$3_1)));
       $21 = Math_fround(HEAPF32[$37 >> 2] + Math_fround($4_1 * $15));
       HEAPF32[$37 >> 2] = $21;
       $24 = Math_fround(HEAPF32[$35 >> 2] + Math_fround($7_1 * $15));
       HEAPF32[$35 >> 2] = $24;
       $15 = Math_fround(Math_fround($9_1 * $15) + HEAPF32[$38 >> 2]);
       HEAPF32[$38 >> 2] = $15;
       $25 = HEAPF32[$27 >> 2];
       $21 = Math_fround(Math_fround($25 - HEAPF32[$8_1 + $79 >> 2]) - Math_fround(Math_fround(Math_fround($14 * Math_fround(HEAPF32[$23 >> 2] - HEAPF32[$8_1 + $50 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$20 >> 2] - HEAPF32[$8_1 + $46 >> 2]))) + Math_fround($3_1 * Math_fround($21 - HEAPF32[$8_1 + $54 >> 2]))));
       $28 = HEAPF32[$29 >> 2];
       $24 = Math_fround(Math_fround($28 - HEAPF32[$8_1 + $80 >> 2]) - Math_fround(Math_fround(Math_fround($14 * Math_fround(HEAPF32[$34 >> 2] - HEAPF32[$8_1 + $51 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$18 >> 2] - HEAPF32[$8_1 + $58 >> 2]))) + Math_fround($3_1 * Math_fround($24 - HEAPF32[$8_1 + $49 >> 2]))));
       $22 = HEAPF32[$33 >> 2];
       $14 = Math_fround(Math_fround($22 - HEAPF32[$8_1 + $81 >> 2]) - Math_fround(Math_fround(Math_fround($14 * Math_fround(HEAPF32[$30 >> 2] - HEAPF32[$8_1 + $67 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$19 >> 2] - HEAPF32[$8_1 + $78 >> 2]))) + Math_fround($3_1 * Math_fround($15 - HEAPF32[$8_1 + $69 >> 2]))));
       $0_1 = Math_fround(Math_fround(Math_fround($4_1 * $21) + Math_fround($7_1 * $24)) + Math_fround($9_1 * $14));
       $3_1 = Math_fround(Math_fround(HEAPF32[$66 >> 2] * Math_fround(.30000001192092896)) / $26);
       HEAPF32[$29 >> 2] = $28 - Math_fround($3_1 * Math_fround($24 - Math_fround($7_1 * $0_1)));
       HEAPF32[$27 >> 2] = $25 - Math_fround($3_1 * Math_fround($21 - Math_fround($4_1 * $0_1)));
       HEAPF32[$33 >> 2] = $22 - Math_fround($3_1 * Math_fround($14 - Math_fround($9_1 * $0_1)));
      }
      $11_1 = $11_1 + 16 | 0;
      $17 = $17 + 20 | 0;
      $13_1 = $13_1 - 1 | 0;
      if ($13_1) {
       continue
      }
      break;
     };
    }
    $34 = 0;
    HEAP32[322] = 0;
    $20 = HEAP32[261];
    $48 = HEAP32[284];
    block30 : {
     if (!$48) {
      break block30
     }
     if (($20 | 0) > 0) {
      $8_1 = 0;
      $32 = Math_fround(HEAP32[287] - 1 | 0);
      $12_1 = HEAP32[286];
      $36 = Math_fround($12_1 - 1 | 0);
      $33 = HEAP32[285];
      $41 = Math_fround($33 - 1 | 0);
      $3_1 = HEAPF32[293];
      $44 = HEAPF32[290];
      $21 = HEAPF32[292];
      $52 = HEAPF32[289];
      $24 = HEAPF32[291];
      $40 = HEAPF32[288];
      $27 = HEAP32[274];
      $19 = HEAP32[313];
      $16 = HEAP32[275];
      $11_1 = HEAP32[276];
      $51 = HEAP32[265];
      $58 = HEAP32[264];
      $17 = HEAP32[267];
      $50 = $33 + 1 << 2;
      $54 = Math_imul($12_1, $33) << 2;
      $13_1 = $20;
      while (1) {
       block32 : {
        if (HEAPF32[$17 >> 2] <= Math_fround(0.0)) {
         break block32
        }
        $29 = $8_1 + $58 | 0;
        $4_1 = HEAPF32[$29 >> 2];
        $35 = $8_1 + $51 | 0;
        $0_1 = Math_fround($4_1 - HEAPF32[$35 >> 2]);
        $9_1 = Math_fround($0_1 * $0_1);
        $37 = $29 + 4 | 0;
        $7_1 = HEAPF32[$37 >> 2];
        $47 = $35 + 4 | 0;
        $0_1 = Math_fround($7_1 - HEAPF32[$47 >> 2]);
        $26 = Math_fround($9_1 + Math_fround($0_1 * $0_1));
        $38 = $29 + 8 | 0;
        $9_1 = HEAPF32[$38 >> 2];
        $49 = $35 + 8 | 0;
        $0_1 = Math_fround($9_1 - HEAPF32[$49 >> 2]);
        $0_1 = Math_fround(HEAPF32[$11_1 >> 2] - Math_fround(Math_sqrt(Math_fround($26 + Math_fround($0_1 * $0_1)))));
        if ($0_1 > Math_fround(0.0)) {
         HEAPF32[$11_1 >> 2] = $0_1;
         break block32;
        }
        $0_1 = Math_fround(9.0);
        $4_1 = Math_fround(Math_fround($4_1 - $40) * $24);
        block33 : {
         if (!($4_1 >= Math_fround(0.0))) {
          break block33
         }
         $7_1 = Math_fround(Math_fround($7_1 - $52) * $21);
         if (!($7_1 >= Math_fround(0.0))) {
          break block33
         }
         $9_1 = Math_fround(Math_fround($9_1 - $44) * $3_1);
         if (!($9_1 >= Math_fround(0.0))) {
          break block33
         }
         if (!($4_1 < $41)) {
          break block33
         }
         if (!($7_1 < $36)) {
          break block33
         }
         if (!($9_1 < $32)) {
          break block33
         }
         if (Math_fround(Math_abs($4_1)) < Math_fround(2147483648.0)) {
          $18 = ~~$4_1
         } else {
          $18 = -2147483648
         }
         $30 = $48 + ($18 << 2) | 0;
         if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
          $39 = ~~$7_1
         } else {
          $39 = -2147483648
         }
         if (Math_fround(Math_abs($9_1)) < Math_fround(2147483648.0)) {
          $23 = ~~$9_1
         } else {
          $23 = -2147483648
         }
         $30 = $30 + (Math_imul($33, $39 + Math_imul($23, $12_1) | 0) << 2) | 0;
         $46 = $30 + $54 | 0;
         $14 = HEAPF32[$46 >> 2];
         $0_1 = Math_fround($4_1 - Math_fround($18 | 0));
         $15 = Math_fround(HEAPF32[$46 + 4 >> 2] - $14);
         $26 = Math_fround($14 + Math_fround($0_1 * $15));
         $18 = $33 << 2;
         $31 = HEAPF32[$18 + $46 >> 2];
         $25 = Math_fround(HEAPF32[$46 + $50 >> 2] - $31);
         $14 = HEAPF32[$30 >> 2];
         $4_1 = Math_fround(HEAPF32[$30 + 4 >> 2] - $14);
         $22 = HEAPF32[$18 + $30 >> 2];
         $28 = Math_fround(HEAPF32[$30 + $50 >> 2] - $22);
         $56 = Math_fround($22 + Math_fround($0_1 * $28));
         $22 = Math_fround($14 + Math_fround($0_1 * $4_1));
         $14 = Math_fround($56 - $22);
         $7_1 = Math_fround($7_1 - Math_fround($39 | 0));
         $22 = Math_fround($22 + Math_fround($7_1 * $14));
         $56 = $26;
         $26 = Math_fround(Math_fround($31 + Math_fround($0_1 * $25)) - $26);
         $31 = Math_fround(Math_fround($56 + Math_fround($7_1 * $26)) - $22);
         $72 = Math_fround($3_1 * $31);
         $0_1 = Math_fround($9_1 - Math_fround($23 | 0));
         $73 = Math_fround($21 * Math_fround($14 + Math_fround($0_1 * Math_fround($26 - $14))));
         $4_1 = Math_fround($4_1 + Math_fround($7_1 * Math_fround($28 - $4_1)));
         $74 = Math_fround($24 * Math_fround($4_1 + Math_fround($0_1 * Math_fround(Math_fround($15 + Math_fround($7_1 * Math_fround($25 - $15))) - $4_1))));
         $0_1 = Math_fround($22 + Math_fround($0_1 * $31));
        }
        $4_1 = HEAPF32[$16 >> 2];
        $7_1 = HEAPF32[$19 >> 2];
        $9_1 = Math_fround($7_1 - $83);
        HEAPF32[$19 >> 2] = $9_1 < Math_fround(0.0) ? Math_fround(0.0) : $9_1;
        $4_1 = Math_fround(Math_fround($4_1 + $2_1) - $7_1);
        $4_1 = $4_1 > Math_fround(2.0000000949949026e-03) ? $4_1 : Math_fround(2.0000000949949026e-03);
        if ($4_1 <= $0_1) {
         HEAPF32[$11_1 >> 2] = Math_fround($0_1 - $4_1) * Math_fround(.699999988079071);
         break block32;
        }
        HEAP32[$11_1 >> 2] = 0;
        $34 = $34 + 1 | 0;
        HEAP32[322] = $34;
        $7_1 = Math_fround(Math_sqrt(Math_fround(Math_fround($72 * $72) + Math_fround(Math_fround($73 * $73) + Math_fround($74 * $74)))));
        if ($7_1 < Math_fround(9.999999974752427e-07)) {
         break block32
        }
        $9_1 = Math_fround(Math_fround(1.0) / $7_1);
        $7_1 = Math_fround($74 * $9_1);
        $14 = Math_fround($4_1 * Math_fround(.30000001192092896));
        $15 = Math_fround($14 - $0_1);
        $4_1 = Math_fround(Math_fround($4_1 - $0_1) * Math_fround(.20000000298023224));
        $0_1 = $0_1 < $14 ? ($4_1 < $15 ? $15 : $4_1) : $4_1;
        $0_1 = $0_1 > Math_fround(.019999999552965164) ? Math_fround(.019999999552965164) : $0_1;
        $4_1 = Math_fround(Math_fround($7_1 * $0_1) + HEAPF32[$29 >> 2]);
        HEAPF32[$29 >> 2] = $4_1;
        $14 = Math_fround($73 * $9_1);
        $15 = Math_fround(Math_fround($14 * $0_1) + HEAPF32[$37 >> 2]);
        HEAPF32[$37 >> 2] = $15;
        $9_1 = Math_fround($72 * $9_1);
        $26 = Math_fround(Math_fround($9_1 * $0_1) + HEAPF32[$38 >> 2]);
        HEAPF32[$38 >> 2] = $26;
        $25 = HEAPF32[$35 >> 2];
        $28 = Math_fround($4_1 - $25);
        $22 = HEAPF32[$47 >> 2];
        $31 = Math_fround($15 - $22);
        $43 = HEAPF32[$49 >> 2];
        $15 = Math_fround($26 - $43);
        $4_1 = Math_fround(Math_fround(Math_fround($7_1 * $28) + Math_fround($14 * $31)) + Math_fround($9_1 * $15));
        $15 = Math_fround($15 - Math_fround($9_1 * $4_1));
        $26 = $0_1 < $4_1 ? $0_1 : $4_1;
        if ($26 > Math_fround(0.0)) {
         HEAPF32[$47 >> 2] = $22 + Math_fround($14 * $26);
         HEAPF32[$35 >> 2] = $25 + Math_fround($7_1 * $26);
         HEAPF32[$49 >> 2] = $43 + Math_fround($9_1 * $26);
        }
        $9_1 = Math_fround(1.0);
        $7_1 = Math_fround($28 - Math_fround($7_1 * $4_1));
        $4_1 = Math_fround($31 - Math_fround($14 * $4_1));
        $14 = Math_fround(Math_sqrt(Math_fround(Math_fround($15 * $15) + Math_fround(Math_fround($7_1 * $7_1) + Math_fround($4_1 * $4_1)))));
        $0_1 = Math_fround($0_1 * HEAPF32[$27 >> 2]);
        if (!($14 <= $0_1)) {
         $9_1 = Math_fround(Math_fround($0_1 * Math_fround(.800000011920929)) / $14)
        }
        HEAPF32[$29 >> 2] = HEAPF32[$29 >> 2] - Math_fround($7_1 * $9_1);
        HEAPF32[$37 >> 2] = HEAPF32[$37 >> 2] - Math_fround($4_1 * $9_1);
        HEAPF32[$38 >> 2] = HEAPF32[$38 >> 2] - Math_fround($15 * $9_1);
       }
       $17 = $17 + 4 | 0;
       $8_1 = $8_1 + 12 | 0;
       $11_1 = $11_1 + 4 | 0;
       $16 = $16 + 4 | 0;
       $19 = $19 + 4 | 0;
       $27 = $27 + 4 | 0;
       $13_1 = $13_1 - 1 | 0;
       if ($13_1) {
        continue
       }
       break;
      };
     }
     if (($10_1 | 0) <= 0) {
      break block30
     }
     $28 = Math_fround(HEAP32[287] - 1 | 0);
     $13_1 = HEAP32[286];
     $22 = Math_fround($13_1 - 1 | 0);
     $27 = HEAP32[285];
     $32 = Math_fround($27 - 1 | 0);
     $3_1 = HEAPF32[293];
     $36 = HEAPF32[290];
     $15 = HEAPF32[292];
     $41 = HEAPF32[289];
     $26 = HEAPF32[291];
     $44 = HEAPF32[288];
     $29 = HEAP32[267];
     $33 = HEAP32[313];
     $35 = HEAP32[275];
     $37 = HEAP32[265];
     $16 = HEAP32[277];
     $38 = HEAP32[264];
     $8_1 = HEAP32[268];
     $50 = $27 + 1 << 2;
     $47 = Math_imul($13_1, $27) << 2;
     $12_1 = $10_1;
     while (1) {
      $49 = HEAP32[$8_1 >> 2];
      $11_1 = Math_imul($49, 12);
      $18 = $11_1 + $38 | 0;
      $0_1 = HEAPF32[$18 >> 2];
      $51 = HEAP32[$8_1 + 8 >> 2];
      $17 = Math_imul($51, 12);
      $30 = $17 + $38 | 0;
      $4_1 = HEAPF32[$30 >> 2];
      $58 = HEAP32[$8_1 + 4 >> 2];
      $23 = Math_imul($58, 12);
      $19 = $23 + $38 | 0;
      $7_1 = HEAPF32[$19 >> 2];
      block38 : {
       block37 : {
        $9_1 = HEAPF32[$16 >> 2];
        if (!($9_1 > Math_fround(0.0))) {
         $9_1 = Math_fround(Math_fround($0_1 + $7_1) + $4_1);
         $14 = Math_fround(Math_fround(HEAPF32[$18 + 8 >> 2] + HEAPF32[$19 + 8 >> 2]) + HEAPF32[$30 + 8 >> 2]);
         $7_1 = Math_fround(Math_fround(HEAPF32[$18 + 4 >> 2] + HEAPF32[$19 + 4 >> 2]) + HEAPF32[$30 + 4 >> 2]);
         break block37;
        }
        $24 = $9_1;
        $9_1 = Math_fround(Math_fround($0_1 + $7_1) + $4_1);
        $11_1 = $11_1 + $37 | 0;
        $23 = $23 + $37 | 0;
        $17 = $17 + $37 | 0;
        $0_1 = Math_fround(Math_fround(Math_fround($9_1 - HEAPF32[$11_1 >> 2]) - HEAPF32[$23 >> 2]) - HEAPF32[$17 >> 2]);
        $4_1 = Math_fround($0_1 * $0_1);
        $7_1 = Math_fround(Math_fround(HEAPF32[$18 + 4 >> 2] + HEAPF32[$19 + 4 >> 2]) + HEAPF32[$30 + 4 >> 2]);
        $0_1 = Math_fround(Math_fround(Math_fround($7_1 - HEAPF32[$11_1 + 4 >> 2]) - HEAPF32[$23 + 4 >> 2]) - HEAPF32[$17 + 4 >> 2]);
        $4_1 = Math_fround($4_1 + Math_fround($0_1 * $0_1));
        $14 = Math_fround(Math_fround(HEAPF32[$18 + 8 >> 2] + HEAPF32[$19 + 8 >> 2]) + HEAPF32[$30 + 8 >> 2]);
        $0_1 = Math_fround(Math_fround(Math_fround($14 - HEAPF32[$11_1 + 8 >> 2]) - HEAPF32[$23 + 8 >> 2]) - HEAPF32[$17 + 8 >> 2]);
        $0_1 = Math_fround($24 + Math_fround(Math_fround(Math_sqrt(Math_fround($4_1 + Math_fround($0_1 * $0_1)))) * Math_fround(-.3333333432674408)));
        if (!($0_1 > Math_fround(0.0))) {
         break block37
        }
        HEAPF32[$16 >> 2] = $0_1;
        break block38;
       }
       $0_1 = Math_fround(9.0);
       $4_1 = Math_fround(Math_fround(Math_fround($9_1 * Math_fround(.3333333432674408)) - $44) * $26);
       block39 : {
        if (!($4_1 >= Math_fround(0.0))) {
         break block39
        }
        $7_1 = Math_fround(Math_fround(Math_fround($7_1 * Math_fround(.3333333432674408)) - $41) * $15);
        if (!($7_1 >= Math_fround(0.0))) {
         break block39
        }
        $9_1 = Math_fround(Math_fround(Math_fround($14 * Math_fround(.3333333432674408)) - $36) * $3_1);
        if (!($9_1 >= Math_fround(0.0))) {
         break block39
        }
        if (!($4_1 < $32)) {
         break block39
        }
        if (!($7_1 < $22)) {
         break block39
        }
        if (!($9_1 < $28)) {
         break block39
        }
        if (Math_fround(Math_abs($4_1)) < Math_fround(2147483648.0)) {
         $23 = ~~$4_1
        } else {
         $23 = -2147483648
        }
        $17 = $48 + ($23 << 2) | 0;
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $39 = ~~$7_1
        } else {
         $39 = -2147483648
        }
        if (Math_fround(Math_abs($9_1)) < Math_fround(2147483648.0)) {
         $11_1 = ~~$9_1
        } else {
         $11_1 = -2147483648
        }
        $17 = $17 + (Math_imul($27, $39 + Math_imul($11_1, $13_1) | 0) << 2) | 0;
        $46 = $17 + $47 | 0;
        $14 = HEAPF32[$46 >> 2];
        $0_1 = Math_fround($4_1 - Math_fround($23 | 0));
        $55 = Math_fround(HEAPF32[$46 + 4 >> 2] - $14);
        $42 = Math_fround($14 + Math_fround($0_1 * $55));
        $23 = $27 << 2;
        $60 = HEAPF32[$23 + $46 >> 2];
        $21 = Math_fround(HEAPF32[$46 + $50 >> 2] - $60);
        $14 = HEAPF32[$17 >> 2];
        $4_1 = Math_fround(HEAPF32[$17 + 4 >> 2] - $14);
        $25 = HEAPF32[$17 + $23 >> 2];
        $24 = Math_fround(HEAPF32[$17 + $50 >> 2] - $25);
        $31 = Math_fround($25 + Math_fround($0_1 * $24));
        $25 = Math_fround($14 + Math_fround($0_1 * $4_1));
        $14 = Math_fround($31 - $25);
        $7_1 = Math_fround($7_1 - Math_fround($39 | 0));
        $25 = Math_fround($25 + Math_fround($7_1 * $14));
        $31 = $42;
        $42 = Math_fround(Math_fround($60 + Math_fround($0_1 * $21)) - $42);
        $52 = Math_fround(Math_fround($31 + Math_fround($7_1 * $42)) - $25);
        $60 = Math_fround($3_1 * $52);
        $0_1 = Math_fround($9_1 - Math_fround($11_1 | 0));
        $42 = Math_fround($15 * Math_fround($14 + Math_fround($0_1 * Math_fround($42 - $14))));
        $4_1 = Math_fround($4_1 + Math_fround($7_1 * Math_fround($24 - $4_1)));
        $55 = Math_fround($26 * Math_fround($4_1 + Math_fround($0_1 * Math_fround(Math_fround($55 + Math_fround($7_1 * Math_fround($21 - $55))) - $4_1))));
        $0_1 = Math_fround($25 + Math_fround($0_1 * $52));
       }
       $11_1 = $49 << 2;
       $23 = $58 << 2;
       $17 = $51 << 2;
       $4_1 = Math_fround($82 + Math_fround(Math_fround(Math_fround(Math_fround(Math_fround(Math_fround(HEAPF32[$11_1 + $35 >> 2] + HEAPF32[$23 + $35 >> 2]) + HEAPF32[$17 + $35 >> 2]) - HEAPF32[$11_1 + $33 >> 2]) - HEAPF32[$23 + $33 >> 2]) - HEAPF32[$17 + $33 >> 2]) * Math_fround(.3333333432674408)));
       if ($4_1 <= $0_1) {
        HEAPF32[$16 >> 2] = Math_fround($0_1 - $4_1) * Math_fround(.699999988079071);
        break block38;
       }
       HEAP32[$16 >> 2] = 0;
       $7_1 = Math_fround(Math_sqrt(Math_fround(Math_fround($60 * $60) + Math_fround(Math_fround($42 * $42) + Math_fround($55 * $55)))));
       if ($7_1 < Math_fround(9.999999974752427e-07)) {
        break block38
       }
       $9_1 = HEAPF32[$11_1 + $29 >> 2];
       $14 = HEAPF32[$23 + $29 >> 2];
       $21 = HEAPF32[$17 + $29 >> 2];
       $24 = Math_fround(Math_fround($9_1 + $14) + $21);
       if ($24 <= Math_fround(0.0)) {
        break block38
       }
       $31 = $9_1;
       $9_1 = Math_fround($4_1 * Math_fround(.30000001192092896));
       $25 = Math_fround($9_1 - $0_1);
       $4_1 = Math_fround(Math_fround($4_1 - $0_1) * Math_fround(.20000000298023224));
       $0_1 = $0_1 < $9_1 ? ($4_1 < $25 ? $25 : $4_1) : $4_1;
       $0_1 = Math_fround(($0_1 > Math_fround(.019999999552965164) ? Math_fround(.019999999552965164) : $0_1) * Math_fround(Math_fround(3.0) / Math_fround($7_1 * $24)));
       $4_1 = Math_fround($31 * $0_1);
       HEAPF32[$18 + 4 >> 2] = Math_fround($42 * $4_1) + HEAPF32[$18 + 4 >> 2];
       HEAPF32[$18 + 8 >> 2] = Math_fround($60 * $4_1) + HEAPF32[$18 + 8 >> 2];
       HEAPF32[$18 >> 2] = Math_fround($55 * $4_1) + HEAPF32[$18 >> 2];
       $4_1 = Math_fround($14 * $0_1);
       HEAPF32[$19 + 4 >> 2] = Math_fround($42 * $4_1) + HEAPF32[$19 + 4 >> 2];
       HEAPF32[$19 + 8 >> 2] = Math_fround($60 * $4_1) + HEAPF32[$19 + 8 >> 2];
       HEAPF32[$19 >> 2] = Math_fround($55 * $4_1) + HEAPF32[$19 >> 2];
       $0_1 = Math_fround($21 * $0_1);
       HEAPF32[$30 + 4 >> 2] = Math_fround($42 * $0_1) + HEAPF32[$30 + 4 >> 2];
       HEAPF32[$30 + 8 >> 2] = Math_fround($60 * $0_1) + HEAPF32[$30 + 8 >> 2];
       HEAPF32[$30 >> 2] = Math_fround($55 * $0_1) + HEAPF32[$30 >> 2];
      }
      $8_1 = $8_1 + 12 | 0;
      $16 = $16 + 4 | 0;
      $12_1 = $12_1 - 1 | 0;
      if ($12_1) {
       continue
      }
      break;
     };
    }
    if (($20 | 0) > 0) {
     $8_1 = 0;
     $19 = HEAP32[274];
     $17 = HEAP32[276];
     $23 = HEAP32[266];
     $18 = HEAP32[265];
     $30 = HEAP32[264];
     $11_1 = HEAP32[267];
     $27 = ($59 | 0) != ($65 | 0);
     $16 = $20;
     while (1) {
      block43 : {
       if (HEAPF32[$11_1 >> 2] <= Math_fround(0.0)) {
        break block43
       }
       $13_1 = $8_1 + $30 | 0;
       $12_1 = $8_1 + $18 | 0;
       $0_1 = HEAPF32[$12_1 >> 2];
       $9_1 = Math_fround(HEAPF32[$13_1 >> 2] - $0_1);
       $29 = $13_1 + 4 | 0;
       $33 = $12_1 + 4 | 0;
       $7_1 = Math_fround(HEAPF32[$29 >> 2] - HEAPF32[$33 >> 2]);
       $35 = $13_1 + 8 | 0;
       $12_1 = $12_1 + 8 | 0;
       $14 = Math_fround(HEAPF32[$35 >> 2] - HEAPF32[$12_1 >> 2]);
       $3_1 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($9_1 * $9_1) + Math_fround($7_1 * $7_1)) + Math_fround($14 * $14))));
       if ($6_1 < $3_1) {
        $4_1 = $0_1;
        $0_1 = Math_fround($6_1 / $3_1);
        $9_1 = Math_fround($9_1 * $0_1);
        HEAPF32[$13_1 >> 2] = $4_1 + $9_1;
        $7_1 = Math_fround($7_1 * $0_1);
        HEAPF32[$29 >> 2] = $7_1 + HEAPF32[$33 >> 2];
        $14 = Math_fround($14 * $0_1);
        HEAPF32[$35 >> 2] = $14 + HEAPF32[$12_1 >> 2];
        $3_1 = $6_1;
       }
       $0_1 = $45;
       if (HEAPF32[$17 >> 2] <= Math_fround(0.0)) {
        $0_1 = HEAPF32[$19 >> 2];
        $0_1 = Math_fround($45 * Math_fround(Math_fround(($0_1 < Math_fround(.75) ? $0_1 : Math_fround(.75)) * Math_fround(-.20000000298023224)) + Math_fround(1.0)));
       }
       $13_1 = $8_1 + $23 | 0;
       HEAPF32[$13_1 >> 2] = $9_1 * $0_1;
       HEAPF32[$13_1 + 8 >> 2] = $14 * $0_1;
       HEAPF32[$13_1 + 4 >> 2] = $7_1 * $0_1;
       if ($27) {
        break block43
       }
       $61 = $3_1 > $61 ? $3_1 : $61;
       $63 = Math_fround($63 + Math_fround($3_1 * $3_1));
      }
      $11_1 = $11_1 + 4 | 0;
      $8_1 = $8_1 + 12 | 0;
      $17 = $17 + 4 | 0;
      $19 = $19 + 4 | 0;
      $16 = $16 - 1 | 0;
      if ($16) {
       continue
      }
      break;
     };
    }
    block44 : {
     if (!($5_1 > Math_fround(0.0))) {
      break block44
     }
     if (($10_1 | 0) <= 0) {
      break block44
     }
     $19 = HEAP32[268];
     $12_1 = HEAP32[266];
     while (1) {
      $13_1 = $12_1 + Math_imul(HEAP32[$19 >> 2], 12) | 0;
      $3_1 = HEAPF32[$13_1 >> 2];
      $8_1 = $12_1 + Math_imul(HEAP32[$19 + 4 >> 2], 12) | 0;
      $16 = $12_1 + Math_imul(HEAP32[$19 + 8 >> 2], 12) | 0;
      $0_1 = Math_fround(Math_fround(Math_fround($3_1 + HEAPF32[$8_1 >> 2]) + HEAPF32[$16 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13_1 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $4_1 = HEAPF32[$13_1 + 4 >> 2];
      $3_1 = Math_fround(Math_fround(Math_fround($4_1 + HEAPF32[$8_1 + 4 >> 2]) + HEAPF32[$16 + 4 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13_1 + 4 >> 2] = $4_1 + Math_fround(Math_fround($3_1 - $4_1) * $5_1);
      $4_1 = HEAPF32[$8_1 >> 2];
      HEAPF32[$8_1 >> 2] = $4_1 + Math_fround(Math_fround($0_1 - $4_1) * $5_1);
      $4_1 = HEAPF32[$8_1 + 4 >> 2];
      HEAPF32[$8_1 + 4 >> 2] = $4_1 + Math_fround(Math_fround($3_1 - $4_1) * $5_1);
      $4_1 = HEAPF32[$16 >> 2];
      HEAPF32[$16 >> 2] = $4_1 + Math_fround(Math_fround($0_1 - $4_1) * $5_1);
      $0_1 = HEAPF32[$16 + 4 >> 2];
      HEAPF32[$16 + 4 >> 2] = $0_1 + Math_fround(Math_fround($3_1 - $0_1) * $5_1);
      $3_1 = HEAPF32[$13_1 + 8 >> 2];
      $0_1 = Math_fround(Math_fround(Math_fround($3_1 + HEAPF32[$8_1 + 8 >> 2]) + HEAPF32[$16 + 8 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$13_1 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $3_1 = HEAPF32[$8_1 + 8 >> 2];
      HEAPF32[$8_1 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $3_1 = HEAPF32[$16 + 8 >> 2];
      HEAPF32[$16 + 8 >> 2] = $3_1 + Math_fround(Math_fround($0_1 - $3_1) * $5_1);
      $19 = $19 + 12 | 0;
      $10_1 = $10_1 - 1 | 0;
      if ($10_1) {
       continue
      }
      break;
     };
    }
    $59 = $59 + 1 | 0;
    if (($59 | 0) != ($1_1 | 0)) {
     continue
    }
    break;
   };
   $13_1 = HEAP32[312];
  }
  HEAPF32[319] = $34 | 0;
  HEAPF32[318] = $13_1 | 0;
  HEAPF32[317] = $62 * $61;
  HEAPF32[316] = Math_fround($62 * Math_fround($62 * $63)) / Math_fround(($20 >>> 0 <= 1 ? 1 : $20) | 0);
  global$0 = $68 + 16 | 0;
  return 1264;
 }
 
 function $13($0_1, $1_1) {
  var $2_1 = Math_fround(0), $3_1 = 0, $4_1 = Math_fround(0), $5_1 = 0, $6_1 = Math_fround(0), $7_1 = Math_fround(0), $8_1 = Math_fround(0), $9_1 = Math_fround(0), $10_1 = Math_fround(0), $11_1 = Math_fround(0), $12_1 = Math_fround(0), $13_1 = Math_fround(0), $14 = 0, $15 = 0, $16 = 0, $17 = 0, $18 = 0, $19 = Math_fround(0), $20 = Math_fround(0), $21 = Math_fround(0), $22 = 0, $23 = 0, $24 = 0, $25 = 0, $26 = Math_fround(0);
  block : {
   $16 = HEAP32[269] + Math_imul($0_1, 24) | 0;
   if (HEAPF32[$16 + 20 >> 2] <= Math_fround(0.0)) {
    break block
   }
   $5_1 = HEAP32[267];
   $0_1 = HEAP32[268] + Math_imul($0_1, 12) | 0;
   $22 = HEAP32[$0_1 >> 2];
   $3_1 = $22 << 2;
   $23 = $5_1 + $3_1 | 0;
   $15 = $3_1;
   $3_1 = HEAP32[313];
   $17 = $15 + $3_1 | 0;
   $24 = HEAP32[$0_1 + 8 >> 2];
   $14 = $24 << 2;
   $25 = $14 + $5_1 | 0;
   $15 = $5_1;
   $0_1 = HEAP32[$0_1 + 4 >> 2];
   $5_1 = $0_1 << 2;
   $15 = $15 + $5_1 | 0;
   $14 = $3_1 + $14 | 0;
   $18 = $3_1 + $5_1 | 0;
   $26 = HEAPF32[282];
   $6_1 = HEAPF32[$16 >> 2];
   $7_1 = HEAPF32[$16 + 4 >> 2];
   $4_1 = Math_fround($6_1 + $7_1);
   $10_1 = Math_fround(HEAPF32[281] + Math_fround(1.0));
   $13_1 = Math_fround($10_1 * $10_1);
   $3_1 = HEAP32[264];
   $0_1 = $3_1 + Math_imul($0_1, 12) | 0;
   $5_1 = $3_1 + Math_imul($22, 12) | 0;
   $2_1 = HEAPF32[$5_1 >> 2];
   $3_1 = $3_1 + Math_imul($24, 12) | 0;
   $11_1 = HEAPF32[$3_1 >> 2];
   $19 = Math_fround(Math_fround(Math_fround($6_1 * HEAPF32[$0_1 >> 2]) - Math_fround($4_1 * $2_1)) + Math_fround($7_1 * $11_1));
   $12_1 = HEAPF32[$3_1 + 4 >> 2];
   $20 = Math_fround(Math_fround(Math_fround($6_1 * HEAPF32[$0_1 + 4 >> 2]) - Math_fround($4_1 * HEAPF32[$5_1 + 4 >> 2])) + Math_fround($7_1 * $12_1));
   $9_1 = HEAPF32[$3_1 + 8 >> 2];
   $21 = Math_fround(Math_fround(Math_fround($6_1 * HEAPF32[$0_1 + 8 >> 2]) - Math_fround($4_1 * HEAPF32[$5_1 + 8 >> 2])) + Math_fround($7_1 * $9_1));
   $8_1 = Math_fround(Math_fround(Math_fround($19 * $19) + Math_fround($20 * $20)) + Math_fround($21 * $21));
   block1 : {
    block2 : {
     if ($13_1 >= $8_1) {
      if ($8_1 >= Math_fround(.64000004529953)) {
       break block1
      }
      $10_1 = Math_fround(.800000011920929);
      if (!($8_1 < Math_fround(9.99999993922529e-09))) {
       break block2
      }
      break block1;
     }
     if (!($1_1 > Math_fround(0.0))) {
      break block2
     }
     if (!($8_1 > Math_fround($13_1 * Math_fround(1.0099999904632568)))) {
      break block2
     }
     $2_1 = Math_fround(HEAPF32[$17 >> 2] + $1_1);
     HEAPF32[$17 >> 2] = $2_1 > Math_fround(.006500000134110451) ? Math_fround(.006500000134110451) : $2_1;
     $2_1 = Math_fround(HEAPF32[$18 >> 2] + $1_1);
     HEAPF32[$18 >> 2] = $2_1 > Math_fround(.006500000134110451) ? Math_fround(.006500000134110451) : $2_1;
     $2_1 = Math_fround(HEAPF32[$14 >> 2] + $1_1);
     HEAPF32[$14 >> 2] = $2_1 > Math_fround(.006500000134110451) ? Math_fround(.006500000134110451) : $2_1;
     $2_1 = HEAPF32[$5_1 >> 2];
    }
    $12_1 = $6_1;
    $6_1 = Math_fround($6_1 * HEAPF32[$15 >> 2]);
    $9_1 = $4_1;
    $4_1 = Math_fround(HEAPF32[$23 >> 2] * Math_fround(-$4_1));
    $13_1 = $7_1;
    $7_1 = Math_fround($7_1 * HEAPF32[$25 >> 2]);
    $11_1 = Math_fround(Math_fround(Math_fround($12_1 * $6_1) - Math_fround($9_1 * $4_1)) + Math_fround($13_1 * $7_1));
    if ($11_1 <= Math_fround(0.0)) {
     $9_1 = HEAPF32[$3_1 + 8 >> 2];
     $12_1 = HEAPF32[$3_1 + 4 >> 2];
     $11_1 = HEAPF32[$3_1 >> 2];
     break block1;
    }
    $8_1 = Math_fround(Math_sqrt($8_1));
    $8_1 = Math_fround(Math_fround($10_1 - $8_1) / Math_fround($8_1 * $11_1));
    $10_1 = Math_fround($19 * $8_1);
    HEAPF32[$5_1 >> 2] = Math_fround($4_1 * $10_1) + $2_1;
    $2_1 = Math_fround($20 * $8_1);
    HEAPF32[$5_1 + 4 >> 2] = Math_fround($4_1 * $2_1) + HEAPF32[$5_1 + 4 >> 2];
    $13_1 = $4_1;
    $4_1 = Math_fround($21 * $8_1);
    HEAPF32[$5_1 + 8 >> 2] = Math_fround($13_1 * $4_1) + HEAPF32[$5_1 + 8 >> 2];
    HEAPF32[$0_1 >> 2] = Math_fround($6_1 * $10_1) + HEAPF32[$0_1 >> 2];
    HEAPF32[$0_1 + 4 >> 2] = Math_fround($6_1 * $2_1) + HEAPF32[$0_1 + 4 >> 2];
    HEAPF32[$0_1 + 8 >> 2] = Math_fround($6_1 * $4_1) + HEAPF32[$0_1 + 8 >> 2];
    $11_1 = Math_fround(Math_fround($7_1 * $10_1) + HEAPF32[$3_1 >> 2]);
    HEAPF32[$3_1 >> 2] = $11_1;
    $12_1 = Math_fround(Math_fround($7_1 * $2_1) + HEAPF32[$3_1 + 4 >> 2]);
    HEAPF32[$3_1 + 4 >> 2] = $12_1;
    $9_1 = Math_fround(Math_fround($7_1 * $4_1) + HEAPF32[$3_1 + 8 >> 2]);
    HEAPF32[$3_1 + 8 >> 2] = $9_1;
    $2_1 = HEAPF32[$5_1 >> 2];
   }
   $6_1 = HEAPF32[$16 + 8 >> 2];
   $7_1 = HEAPF32[$16 + 12 >> 2];
   $4_1 = Math_fround($6_1 + $7_1);
   $10_1 = Math_fround(Math_fround(Math_fround($6_1 * HEAPF32[$0_1 >> 2]) - Math_fround($4_1 * $2_1)) + Math_fround($7_1 * $11_1));
   $11_1 = Math_fround(Math_fround(Math_fround($6_1 * HEAPF32[$0_1 + 4 >> 2]) - Math_fround($4_1 * HEAPF32[$5_1 + 4 >> 2])) + Math_fround($7_1 * $12_1));
   $12_1 = Math_fround(Math_fround(Math_fround($6_1 * HEAPF32[$0_1 + 8 >> 2]) - Math_fround($4_1 * HEAPF32[$5_1 + 8 >> 2])) + Math_fround($7_1 * $9_1));
   $8_1 = Math_fround(Math_fround(Math_fround($10_1 * $10_1) + Math_fround($11_1 * $11_1)) + Math_fround($12_1 * $12_1));
   $2_1 = Math_fround($26 + Math_fround(1.0));
   $9_1 = Math_fround($2_1 * $2_1);
   block3 : {
    if ($8_1 <= $9_1) {
     if ($8_1 >= Math_fround(.64000004529953)) {
      break block
     }
     $2_1 = Math_fround(.800000011920929);
     if (!($8_1 < Math_fround(9.99999993922529e-09))) {
      break block3
     }
     break block;
    }
    if (!($1_1 > Math_fround(0.0))) {
     break block3
    }
    if (!($8_1 > Math_fround($9_1 * Math_fround(1.0099999904632568)))) {
     break block3
    }
    $9_1 = Math_fround(HEAPF32[$17 >> 2] + $1_1);
    HEAPF32[$17 >> 2] = $9_1 > Math_fround(.006500000134110451) ? Math_fround(.006500000134110451) : $9_1;
    $9_1 = Math_fround(HEAPF32[$18 >> 2] + $1_1);
    HEAPF32[$18 >> 2] = $9_1 > Math_fround(.006500000134110451) ? Math_fround(.006500000134110451) : $9_1;
    $1_1 = Math_fround(HEAPF32[$14 >> 2] + $1_1);
    HEAPF32[$14 >> 2] = $1_1 > Math_fround(.006500000134110451) ? Math_fround(.006500000134110451) : $1_1;
   }
   $1_1 = Math_fround($6_1 * HEAPF32[$15 >> 2]);
   $9_1 = Math_fround($6_1 * $1_1);
   $6_1 = Math_fround(HEAPF32[$23 >> 2] * Math_fround(-$4_1));
   $13_1 = $7_1;
   $7_1 = Math_fround($7_1 * HEAPF32[$25 >> 2]);
   $4_1 = Math_fround(Math_fround($9_1 - Math_fround($4_1 * $6_1)) + Math_fround($13_1 * $7_1));
   if ($4_1 <= Math_fround(0.0)) {
    break block
   }
   $13_1 = $2_1;
   $2_1 = Math_fround(Math_sqrt($8_1));
   $2_1 = Math_fround(Math_fround($13_1 - $2_1) / Math_fround($2_1 * $4_1));
   $4_1 = Math_fround($11_1 * $2_1);
   HEAPF32[$5_1 + 4 >> 2] = Math_fround($6_1 * $4_1) + HEAPF32[$5_1 + 4 >> 2];
   $8_1 = Math_fround($12_1 * $2_1);
   HEAPF32[$5_1 + 8 >> 2] = Math_fround($6_1 * $8_1) + HEAPF32[$5_1 + 8 >> 2];
   $2_1 = Math_fround($10_1 * $2_1);
   HEAPF32[$5_1 >> 2] = Math_fround($6_1 * $2_1) + HEAPF32[$5_1 >> 2];
   HEAPF32[$0_1 + 4 >> 2] = Math_fround($1_1 * $4_1) + HEAPF32[$0_1 + 4 >> 2];
   HEAPF32[$0_1 + 8 >> 2] = Math_fround($1_1 * $8_1) + HEAPF32[$0_1 + 8 >> 2];
   HEAPF32[$0_1 >> 2] = Math_fround($1_1 * $2_1) + HEAPF32[$0_1 >> 2];
   HEAPF32[$3_1 + 4 >> 2] = Math_fround($7_1 * $4_1) + HEAPF32[$3_1 + 4 >> 2];
   HEAPF32[$3_1 + 8 >> 2] = Math_fround($7_1 * $8_1) + HEAPF32[$3_1 + 8 >> 2];
   HEAPF32[$3_1 >> 2] = Math_fround($7_1 * $2_1) + HEAPF32[$3_1 >> 2];
  }
 }
 
 bufferView = HEAPU8;
 initActiveSegments(imports);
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
    bufferView = HEAPU8;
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
  "pulls": $11, 
  "step": $12
 };
}

export const make = () => asmFunc({});
