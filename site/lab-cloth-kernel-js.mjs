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
 
 function $12($0_1, $1_1, $2_1, $3_1, $4_1, $5_1, $6_1, $7_1, $8_1) {
  $0_1 = Math_fround($0_1);
  $1_1 = $1_1 | 0;
  $2_1 = Math_fround($2_1);
  $3_1 = Math_fround($3_1);
  $4_1 = Math_fround($4_1);
  $5_1 = Math_fround($5_1);
  $6_1 = Math_fround($6_1);
  $7_1 = Math_fround($7_1);
  $8_1 = Math_fround($8_1);
  var $9_1 = 0, $10_1 = Math_fround(0), $11_1 = 0, $12_1 = 0, $13_1 = 0, $14 = Math_fround(0), $15 = 0, $16 = Math_fround(0), $17 = 0, $18 = 0, $19 = 0, $20 = 0, $21 = 0, $22 = Math_fround(0), $23 = Math_fround(0), $24 = 0, $25 = Math_fround(0), $26 = Math_fround(0), $27 = Math_fround(0), $28 = 0, $29 = Math_fround(0), $30 = 0, $31 = 0, $32 = Math_fround(0), $33 = Math_fround(0), $34 = 0, $35 = 0, $36 = 0, $37 = Math_fround(0), $38 = 0, $39 = 0, $40 = Math_fround(0), $41 = 0, $42 = Math_fround(0), $43 = Math_fround(0), $44 = Math_fround(0), $45 = Math_fround(0), $46 = Math_fround(0), $47 = 0, $48 = 0, $49 = 0, $50 = 0, $51 = 0, $52 = 0, $53 = Math_fround(0), $54 = Math_fround(0), $55 = 0, $56 = Math_fround(0), $57 = Math_fround(0), $58 = Math_fround(0), $59 = 0, $60 = 0, $61 = Math_fround(0), $62 = Math_fround(0), $63 = Math_fround(0), $64 = Math_fround(0), $65 = 0, $66 = 0, $67 = 0, $68 = 0, $69 = 0, $70 = Math_fround(0), $71 = Math_fround(0), $72 = Math_fround(0), $73 = Math_fround(0), $74 = Math_fround(0), $75 = Math_fround(0), $76 = Math_fround(0), $77 = Math_fround(0), $78 = 0, $79 = 0, $80 = 0, $81 = 0, $82 = Math_fround(0), $83 = Math_fround(0), $84 = Math_fround(0), $85 = Math_fround(0), $86 = Math_fround(0), $87 = Math_fround(0), $88 = Math_fround(0);
  $68 = global$0 - 16 | 0;
  global$0 = $68;
  $21 = HEAP32[261];
  block : {
   if (($21 | 0) <= 0) {
    break block
   }
   $12_1 = $21 & 7;
   $17 = HEAP32[276];
   if ($21 >>> 0 >= 8) {
    $11_1 = $21 & 2147483640;
    $9_1 = $17;
    while (1) {
     HEAP32[$9_1 >> 2] = 0;
     HEAP32[$9_1 + 4 >> 2] = 0;
     $13_1 = $9_1 + 24 | 0;
     HEAP32[$13_1 >> 2] = 0;
     HEAP32[$13_1 + 4 >> 2] = 0;
     $13_1 = $9_1 + 16 | 0;
     HEAP32[$13_1 >> 2] = 0;
     HEAP32[$13_1 + 4 >> 2] = 0;
     $13_1 = $9_1 + 8 | 0;
     HEAP32[$13_1 >> 2] = 0;
     HEAP32[$13_1 + 4 >> 2] = 0;
     $9_1 = $9_1 + 32 | 0;
     $18 = $18 + 8 | 0;
     if (($11_1 | 0) != ($18 | 0)) {
      continue
     }
     break;
    };
   }
   if (!$12_1) {
    break block
   }
   $9_1 = $17 + ($18 << 2) | 0;
   while (1) {
    HEAP32[$9_1 >> 2] = 0;
    $9_1 = $9_1 + 4 | 0;
    $12_1 = $12_1 - 1 | 0;
    if ($12_1) {
     continue
    }
    break;
   };
  }
  $46 = Math_fround($1_1 | 0);
  $36 = HEAP32[262];
  block1 : {
   if (($36 | 0) <= 0) {
    break block1
   }
   $12_1 = $36 & 7;
   $18 = 0;
   $17 = HEAP32[277];
   if ($36 >>> 0 >= 8) {
    $11_1 = $36 & 2147483640;
    $9_1 = $17;
    while (1) {
     HEAP32[$9_1 >> 2] = 0;
     HEAP32[$9_1 + 4 >> 2] = 0;
     $13_1 = $9_1 + 24 | 0;
     HEAP32[$13_1 >> 2] = 0;
     HEAP32[$13_1 + 4 >> 2] = 0;
     $13_1 = $9_1 + 16 | 0;
     HEAP32[$13_1 >> 2] = 0;
     HEAP32[$13_1 + 4 >> 2] = 0;
     $13_1 = $9_1 + 8 | 0;
     HEAP32[$13_1 >> 2] = 0;
     HEAP32[$13_1 + 4 >> 2] = 0;
     $9_1 = $9_1 + 32 | 0;
     $18 = $18 + 8 | 0;
     if (($11_1 | 0) != ($18 | 0)) {
      continue
     }
     break;
    };
   }
   if (!$12_1) {
    break block1
   }
   $9_1 = $17 + ($18 << 2) | 0;
   while (1) {
    HEAP32[$9_1 >> 2] = 0;
    $9_1 = $9_1 + 4 | 0;
    $12_1 = $12_1 - 1 | 0;
    if ($12_1) {
     continue
    }
    break;
   };
  }
  $58 = Math_fround($0_1 / $46);
  HEAP32[312] = 0;
  $27 = HEAPF32[300];
  block2 : {
   if ($27 <= Math_fround(0.0)) {
    break block2
   }
   $0_1 = Math_fround(Math_fround(Math_fround($0_1 * $6_1) * Math_fround(.25)) + $27);
   $46 = Math_fround($27 * Math_fround(2.200000047683716));
   $11_1 = $0_1 < $46;
   $17 = 0;
   $24 = HEAP32[305];
   $30 = HEAP32[304];
   block3 : {
    if (($30 | 0) < 0) {
     break block3
    }
    $9_1 = $30 + 1 | 0;
    $12_1 = $9_1 & 7;
    if ($30 >>> 0 >= 7) {
     $13_1 = $9_1 & -8;
     $9_1 = $24;
     while (1) {
      HEAP32[$9_1 >> 2] = 0;
      HEAP32[$9_1 + 4 >> 2] = 0;
      $18 = $9_1 + 24 | 0;
      HEAP32[$18 >> 2] = 0;
      HEAP32[$18 + 4 >> 2] = 0;
      $18 = $9_1 + 16 | 0;
      HEAP32[$18 >> 2] = 0;
      HEAP32[$18 + 4 >> 2] = 0;
      $18 = $9_1 + 8 | 0;
      HEAP32[$18 >> 2] = 0;
      HEAP32[$18 + 4 >> 2] = 0;
      $9_1 = $9_1 + 32 | 0;
      $17 = $17 + 8 | 0;
      if (($13_1 | 0) != ($17 | 0)) {
       continue
      }
      break;
     };
    }
    if (!$12_1) {
     break block3
    }
    $9_1 = $24 + ($17 << 2) | 0;
    while (1) {
     HEAP32[$9_1 >> 2] = 0;
     $9_1 = $9_1 + 4 | 0;
     $12_1 = $12_1 - 1 | 0;
     if ($12_1) {
      continue
     }
     break;
    };
   }
   $46 = $11_1 ? $0_1 : $46;
   $0_1 = Math_fround(Math_fround(1.0) / $7_1);
   $39 = $24 + ($30 << 2) | 0;
   $41 = HEAP32[306];
   $38 = HEAP32[307];
   $47 = HEAP32[268];
   $34 = HEAP32[264];
   block12 : {
    if (($36 | 0) > 0) {
     $20 = $24 + 16 | 0;
     $48 = $30 & 2147483644;
     $31 = $30 & 3;
     $15 = 1;
     while (1) {
      $35 = 0;
      while (1) {
       $9_1 = $47 + Math_imul($35, 12) | 0;
       $17 = $34 + Math_imul(HEAP32[$9_1 >> 2], 12) | 0;
       $7_1 = HEAPF32[$17 + 8 >> 2];
       $11_1 = $34 + Math_imul(HEAP32[$9_1 + 4 >> 2], 12) | 0;
       $10_1 = HEAPF32[$11_1 + 8 >> 2];
       $19 = $34 + Math_imul(HEAP32[$9_1 + 8 >> 2], 12) | 0;
       $14 = HEAPF32[$19 + 8 >> 2];
       $16 = $10_1 < $14 ? $10_1 : $14;
       $16 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $16 ? $7_1 : $16) - $46))));
       block4 : {
        if (Math_fround(Math_abs($16)) < Math_fround(2147483648.0)) {
         $12_1 = ~~$16;
         break block4;
        }
        $12_1 = -2147483648;
       }
       $10_1 = $10_1 > $14 ? $10_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($46 + ($7_1 > $10_1 ? $7_1 : $10_1)))));
       block5 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $18 = ~~$7_1;
         break block5;
        }
        $18 = -2147483648;
       }
       $7_1 = HEAPF32[$17 + 4 >> 2];
       $10_1 = HEAPF32[$11_1 + 4 >> 2];
       $14 = HEAPF32[$19 + 4 >> 2];
       $16 = $10_1 < $14 ? $10_1 : $14;
       $16 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $16 ? $7_1 : $16) - $46))));
       block6 : {
        if (Math_fround(Math_abs($16)) < Math_fround(2147483648.0)) {
         $13_1 = ~~$16;
         break block6;
        }
        $13_1 = -2147483648;
       }
       $10_1 = $10_1 > $14 ? $10_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($46 + ($7_1 > $10_1 ? $7_1 : $10_1)))));
       block7 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $9_1 = ~~$7_1;
         break block7;
        }
        $9_1 = -2147483648;
       }
       $7_1 = HEAPF32[$17 >> 2];
       $10_1 = HEAPF32[$11_1 >> 2];
       $14 = HEAPF32[$19 >> 2];
       $16 = $10_1 < $14 ? $10_1 : $14;
       $16 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround(($7_1 < $16 ? $7_1 : $16) - $46))));
       block8 : {
        if (Math_fround(Math_abs($16)) < Math_fround(2147483648.0)) {
         $19 = ~~$16;
         break block8;
        }
        $19 = -2147483648;
       }
       $11_1 = $19 + 6 | 0;
       $10_1 = $10_1 > $14 ? $10_1 : $14;
       $7_1 = Math_fround(Math_floor(Math_fround($0_1 * Math_fround($46 + ($7_1 > $10_1 ? $7_1 : $10_1)))));
       block9 : {
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $17 = ~~$7_1;
         break block9;
        }
        $17 = -2147483648;
       }
       $49 = ($17 - $19 | 0) > 6 ? $11_1 : $17;
       block10 : {
        if (($19 | 0) > ($49 | 0)) {
         break block10
        }
        $51 = ($9_1 - $13_1 | 0) > 6 ? $13_1 + 6 | 0 : $9_1;
        if (($51 | 0) < ($13_1 | 0)) {
         break block10
        }
        $9_1 = $18 - $12_1 | 0;
        if (($12_1 | 0) > ((($9_1 | 0) > 6 ? $12_1 + 6 | 0 : $18) | 0)) {
         break block10
        }
        block11 : {
         if (!($15 & 1)) {
          $17 = Math_imul($12_1, 83492791);
          $11_1 = (($9_1 | 0) >= 6 ? 6 : $9_1) + 1 | 0;
          break block11;
         }
         $28 = $12_1 + 1 | 0;
         $9_1 = ($9_1 | 0) >= 6 ? 6 : $9_1;
         $50 = $28 + $9_1 | 0;
         $65 = Math_imul($12_1, 83492791);
         $52 = $9_1 & 1;
         while (1) {
          $59 = Math_imul($19, 73856093);
          $11_1 = $13_1;
          while (1) {
           $60 = $59 ^ Math_imul($11_1, 19349663);
           $17 = $12_1;
           if (!$52) {
            $9_1 = $24 + ((($60 ^ $65) >>> 0) % ($30 >>> 0) << 2) | 0;
            HEAP32[$9_1 >> 2] = HEAP32[$9_1 >> 2] + 1;
            $17 = $28;
           }
           if (($12_1 | 0) != ($18 | 0)) {
            $9_1 = Math_imul($17, 83492791);
            $17 = $50 - $17 | 0;
            while (1) {
             $55 = $24 + ((($9_1 ^ $60) >>> 0) % ($30 >>> 0) << 2) | 0;
             HEAP32[$55 >> 2] = HEAP32[$55 >> 2] + 1;
             $55 = $24 + ((($60 ^ $9_1 + 83492791) >>> 0) % ($30 >>> 0) << 2) | 0;
             HEAP32[$55 >> 2] = HEAP32[$55 >> 2] + 1;
             $9_1 = $9_1 + 166985582 | 0;
             $17 = $17 - 2 | 0;
             if ($17) {
              continue
             }
             break;
            };
           }
           $9_1 = ($11_1 | 0) != ($51 | 0);
           $11_1 = $11_1 + 1 | 0;
           if ($9_1) {
            continue
           }
           break;
          };
          $9_1 = ($19 | 0) == ($49 | 0);
          $19 = $19 + 1 | 0;
          if (!$9_1) {
           continue
          }
          break;
         };
         break block10;
        }
        while (1) {
         $60 = Math_imul($19, 73856093);
         $18 = $13_1;
         while (1) {
          $50 = $60 ^ Math_imul($18, 19349663);
          $9_1 = $17;
          $12_1 = $11_1;
          while (1) {
           $65 = $24 + ((($9_1 ^ $50) >>> 0) % ($30 >>> 0) << 2) | 0;
           $52 = HEAP32[$65 >> 2];
           $28 = $52 - 1 | 0;
           HEAP32[$65 >> 2] = $28;
           if (($38 | 0) >= ($52 | 0)) {
            HEAP32[$41 + ($28 << 2) >> 2] = $35
           }
           $9_1 = $9_1 + 83492791 | 0;
           $12_1 = $12_1 - 1 | 0;
           if ($12_1) {
            continue
           }
           break;
          };
          $9_1 = ($18 | 0) != ($51 | 0);
          $18 = $18 + 1 | 0;
          if ($9_1) {
           continue
          }
          break;
         };
         $9_1 = ($19 | 0) == ($49 | 0);
         $19 = $19 + 1 | 0;
         if (!$9_1) {
          continue
         }
         break;
        };
       }
       $35 = $35 + 1 | 0;
       if (($36 | 0) != ($35 | 0)) {
        continue
       }
       break;
      };
      if (!($15 & 1)) {
       break block12
      }
      block13 : {
       if (($30 | 0) <= 0) {
        break block13
       }
       $12_1 = HEAP32[$24 >> 2];
       $9_1 = 1;
       if ($30 >>> 0 >= 4) {
        $17 = 0;
        $9_1 = $20;
        while (1) {
         $11_1 = $9_1 - 12 | 0;
         $15 = HEAP32[$11_1 >> 2] + $12_1 | 0;
         HEAP32[$11_1 >> 2] = $15;
         $11_1 = $9_1 - 8 | 0;
         $15 = $15 + HEAP32[$11_1 >> 2] | 0;
         HEAP32[$11_1 >> 2] = $15;
         $11_1 = $9_1 - 4 | 0;
         $15 = $15 + HEAP32[$11_1 >> 2] | 0;
         HEAP32[$11_1 >> 2] = $15;
         $12_1 = $15 + HEAP32[$9_1 >> 2] | 0;
         HEAP32[$9_1 >> 2] = $12_1;
         $9_1 = $9_1 + 16 | 0;
         $17 = $17 + 4 | 0;
         if (($48 | 0) != ($17 | 0)) {
          continue
         }
         break;
        };
        $9_1 = $17 + 1 | 0;
       }
       if (!$31) {
        break block13
       }
       $9_1 = $24 + ($9_1 << 2) | 0;
       $17 = $31;
       while (1) {
        $12_1 = HEAP32[$9_1 >> 2] + $12_1 | 0;
        HEAP32[$9_1 >> 2] = $12_1;
        $9_1 = $9_1 + 4 | 0;
        $17 = $17 - 1 | 0;
        if ($17) {
         continue
        }
        break;
       };
      }
      $15 = 0;
      if (($38 | 0) >= HEAP32[$39 >> 2]) {
       continue
      }
      break;
     };
     break block2;
    }
    if (($30 | 0) > 0) {
     $17 = $30 & 3;
     $12_1 = HEAP32[$24 >> 2];
     $9_1 = 1;
     if ($30 >>> 0 >= 4) {
      $9_1 = $24 + 16 | 0;
      $13_1 = $30 & 2147483644;
      while (1) {
       $11_1 = $12_1;
       $12_1 = $9_1 - 12 | 0;
       $11_1 = $11_1 + HEAP32[$12_1 >> 2] | 0;
       HEAP32[$12_1 >> 2] = $11_1;
       $12_1 = $9_1 - 8 | 0;
       $11_1 = $11_1 + HEAP32[$12_1 >> 2] | 0;
       HEAP32[$12_1 >> 2] = $11_1;
       $12_1 = $9_1 - 4 | 0;
       $11_1 = $11_1 + HEAP32[$12_1 >> 2] | 0;
       HEAP32[$12_1 >> 2] = $11_1;
       $12_1 = $11_1 + HEAP32[$9_1 >> 2] | 0;
       HEAP32[$9_1 >> 2] = $12_1;
       $9_1 = $9_1 + 16 | 0;
       $28 = $28 + 4 | 0;
       if (($13_1 | 0) != ($28 | 0)) {
        continue
       }
       break;
      };
      $9_1 = $28 + 1 | 0;
     }
     if ($17) {
      $9_1 = $24 + ($9_1 << 2) | 0;
      while (1) {
       $12_1 = HEAP32[$9_1 >> 2] + $12_1 | 0;
       HEAP32[$9_1 >> 2] = $12_1;
       $9_1 = $9_1 + 4 | 0;
       $17 = $17 - 1 | 0;
       if ($17) {
        continue
       }
       break;
      };
     }
     if (($38 | 0) >= HEAP32[$39 >> 2]) {
      break block12
     }
     break block2;
    }
    if (($38 | 0) < HEAP32[$39 >> 2]) {
     break block2
    }
   }
   $15 = 0;
   if (($21 | 0) <= 0) {
    break block2
   }
   $18 = HEAP32[301];
   if (($18 | 0) <= 0) {
    break block2
   }
   $60 = HEAP32[303];
   $49 = HEAP32[302];
   $51 = HEAP32[284];
   $48 = HEAP32[309];
   $50 = HEAP32[308];
   $65 = HEAP32[311];
   $52 = HEAP32[310];
   $13_1 = 0;
   while (1) {
    $17 = $13_1 << 2;
    $59 = $17 + $52 | 0;
    block14 : {
     if (HEAP32[$59 >> 2] < 0) {
      break block14
     }
     $9_1 = $34 + Math_imul($13_1, 12) | 0;
     $26 = HEAPF32[$9_1 + 8 >> 2];
     $29 = HEAPF32[$9_1 + 4 >> 2];
     $56 = HEAPF32[$9_1 >> 2];
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $56)));
     block15 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $9_1 = ~~$7_1;
       break block15;
      }
      $9_1 = -2147483648;
     }
     $12_1 = Math_imul($9_1, 73856093);
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $29)));
     block16 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $9_1 = ~~$7_1;
       break block16;
      }
      $9_1 = -2147483648;
     }
     $12_1 = $12_1 ^ Math_imul($9_1, 19349663);
     $7_1 = Math_fround(Math_floor(Math_fround($0_1 * $26)));
     block17 : {
      if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
       $9_1 = ~~$7_1;
       break block17;
      }
      $9_1 = -2147483648;
     }
     $11_1 = ((($12_1 ^ Math_imul($9_1, 83492791)) >>> 0) % ($30 >>> 0) << 2) + $24 | 0;
     $9_1 = HEAP32[$11_1 >> 2];
     $55 = $11_1 + 4 | 0;
     $35 = HEAP32[$55 >> 2];
     if (($9_1 | 0) >= ($35 | 0)) {
      break block14
     }
     if (($15 | 0) >= ($18 | 0)) {
      break block14
     }
     $19 = $17 + $50 | 0;
     $17 = $15;
     while (1) {
      $11_1 = HEAP32[$41 + ($9_1 << 2) >> 2];
      $31 = HEAP32[$65 + ($11_1 << 2) >> 2];
      $20 = HEAP32[$59 >> 2];
      block18 : {
       if (($31 | 0) == ($20 | 0)) {
        break block18
       }
       $11_1 = $47 + Math_imul($11_1, 12) | 0;
       $36 = HEAP32[$11_1 + 4 >> 2];
       $12_1 = $34 + Math_imul($36, 12) | 0;
       $38 = HEAP32[$11_1 >> 2];
       $28 = $34 + Math_imul($38, 12) | 0;
       $22 = HEAPF32[$28 >> 2];
       $23 = Math_fround(HEAPF32[$12_1 >> 2] - $22);
       $39 = HEAP32[$11_1 + 8 >> 2];
       $11_1 = $34 + Math_imul($39, 12) | 0;
       $25 = HEAPF32[$28 + 4 >> 2];
       $33 = Math_fround(HEAPF32[$11_1 + 4 >> 2] - $25);
       $37 = Math_fround(HEAPF32[$12_1 + 4 >> 2] - $25);
       $62 = Math_fround(HEAPF32[$11_1 >> 2] - $22);
       $10_1 = Math_fround(Math_fround($23 * $33) - Math_fround($37 * $62));
       $7_1 = HEAPF32[$28 + 8 >> 2];
       $63 = Math_fround(HEAPF32[$11_1 + 8 >> 2] - $7_1);
       $64 = Math_fround(HEAPF32[$12_1 + 8 >> 2] - $7_1);
       $14 = Math_fround(Math_fround($37 * $63) - Math_fround($64 * $33));
       $16 = Math_fround(Math_fround($64 * $62) - Math_fround($23 * $63));
       $40 = Math_fround(Math_fround($10_1 * $10_1) + Math_fround(Math_fround($14 * $14) + Math_fround($16 * $16)));
       if ($40 < Math_fround(1.0000000168623835e-16)) {
        break block18
       }
       $7_1 = Math_fround($26 - $7_1);
       $22 = Math_fround($56 - $22);
       $25 = Math_fround($29 - $25);
       $61 = Math_fround(Math_fround(Math_fround($7_1 * $10_1) + Math_fround(Math_fround($22 * $14) + Math_fround($25 * $16))) / Math_fround(Math_sqrt($40)));
       $43 = Math_fround(Math_abs($61));
       if ($46 < $43) {
        break block18
       }
       $23 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($25 * $23) - Math_fround($22 * $37)) * $10_1) + Math_fround(Math_fround(Math_fround(Math_fround($7_1 * $37) - Math_fround($25 * $64)) * $14) + Math_fround(Math_fround(Math_fround($22 * $64) - Math_fround($7_1 * $23)) * $16))) / $40);
       if ($23 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $22 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($22 * $33) - Math_fround($25 * $62)) * $10_1) + Math_fround(Math_fround(Math_fround(Math_fround($25 * $63) - Math_fround($7_1 * $33)) * $14) + Math_fround(Math_fround(Math_fround($7_1 * $62) - Math_fround($22 * $63)) * $16))) / $40);
       if ($22 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $25 = Math_fround(Math_fround(Math_fround(1.0) - $22) - $23);
       if ($25 < Math_fround(-.05000000074505806)) {
        break block18
       }
       $11_1 = HEAP32[$19 >> 2];
       $69 = HEAP32[$19 + 4 >> 2];
       if (($11_1 | 0) < ($69 | 0)) {
        $28 = $11_1 + 1 | 0;
        $12_1 = $48 + ($11_1 << 2) | 0;
        $11_1 = 0;
        while (1) {
         block19 : {
          $66 = $11_1;
          $11_1 = HEAP32[$12_1 >> 2];
          $67 = ($11_1 | 0) == ($39 | 0) | (($11_1 | 0) == ($38 | 0) | ($11_1 | 0) == ($36 | 0));
          $11_1 = $67 ? 1 : $66;
          if ($67) {
           break block19
          }
          $12_1 = $12_1 + 4 | 0;
          $67 = ($28 | 0) < ($69 | 0);
          $28 = $28 + 1 | 0;
          if ($67) {
           continue
          }
         }
         break;
        };
        if ($11_1) {
         break block18
        }
       }
       $7_1 = $61 >= Math_fround(0.0) ? Math_fround(1.0) : Math_fround(-1.0);
       block20 : {
        if (($20 ^ $31) >>> 0 < 16) {
         break block20
        }
        if (!$51) {
         break block20
        }
        if (!($9($56, $29, $26, $68 + 4 | 0) < Math_fround(1.0))) {
         break block20
        }
        $10_1 = ($20 | 0) > ($31 | 0) ^ Math_fround(Math_fround(Math_fround($14 * HEAPF32[$68 + 4 >> 2]) + Math_fround($16 * HEAPF32[$68 + 8 >> 2])) + Math_fround($10_1 * HEAPF32[$68 + 12 >> 2])) > Math_fround(0.0) ? Math_fround(-1.0) : Math_fround(1.0);
        $15 = $10_1 != $7_1;
        $7_1 = $15 ? $10_1 : $7_1;
        $43 = $15 ? Math_fround(-$43) : $43;
       }
       $15 = $49 + ($17 << 4) | 0;
       HEAP32[$15 >> 2] = $13_1;
       HEAP32[$15 + 4 >> 2] = $38;
       HEAP32[$15 + 8 >> 2] = $36;
       HEAP32[$15 + 12 >> 2] = $39;
       $15 = $17 + 1 | 0;
       HEAP32[312] = $15;
       $17 = $60 + Math_imul($17, 20) | 0;
       HEAPF32[$17 >> 2] = $25;
       $10_1 = Math_fround($43 + Math_fround(7.999999797903001e-04));
       HEAPF32[$17 + 16 >> 2] = $10_1 < $27 ? $10_1 : $27;
       HEAPF32[$17 + 12 >> 2] = $7_1;
       HEAPF32[$17 + 8 >> 2] = $23;
       HEAPF32[$17 + 4 >> 2] = $22;
       $35 = HEAP32[$55 >> 2];
       $17 = $15;
      }
      $9_1 = $9_1 + 1 | 0;
      if (($35 | 0) <= ($9_1 | 0)) {
       break block14
      }
      if (($17 | 0) < ($18 | 0)) {
       continue
      }
      break;
     };
    }
    $13_1 = $13_1 + 1 | 0;
    if (($21 | 0) <= ($13_1 | 0)) {
     break block2
    }
    if (($15 | 0) < ($18 | 0)) {
     continue
    }
    break;
   };
  }
  $62 = Math_fround(Math_fround(1.0) / $58);
  block21 : {
   if (($1_1 | 0) <= 0) {
    $35 = HEAP32[322];
    $63 = Math_fround(0.0);
    $3_1 = Math_fround(0.0);
    break block21;
   }
   $6_1 = Math_fround($58 * $6_1);
   $75 = Math_fround($58 * $58);
   $64 = Math_fround(Math_fround(1.0) / $75);
   $65 = $1_1 - 1 | 0;
   $46 = Math_fround($62 * Math_fround(Math_fround(1.0) / Math_fround(Math_fround($58 * $4_1) + Math_fround(1.0))));
   $82 = Math_fround($2_1 * Math_fround(.800000011920929));
   $83 = Math_fround($58 * Math_fround(.004000000189989805));
   $84 = Math_fround($58 * $8_1);
   $85 = Math_fround($58 * $3_1);
   $3_1 = Math_fround(0.0);
   $63 = Math_fround(0.0);
   $60 = 0;
   while (1) {
    if (($21 | 0) > 0) {
     $9_1 = 0;
     $31 = HEAP32[272];
     $28 = HEAP32[273];
     $17 = HEAP32[267];
     $20 = HEAP32[266];
     $30 = HEAP32[265];
     $34 = HEAP32[264];
     while (1) {
      $13_1 = $9_1 + $30 | 0;
      $11_1 = $9_1 + $34 | 0;
      HEAPF32[$13_1 >> 2] = HEAPF32[$11_1 >> 2];
      $18 = $13_1 + 4 | 0;
      $12_1 = $11_1 + 4 | 0;
      HEAPF32[$18 >> 2] = HEAPF32[$12_1 >> 2];
      $35 = $13_1 + 8 | 0;
      $24 = $11_1 + 8 | 0;
      HEAPF32[$35 >> 2] = HEAPF32[$24 >> 2];
      $15 = $9_1 + $20 | 0;
      block22 : {
       if (HEAPF32[$17 >> 2] <= Math_fround(0.0)) {
        HEAP32[$15 >> 2] = 0;
        HEAP32[$15 + 8 >> 2] = 0;
        HEAP32[$15 + 4 >> 2] = 0;
        break block22;
       }
       $19 = $15 + 8 | 0;
       HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] - $85;
       $0_1 = Math_fround(HEAPF32[$11_1 >> 2] + Math_fround($58 * HEAPF32[$15 >> 2]));
       HEAPF32[$11_1 >> 2] = $0_1;
       HEAPF32[$12_1 >> 2] = HEAPF32[$12_1 >> 2] + Math_fround($58 * HEAPF32[$15 + 4 >> 2]);
       HEAPF32[$24 >> 2] = HEAPF32[$24 >> 2] + Math_fround($58 * HEAPF32[$19 >> 2]);
       $4_1 = Math_fround($58 * HEAPF32[$28 >> 2]);
       if (!($4_1 > Math_fround(0.0))) {
        break block22
       }
       $7_1 = $0_1;
       $4_1 = $4_1 > Math_fround(.8999999761581421) ? Math_fround(.8999999761581421) : $4_1;
       $15 = $9_1 + $31 | 0;
       $0_1 = Math_fround($4_1 * Math_fround(HEAPF32[$15 >> 2] - $0_1));
       HEAPF32[$11_1 >> 2] = $7_1 + $0_1;
       HEAPF32[$13_1 >> 2] = HEAPF32[$13_1 >> 2] + $0_1;
       $7_1 = HEAPF32[$12_1 >> 2];
       $0_1 = Math_fround($4_1 * Math_fround(HEAPF32[$15 + 4 >> 2] - $7_1));
       HEAPF32[$12_1 >> 2] = $7_1 + $0_1;
       HEAPF32[$18 >> 2] = HEAPF32[$18 >> 2] + $0_1;
       $0_1 = $4_1;
       $4_1 = HEAPF32[$24 >> 2];
       $0_1 = Math_fround($0_1 * Math_fround(HEAPF32[$15 + 8 >> 2] - $4_1));
       HEAPF32[$24 >> 2] = $4_1 + $0_1;
       HEAPF32[$35 >> 2] = HEAPF32[$35 >> 2] + $0_1;
      }
      $9_1 = $9_1 + 12 | 0;
      $17 = $17 + 4 | 0;
      $28 = $28 + 4 | 0;
      $21 = $21 - 1 | 0;
      if ($21) {
       continue
      }
      break;
     };
    }
    $17 = HEAP32[262];
    $31 = ($17 | 0) <= 0;
    if (!$31) {
     $70 = Math_fround($75 * HEAPF32[258]);
     $24 = HEAP32[267];
     $35 = HEAP32[264];
     $18 = HEAP32[268];
     $27 = HEAPF32[256];
     $12_1 = HEAP32[314];
     $9_1 = HEAP32[269];
     $11_1 = $17;
     while (1) {
      $0_1 = HEAPF32[$9_1 + 20 >> 2];
      block23 : {
       if ($0_1 <= Math_fround(0.0)) {
        break block23
       }
       $0_1 = Math_fround($0_1 * Math_fround($70 * HEAPF32[$9_1 + 16 >> 2]));
       $4_1 = Math_fround(-$0_1);
       $7_1 = Math_fround($27 * HEAPF32[$12_1 >> 2]);
       $44 = $0_1 < $7_1 ? $0_1 : $4_1 > $7_1 ? $4_1 : $7_1;
       HEAPF32[$12_1 >> 2] = $44;
       $15 = $12_1 + 4 | 0;
       $7_1 = Math_fround($27 * HEAPF32[$15 >> 2]);
       $45 = $0_1 < $7_1 ? $0_1 : $4_1 > $7_1 ? $4_1 : $7_1;
       HEAPF32[$15 >> 2] = $45;
       $15 = $12_1 + 8 | 0;
       $7_1 = Math_fround($27 * HEAPF32[$15 >> 2]);
       $0_1 = $0_1 < $7_1 ? $0_1 : $4_1 > $7_1 ? $4_1 : $7_1;
       HEAPF32[$15 >> 2] = $0_1;
       $4_1 = HEAPF32[$9_1 >> 2];
       $7_1 = HEAPF32[$9_1 + 4 >> 2];
       $8_1 = Math_fround($4_1 + $7_1);
       $19 = HEAP32[$18 + 4 >> 2];
       $15 = $35 + Math_imul($19, 12) | 0;
       $29 = HEAPF32[$15 >> 2];
       $20 = HEAP32[$18 >> 2];
       $21 = $35 + Math_imul($20, 12) | 0;
       $53 = HEAPF32[$21 >> 2];
       $28 = HEAP32[$18 + 8 >> 2];
       $13_1 = $35 + Math_imul($28, 12) | 0;
       $23 = HEAPF32[$13_1 >> 2];
       $22 = Math_fround(Math_fround(Math_fround($4_1 * $29) - Math_fround($8_1 * $53)) + Math_fround($7_1 * $23));
       $33 = HEAPF32[$15 + 4 >> 2];
       $42 = HEAPF32[$21 + 4 >> 2];
       $37 = HEAPF32[$13_1 + 4 >> 2];
       $25 = Math_fround(Math_fround(Math_fround($4_1 * $33) - Math_fround($8_1 * $42)) + Math_fround($7_1 * $37));
       $40 = HEAPF32[$15 + 8 >> 2];
       $32 = HEAPF32[$21 + 8 >> 2];
       $54 = HEAPF32[$13_1 + 8 >> 2];
       $26 = Math_fround(Math_fround(Math_fround($4_1 * $40) - Math_fround($8_1 * $32)) + Math_fround($7_1 * $54));
       $71 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($22 * $22) + Math_fround($25 * $25)) + Math_fround($26 * $26))));
       if ($71 < Math_fround(9.999999974752427e-07)) {
        break block23
       }
       $10_1 = HEAPF32[$9_1 + 8 >> 2];
       $14 = HEAPF32[$9_1 + 12 >> 2];
       $16 = Math_fround($10_1 + $14);
       $29 = Math_fround(Math_fround(Math_fround($10_1 * $29) - Math_fround($16 * $53)) + Math_fround($14 * $23));
       $23 = Math_fround(Math_fround(Math_fround($10_1 * $33) - Math_fround($16 * $42)) + Math_fround($14 * $37));
       $33 = Math_fround(Math_fround(Math_fround($10_1 * $40) - Math_fround($16 * $32)) + Math_fround($14 * $54));
       $54 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($29 * $29) + Math_fround($23 * $23)) + Math_fround($33 * $33))));
       if ($54 < Math_fround(9.999999974752427e-07)) {
        break block23
       }
       $37 = HEAPF32[$24 + ($28 << 2) >> 2];
       $40 = HEAPF32[$24 + ($19 << 2) >> 2];
       $57 = $42;
       $45 = Math_fround($45 / $54);
       $42 = Math_fround(Math_fround($0_1 * $25) + Math_fround($23 * $45));
       $16 = Math_fround(-$16);
       $54 = $25;
       $25 = Math_fround($44 / $71);
       $23 = Math_fround(Math_fround($0_1 * $23) + Math_fround($54 * $25));
       $44 = HEAPF32[$24 + ($20 << 2) >> 2];
       HEAPF32[$21 + 4 >> 2] = $57 + Math_fround(Math_fround(Math_fround($42 * $16) - Math_fround($8_1 * $23)) * $44);
       $57 = $32;
       $32 = Math_fround(Math_fround($0_1 * $26) + Math_fround($33 * $45));
       $26 = Math_fround(Math_fround($0_1 * $33) + Math_fround($26 * $25));
       HEAPF32[$21 + 8 >> 2] = $57 + Math_fround($44 * Math_fround(Math_fround($32 * $16) - Math_fround($8_1 * $26)));
       $33 = Math_fround(Math_fround($0_1 * $22) + Math_fround($29 * $45));
       $0_1 = Math_fround(Math_fround($0_1 * $29) + Math_fround($22 * $25));
       HEAPF32[$21 >> 2] = $53 + Math_fround($44 * Math_fround(Math_fround($33 * $16) - Math_fround($8_1 * $0_1)));
       HEAPF32[$15 + 4 >> 2] = Math_fround($40 * Math_fround(Math_fround($4_1 * $23) + Math_fround($10_1 * $42))) + HEAPF32[$15 + 4 >> 2];
       HEAPF32[$15 + 8 >> 2] = Math_fround($40 * Math_fround(Math_fround($4_1 * $26) + Math_fround($10_1 * $32))) + HEAPF32[$15 + 8 >> 2];
       HEAPF32[$15 >> 2] = Math_fround($40 * Math_fround(Math_fround($4_1 * $0_1) + Math_fround($10_1 * $33))) + HEAPF32[$15 >> 2];
       HEAPF32[$13_1 + 4 >> 2] = Math_fround($37 * Math_fround(Math_fround($7_1 * $23) + Math_fround($14 * $42))) + HEAPF32[$13_1 + 4 >> 2];
       HEAPF32[$13_1 + 8 >> 2] = Math_fround($37 * Math_fround(Math_fround($7_1 * $26) + Math_fround($14 * $32))) + HEAPF32[$13_1 + 8 >> 2];
       HEAPF32[$13_1 >> 2] = Math_fround($37 * Math_fround(Math_fround($7_1 * $0_1) + Math_fround($14 * $33))) + HEAPF32[$13_1 >> 2];
      }
      $9_1 = $9_1 + 24 | 0;
      $12_1 = $12_1 + 12 | 0;
      $18 = $18 + 12 | 0;
      $11_1 = $11_1 - 1 | 0;
      if ($11_1) {
       continue
      }
      break;
     };
    }
    $35 = HEAP32[263];
    $30 = ($35 | 0) <= 0;
    block24 : {
     if ($30) {
      break block24
     }
     $9_1 = HEAP32[315];
     $0_1 = HEAPF32[257];
     if ($0_1 <= Math_fround(0.0)) {
      $18 = $35 & 3;
      $20 = 0;
      if ($35 >>> 0 >= 4) {
       $15 = $35 & 2147483644;
       $12_1 = $9_1;
       while (1) {
        HEAP32[$12_1 >> 2] = 0;
        HEAP32[$12_1 + 4 >> 2] = 0;
        $11_1 = $12_1 + 8 | 0;
        HEAP32[$11_1 >> 2] = 0;
        HEAP32[$11_1 + 4 >> 2] = 0;
        $11_1 = $12_1 + 16 | 0;
        HEAP32[$11_1 >> 2] = 0;
        HEAP32[$11_1 + 4 >> 2] = 0;
        HEAP32[$12_1 + 32 >> 2] = 0;
        HEAP32[$12_1 + 44 >> 2] = 0;
        $11_1 = $12_1 + 24 | 0;
        HEAP32[$11_1 >> 2] = 0;
        HEAP32[$11_1 + 4 >> 2] = 0;
        $11_1 = $12_1 + 36 | 0;
        HEAP32[$11_1 >> 2] = 0;
        HEAP32[$11_1 + 4 >> 2] = 0;
        $12_1 = $12_1 + 48 | 0;
        $20 = $20 + 4 | 0;
        if (($15 | 0) != ($20 | 0)) {
         continue
        }
        break;
       };
      }
      if (!$18) {
       break block24
      }
      $9_1 = Math_imul($20, 12) + $9_1 | 0;
      while (1) {
       HEAP32[$9_1 >> 2] = 0;
       HEAP32[$9_1 + 4 >> 2] = 0;
       HEAP32[$9_1 + 8 >> 2] = 0;
       $9_1 = $9_1 + 12 | 0;
       $18 = $18 - 1 | 0;
       if ($18) {
        continue
       }
       break;
      };
      break block24;
     }
     $21 = HEAP32[264];
     $24 = HEAP32[267];
     $12_1 = HEAP32[270];
     $18 = HEAP32[271];
     $13_1 = $35;
     while (1) {
      $4_1 = Math_fround($0_1 * HEAPF32[$9_1 >> 2]);
      HEAPF32[$9_1 >> 2] = $4_1;
      $15 = $9_1 + 4 | 0;
      HEAPF32[$15 >> 2] = $0_1 * HEAPF32[$15 >> 2];
      $11_1 = $9_1 + 8 | 0;
      HEAPF32[$11_1 >> 2] = $0_1 * HEAPF32[$11_1 >> 2];
      $20 = HEAP32[$12_1 >> 2];
      $19 = $21 + Math_imul($20, 12) | 0;
      $7_1 = $4_1;
      $4_1 = Math_fround(HEAPF32[$24 + ($20 << 2) >> 2] * HEAPF32[$18 >> 2]);
      HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($7_1 * $4_1);
      $20 = $19 + 4 | 0;
      HEAPF32[$20 >> 2] = HEAPF32[$20 >> 2] + Math_fround($4_1 * HEAPF32[$15 >> 2]);
      $19 = $19 + 8 | 0;
      HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($4_1 * HEAPF32[$11_1 >> 2]);
      $20 = HEAP32[$12_1 + 4 >> 2];
      $19 = $21 + Math_imul($20, 12) | 0;
      $4_1 = Math_fround(HEAPF32[$24 + ($20 << 2) >> 2] * HEAPF32[$18 + 4 >> 2]);
      HEAPF32[$19 >> 2] = Math_fround(HEAPF32[$9_1 >> 2] * $4_1) + HEAPF32[$19 >> 2];
      $20 = $19 + 4 | 0;
      HEAPF32[$20 >> 2] = HEAPF32[$20 >> 2] + Math_fround($4_1 * HEAPF32[$15 >> 2]);
      $19 = $19 + 8 | 0;
      HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($4_1 * HEAPF32[$11_1 >> 2]);
      $20 = HEAP32[$12_1 + 8 >> 2];
      $19 = $21 + Math_imul($20, 12) | 0;
      $4_1 = Math_fround(HEAPF32[$24 + ($20 << 2) >> 2] * HEAPF32[$18 + 8 >> 2]);
      HEAPF32[$19 >> 2] = Math_fround(HEAPF32[$9_1 >> 2] * $4_1) + HEAPF32[$19 >> 2];
      $20 = $19 + 4 | 0;
      HEAPF32[$20 >> 2] = HEAPF32[$20 >> 2] + Math_fround($4_1 * HEAPF32[$15 >> 2]);
      $19 = $19 + 8 | 0;
      HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($4_1 * HEAPF32[$11_1 >> 2]);
      $20 = HEAP32[$12_1 + 12 >> 2];
      $19 = $21 + Math_imul($20, 12) | 0;
      $4_1 = Math_fround(HEAPF32[$24 + ($20 << 2) >> 2] * HEAPF32[$18 + 12 >> 2]);
      HEAPF32[$19 >> 2] = Math_fround(HEAPF32[$9_1 >> 2] * $4_1) + HEAPF32[$19 >> 2];
      $20 = $19 + 4 | 0;
      HEAPF32[$20 >> 2] = HEAPF32[$20 >> 2] + Math_fround($4_1 * HEAPF32[$15 >> 2]);
      $15 = $19 + 8 | 0;
      HEAPF32[$15 >> 2] = HEAPF32[$15 >> 2] + Math_fround($4_1 * HEAPF32[$11_1 >> 2]);
      $18 = $18 + 20 | 0;
      $9_1 = $9_1 + 12 | 0;
      $12_1 = $12_1 + 16 | 0;
      $13_1 = $13_1 - 1 | 0;
      if ($13_1) {
       continue
      }
      break;
     };
    }
    if (!$31) {
     $86 = HEAPF32[280];
     $71 = HEAPF32[281];
     $76 = HEAPF32[282];
     $77 = HEAPF32[283];
     $87 = HEAPF32[278];
     $88 = HEAPF32[279];
     $24 = HEAP32[264];
     $18 = HEAP32[267];
     $28 = HEAP32[314];
     $12_1 = HEAP32[269];
     $9_1 = HEAP32[268];
     $15 = $17;
     while (1) {
      $13_1 = HEAP32[$9_1 >> 2];
      $40 = HEAPF32[$18 + ($13_1 << 2) >> 2];
      $11_1 = HEAP32[$9_1 + 4 >> 2];
      $45 = HEAPF32[$18 + ($11_1 << 2) >> 2];
      $21 = HEAP32[$9_1 + 8 >> 2];
      $53 = HEAPF32[$18 + ($21 << 2) >> 2];
      block25 : {
       if (Math_fround(Math_fround($40 + $45) + $53) <= Math_fround(0.0)) {
        break block25
       }
       $0_1 = HEAPF32[$12_1 + 20 >> 2];
       if ($0_1 <= Math_fround(0.0)) {
        break block25
       }
       $70 = Math_fround($0_1 * HEAPF32[$12_1 + 16 >> 2]);
       $0_1 = HEAPF32[$12_1 >> 2];
       $19 = $12_1 + 4 | 0;
       $7_1 = HEAPF32[$19 >> 2];
       $10_1 = Math_fround($0_1 + $7_1);
       $11_1 = $24 + Math_imul($11_1, 12) | 0;
       $42 = HEAPF32[$11_1 >> 2];
       $13_1 = $24 + Math_imul($13_1, 12) | 0;
       $32 = HEAPF32[$13_1 >> 2];
       $21 = $24 + Math_imul($21, 12) | 0;
       $33 = HEAPF32[$21 >> 2];
       $22 = Math_fround(Math_fround(Math_fround($0_1 * $42) - Math_fround($10_1 * $32)) + Math_fround($7_1 * $33));
       $44 = HEAPF32[$11_1 + 4 >> 2];
       $4_1 = HEAPF32[$13_1 + 4 >> 2];
       $37 = HEAPF32[$21 + 4 >> 2];
       $25 = Math_fround(Math_fround(Math_fround($0_1 * $44) - Math_fround($10_1 * $4_1)) + Math_fround($7_1 * $37));
       $27 = HEAPF32[$11_1 + 8 >> 2];
       $8_1 = HEAPF32[$13_1 + 8 >> 2];
       $14 = HEAPF32[$21 + 8 >> 2];
       $26 = Math_fround(Math_fround(Math_fround($0_1 * $27) - Math_fround($10_1 * $8_1)) + Math_fround($7_1 * $14));
       $29 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($22 * $22) + Math_fround($25 * $25)) + Math_fround($26 * $26))));
       block26 : {
        if ($29 < Math_fround(9.999999974752427e-07)) {
         break block26
        }
        $57 = $7_1;
        $7_1 = Math_fround($53 * $7_1);
        $54 = $0_1;
        $0_1 = Math_fround($45 * $0_1);
        $16 = $10_1;
        $10_1 = Math_fround($40 * Math_fround(-$10_1));
        $16 = Math_fround(Math_fround($57 * $7_1) + Math_fround(Math_fround($54 * $0_1) - Math_fround($16 * $10_1)));
        if ($16 <= Math_fround(0.0)) {
         break block26
        }
        $4_1 = Math_fround($29 + Math_fround(-1.0));
        $8_1 = Math_fround($64 / Math_fround(Math_fround($70 * $87) * ($4_1 < Math_fround(0.0) ? $77 : Math_fround(1.0))));
        $14 = HEAPF32[$28 >> 2];
        $27 = Math_fround(Math_fround(Math_fround(-$4_1) - Math_fround($8_1 * $14)) / Math_fround($16 + $8_1));
        if ($71 < Math_fround($4_1 + Math_fround($16 * $27))) {
         $27 = Math_fround(Math_fround($71 - $4_1) / $16)
        }
        HEAPF32[$28 >> 2] = $14 + $27;
        $4_1 = Math_fround($27 / $29);
        $8_1 = Math_fround($26 * $4_1);
        HEAPF32[$13_1 + 8 >> 2] = Math_fround($10_1 * $8_1) + HEAPF32[$13_1 + 8 >> 2];
        $16 = Math_fround($25 * $4_1);
        HEAPF32[$13_1 + 4 >> 2] = Math_fround($10_1 * $16) + HEAPF32[$13_1 + 4 >> 2];
        $4_1 = Math_fround($22 * $4_1);
        HEAPF32[$13_1 >> 2] = HEAPF32[$13_1 >> 2] + Math_fround($10_1 * $4_1);
        HEAPF32[$11_1 + 8 >> 2] = Math_fround($0_1 * $8_1) + HEAPF32[$11_1 + 8 >> 2];
        HEAPF32[$11_1 + 4 >> 2] = Math_fround($0_1 * $16) + HEAPF32[$11_1 + 4 >> 2];
        HEAPF32[$11_1 >> 2] = Math_fround($0_1 * $4_1) + HEAPF32[$11_1 >> 2];
        $14 = Math_fround(Math_fround($7_1 * $8_1) + HEAPF32[$21 + 8 >> 2]);
        HEAPF32[$21 + 8 >> 2] = $14;
        $37 = Math_fround(Math_fround($7_1 * $16) + HEAPF32[$21 + 4 >> 2]);
        HEAPF32[$21 + 4 >> 2] = $37;
        $33 = Math_fround(Math_fround($7_1 * $4_1) + HEAPF32[$21 >> 2]);
        HEAPF32[$21 >> 2] = $33;
        $27 = HEAPF32[$11_1 + 8 >> 2];
        $8_1 = HEAPF32[$13_1 + 8 >> 2];
        $44 = HEAPF32[$11_1 + 4 >> 2];
        $4_1 = HEAPF32[$13_1 + 4 >> 2];
        $42 = HEAPF32[$11_1 >> 2];
        $32 = HEAPF32[$13_1 >> 2];
       }
       $20 = $12_1 + 8 | 0;
       $10_1 = HEAPF32[$20 >> 2];
       $34 = $12_1 + 12 | 0;
       $0_1 = HEAPF32[$34 >> 2];
       $16 = Math_fround($10_1 + $0_1);
       $22 = Math_fround(Math_fround($14 * $0_1) + Math_fround(Math_fround($27 * $10_1) - Math_fround($8_1 * $16)));
       $7_1 = Math_fround(Math_fround($33 * $0_1) + Math_fround(Math_fround($42 * $10_1) - Math_fround($32 * $16)));
       $25 = Math_fround(Math_fround($37 * $0_1) + Math_fround(Math_fround($44 * $10_1) - Math_fround($4_1 * $16)));
       $57 = Math_fround(Math_sqrt(Math_fround(Math_fround($22 * $22) + Math_fround(Math_fround($7_1 * $7_1) + Math_fround($25 * $25)))));
       block27 : {
        if ($57 < Math_fround(9.999999974752427e-07)) {
         break block27
        }
        $26 = Math_fround($53 * $0_1);
        $29 = Math_fround($45 * $10_1);
        $23 = Math_fround($40 * Math_fround(-$16));
        $54 = Math_fround(Math_fround($0_1 * $26) + Math_fround(Math_fround($10_1 * $29) - Math_fround($16 * $23)));
        if ($54 <= Math_fround(0.0)) {
         break block27
        }
        $0_1 = Math_fround($57 + Math_fround(-1.0));
        $4_1 = Math_fround($64 / Math_fround(Math_fround($70 * $88) * ($0_1 < Math_fround(0.0) ? $77 : Math_fround(1.0))));
        $36 = $28 + 4 | 0;
        $8_1 = HEAPF32[$36 >> 2];
        $10_1 = Math_fround(Math_fround(Math_fround(-$0_1) - Math_fround($4_1 * $8_1)) / Math_fround($54 + $4_1));
        if (Math_fround($0_1 + Math_fround($54 * $10_1)) > $76) {
         $10_1 = Math_fround(Math_fround($76 - $0_1) / $54)
        }
        HEAPF32[$36 >> 2] = $8_1 + $10_1;
        $0_1 = Math_fround($10_1 / $57);
        $4_1 = Math_fround($25 * $0_1);
        HEAPF32[$13_1 + 4 >> 2] = Math_fround($23 * $4_1) + HEAPF32[$13_1 + 4 >> 2];
        $8_1 = Math_fround($22 * $0_1);
        HEAPF32[$13_1 + 8 >> 2] = Math_fround($23 * $8_1) + HEAPF32[$13_1 + 8 >> 2];
        $0_1 = Math_fround($7_1 * $0_1);
        HEAPF32[$13_1 >> 2] = HEAPF32[$13_1 >> 2] + Math_fround($23 * $0_1);
        HEAPF32[$11_1 + 4 >> 2] = Math_fround($29 * $4_1) + HEAPF32[$11_1 + 4 >> 2];
        HEAPF32[$11_1 + 8 >> 2] = Math_fround($29 * $8_1) + HEAPF32[$11_1 + 8 >> 2];
        HEAPF32[$11_1 >> 2] = Math_fround($29 * $0_1) + HEAPF32[$11_1 >> 2];
        $37 = Math_fround(Math_fround($26 * $4_1) + HEAPF32[$21 + 4 >> 2]);
        HEAPF32[$21 + 4 >> 2] = $37;
        $14 = Math_fround(Math_fround($26 * $8_1) + HEAPF32[$21 + 8 >> 2]);
        HEAPF32[$21 + 8 >> 2] = $14;
        $33 = Math_fround(Math_fround($26 * $0_1) + HEAPF32[$21 >> 2]);
        HEAPF32[$21 >> 2] = $33;
        $10_1 = HEAPF32[$20 >> 2];
        $0_1 = HEAPF32[$34 >> 2];
        $16 = Math_fround($10_1 + $0_1);
        $27 = HEAPF32[$11_1 + 8 >> 2];
        $8_1 = HEAPF32[$13_1 + 8 >> 2];
        $22 = Math_fround(Math_fround($14 * $0_1) + Math_fround(Math_fround($10_1 * $27) - Math_fround($16 * $8_1)));
        $44 = HEAPF32[$11_1 + 4 >> 2];
        $4_1 = HEAPF32[$13_1 + 4 >> 2];
        $25 = Math_fround(Math_fround($37 * $0_1) + Math_fround(Math_fround($10_1 * $44) - Math_fround($16 * $4_1)));
        $42 = HEAPF32[$11_1 >> 2];
        $32 = HEAPF32[$13_1 >> 2];
        $7_1 = Math_fround(Math_fround($33 * $0_1) + Math_fround(Math_fround($10_1 * $42) - Math_fround($16 * $32)));
       }
       $26 = HEAPF32[$12_1 >> 2];
       $29 = HEAPF32[$19 >> 2];
       $23 = Math_fround($26 + $29);
       $8_1 = Math_fround(Math_fround($14 * $29) + Math_fround(Math_fround($27 * $26) - Math_fround($8_1 * $23)));
       $27 = Math_fround(Math_fround($22 * $29) + Math_fround($0_1 * $8_1));
       $14 = Math_fround(Math_fround($33 * $29) + Math_fround(Math_fround($42 * $26) - Math_fround($32 * $23)));
       $33 = Math_fround(Math_fround($7_1 * $29) + Math_fround($0_1 * $14));
       $32 = $0_1;
       $0_1 = Math_fround(Math_fround($37 * $29) + Math_fround(Math_fround($44 * $26) - Math_fround($4_1 * $23)));
       $4_1 = Math_fround(Math_fround($25 * $29) + Math_fround($32 * $0_1));
       $16 = Math_fround(-$16);
       $29 = Math_fround(Math_fround($8_1 * $16) - Math_fround($22 * $23));
       $37 = Math_fround(Math_fround($14 * $16) - Math_fround($7_1 * $23));
       $16 = Math_fround(Math_fround($0_1 * $16) - Math_fround($25 * $23));
       $23 = Math_fround(Math_fround($22 * $26) + Math_fround($10_1 * $8_1));
       $42 = Math_fround(Math_fround($7_1 * $26) + Math_fround($10_1 * $14));
       $10_1 = Math_fround(Math_fround($25 * $26) + Math_fround($10_1 * $0_1));
       $26 = Math_fround(Math_fround($53 * Math_fround(Math_fround($27 * $27) + Math_fround(Math_fround($33 * $33) + Math_fround($4_1 * $4_1)))) + Math_fround(Math_fround($40 * Math_fround(Math_fround($29 * $29) + Math_fround(Math_fround($37 * $37) + Math_fround($16 * $16)))) + Math_fround($45 * Math_fround(Math_fround($23 * $23) + Math_fround(Math_fround($42 * $42) + Math_fround($10_1 * $10_1))))));
       if ($26 <= Math_fround(9.999999960041972e-13)) {
        break block25
       }
       $8_1 = Math_fround(-Math_fround(Math_fround($22 * $8_1) + Math_fround(Math_fround($7_1 * $14) + Math_fround($25 * $0_1))));
       $19 = $28 + 8 | 0;
       $7_1 = HEAPF32[$19 >> 2];
       $0_1 = Math_fround($64 / Math_fround($70 * $86));
       $0_1 = Math_fround(Math_fround($8_1 - Math_fround($7_1 * $0_1)) / Math_fround($26 + $0_1));
       HEAPF32[$19 >> 2] = $7_1 + $0_1;
       $7_1 = Math_fround($40 * $0_1);
       HEAPF32[$13_1 + 4 >> 2] = HEAPF32[$13_1 + 4 >> 2] + Math_fround($16 * $7_1);
       HEAPF32[$13_1 + 8 >> 2] = HEAPF32[$13_1 + 8 >> 2] + Math_fround($29 * $7_1);
       HEAPF32[$13_1 >> 2] = HEAPF32[$13_1 >> 2] + Math_fround($37 * $7_1);
       $7_1 = Math_fround($45 * $0_1);
       HEAPF32[$11_1 + 4 >> 2] = Math_fround($10_1 * $7_1) + HEAPF32[$11_1 + 4 >> 2];
       HEAPF32[$11_1 + 8 >> 2] = Math_fround($23 * $7_1) + HEAPF32[$11_1 + 8 >> 2];
       HEAPF32[$11_1 >> 2] = Math_fround($42 * $7_1) + HEAPF32[$11_1 >> 2];
       $0_1 = Math_fround($53 * $0_1);
       HEAPF32[$21 + 4 >> 2] = Math_fround($4_1 * $0_1) + HEAPF32[$21 + 4 >> 2];
       HEAPF32[$21 + 8 >> 2] = Math_fround($27 * $0_1) + HEAPF32[$21 + 8 >> 2];
       HEAPF32[$21 >> 2] = Math_fround($33 * $0_1) + HEAPF32[$21 >> 2];
      }
      $12_1 = $12_1 + 24 | 0;
      $9_1 = $9_1 + 12 | 0;
      $28 = $28 + 12 | 0;
      $15 = $15 - 1 | 0;
      if ($15) {
       continue
      }
      break;
     };
    }
    if (!$30) {
     $20 = HEAP32[315];
     $24 = HEAP32[267];
     $18 = HEAP32[264];
     $9_1 = HEAP32[271];
     $12_1 = HEAP32[270];
     while (1) {
      $7_1 = HEAPF32[$9_1 >> 2];
      $13_1 = HEAP32[$12_1 >> 2];
      $19 = $24 + ($13_1 << 2) | 0;
      $28 = $9_1 + 4 | 0;
      $8_1 = HEAPF32[$28 >> 2];
      $21 = HEAP32[$12_1 + 4 >> 2];
      $30 = $24 + ($21 << 2) | 0;
      $34 = $9_1 + 8 | 0;
      $10_1 = HEAPF32[$34 >> 2];
      $11_1 = HEAP32[$12_1 + 8 >> 2];
      $36 = $24 + ($11_1 << 2) | 0;
      $38 = $9_1 + 12 | 0;
      $14 = HEAPF32[$38 >> 2];
      $15 = HEAP32[$12_1 + 12 >> 2];
      $39 = $24 + ($15 << 2) | 0;
      $0_1 = Math_fround(Math_fround(Math_fround(Math_fround($7_1 * Math_fround($7_1 * HEAPF32[$19 >> 2])) + Math_fround($8_1 * Math_fround($8_1 * HEAPF32[$30 >> 2]))) + Math_fround($10_1 * Math_fround($10_1 * HEAPF32[$36 >> 2]))) + Math_fround($14 * Math_fround($14 * HEAPF32[$39 >> 2])));
      block28 : {
       if ($0_1 <= Math_fround(0.0)) {
        break block28
       }
       $4_1 = HEAPF32[$9_1 + 16 >> 2];
       if ($4_1 <= Math_fround(0.0)) {
        break block28
       }
       $15 = $18 + Math_imul($15, 12) | 0;
       $22 = HEAPF32[$15 >> 2];
       $11_1 = $18 + Math_imul($11_1, 12) | 0;
       $25 = HEAPF32[$11_1 >> 2];
       $13_1 = $18 + Math_imul($13_1, 12) | 0;
       $26 = HEAPF32[$13_1 >> 2];
       $21 = $18 + Math_imul($21, 12) | 0;
       $29 = HEAPF32[$21 >> 2];
       $23 = HEAPF32[$15 + 4 >> 2];
       $33 = HEAPF32[$11_1 + 4 >> 2];
       $37 = HEAPF32[$13_1 + 4 >> 2];
       $40 = HEAPF32[$21 + 4 >> 2];
       $16 = Math_fround($64 / $4_1);
       $27 = Math_fround(Math_fround(-1.0) / Math_fround($0_1 + $16));
       $41 = $20 + 8 | 0;
       $4_1 = HEAPF32[$41 >> 2];
       $0_1 = Math_fround($27 * Math_fround(Math_fround(Math_fround(Math_fround(Math_fround($7_1 * HEAPF32[$13_1 + 8 >> 2]) + Math_fround($8_1 * HEAPF32[$21 + 8 >> 2])) + Math_fround($10_1 * HEAPF32[$11_1 + 8 >> 2])) + Math_fround($14 * HEAPF32[$15 + 8 >> 2])) + Math_fround($16 * $4_1)));
       HEAPF32[$41 >> 2] = $4_1 + $0_1;
       $4_1 = Math_fround(Math_fround(Math_fround(Math_fround($7_1 * $37) + Math_fround($8_1 * $40)) + Math_fround($10_1 * $33)) + Math_fround($14 * $23));
       $41 = $20 + 4 | 0;
       $23 = HEAPF32[$41 >> 2];
       $4_1 = Math_fround($27 * Math_fround($4_1 + Math_fround($16 * $23)));
       HEAPF32[$41 >> 2] = $23 + $4_1;
       $7_1 = Math_fround(Math_fround(Math_fround(Math_fround($7_1 * $26) + Math_fround($8_1 * $29)) + Math_fround($10_1 * $25)) + Math_fround($14 * $22));
       $8_1 = HEAPF32[$20 >> 2];
       $7_1 = Math_fround($27 * Math_fround($7_1 + Math_fround($16 * $8_1)));
       HEAPF32[$20 >> 2] = $8_1 + $7_1;
       $10_1 = HEAPF32[$38 >> 2];
       $14 = HEAPF32[$34 >> 2];
       $16 = HEAPF32[$28 >> 2];
       $27 = HEAPF32[$39 >> 2];
       $22 = HEAPF32[$36 >> 2];
       $25 = HEAPF32[$30 >> 2];
       $8_1 = Math_fround(HEAPF32[$19 >> 2] * HEAPF32[$9_1 >> 2]);
       HEAPF32[$13_1 + 4 >> 2] = Math_fround($4_1 * $8_1) + HEAPF32[$13_1 + 4 >> 2];
       HEAPF32[$13_1 + 8 >> 2] = Math_fround($0_1 * $8_1) + HEAPF32[$13_1 + 8 >> 2];
       HEAPF32[$13_1 >> 2] = Math_fround($7_1 * $8_1) + HEAPF32[$13_1 >> 2];
       $8_1 = Math_fround($25 * $16);
       HEAPF32[$21 + 4 >> 2] = Math_fround($4_1 * $8_1) + HEAPF32[$21 + 4 >> 2];
       HEAPF32[$21 + 8 >> 2] = Math_fround($0_1 * $8_1) + HEAPF32[$21 + 8 >> 2];
       HEAPF32[$21 >> 2] = Math_fround($7_1 * $8_1) + HEAPF32[$21 >> 2];
       $8_1 = Math_fround($22 * $14);
       HEAPF32[$11_1 + 4 >> 2] = Math_fround($4_1 * $8_1) + HEAPF32[$11_1 + 4 >> 2];
       HEAPF32[$11_1 + 8 >> 2] = Math_fround($0_1 * $8_1) + HEAPF32[$11_1 + 8 >> 2];
       HEAPF32[$11_1 >> 2] = Math_fround($7_1 * $8_1) + HEAPF32[$11_1 >> 2];
       $8_1 = $4_1;
       $4_1 = Math_fround($27 * $10_1);
       HEAPF32[$15 + 4 >> 2] = Math_fround($8_1 * $4_1) + HEAPF32[$15 + 4 >> 2];
       HEAPF32[$15 + 8 >> 2] = Math_fround($0_1 * $4_1) + HEAPF32[$15 + 8 >> 2];
       HEAPF32[$15 >> 2] = Math_fround($7_1 * $4_1) + HEAPF32[$15 >> 2];
      }
      $20 = $20 + 12 | 0;
      $9_1 = $9_1 + 20 | 0;
      $12_1 = $12_1 + 16 | 0;
      $35 = $35 - 1 | 0;
      if ($35) {
       continue
      }
      break;
     };
    }
    if (!$31) {
     $9_1 = $17 + 1 | 0;
     while (1) {
      $13($9_1 - 2 | 0, $84);
      $9_1 = $9_1 - 1 | 0;
      if ($9_1 >>> 0 > 1) {
       continue
      }
      break;
     };
    }
    $11_1 = HEAP32[262];
    if (($11_1 | 0) > 0) {
     $9_1 = 0;
     while (1) {
      $13($9_1, Math_fround(0.0));
      $9_1 = $9_1 + 1 | 0;
      $11_1 = HEAP32[262];
      if (($9_1 | 0) < ($11_1 | 0)) {
       continue
      }
      break;
     };
    }
    $15 = HEAP32[312];
    if (($15 | 0) > 0) {
     $9_1 = HEAP32[265];
     $13_1 = HEAP32[267];
     $17 = HEAP32[264];
     $18 = HEAP32[303];
     $12_1 = HEAP32[302];
     while (1) {
      $41 = HEAP32[$12_1 + 8 >> 2];
      $20 = Math_imul($41, 3);
      $47 = $20 << 2;
      $21 = $47 + $17 | 0;
      $49 = HEAP32[$12_1 + 4 >> 2];
      $31 = Math_imul($49, 3);
      $51 = $31 << 2;
      $24 = $51 + $17 | 0;
      $0_1 = HEAPF32[$24 >> 2];
      $4_1 = Math_fround(HEAPF32[$21 >> 2] - $0_1);
      $48 = HEAP32[$12_1 + 12 >> 2];
      $28 = Math_imul($48, 3);
      $50 = $28 + 1 << 2;
      $36 = $50 + $17 | 0;
      $52 = $31 + 1 << 2;
      $35 = $52 + $17 | 0;
      $10_1 = HEAPF32[$35 >> 2];
      $14 = Math_fround(HEAPF32[$36 >> 2] - $10_1);
      $59 = $20 + 1 << 2;
      $19 = $59 + $17 | 0;
      $16 = Math_fround(HEAPF32[$19 >> 2] - $10_1);
      $55 = $28 << 2;
      $38 = $55 + $17 | 0;
      $8_1 = Math_fround(HEAPF32[$38 >> 2] - $0_1);
      $27 = Math_fround(Math_fround($4_1 * $14) - Math_fround($16 * $8_1));
      $69 = $28 + 2 << 2;
      $39 = $69 + $17 | 0;
      $67 = $31 + 2 << 2;
      $31 = $67 + $17 | 0;
      $22 = HEAPF32[$31 >> 2];
      $25 = Math_fround(HEAPF32[$39 >> 2] - $22);
      $78 = $20 + 2 << 2;
      $20 = $17 + $78 | 0;
      $26 = Math_fround(HEAPF32[$20 >> 2] - $22);
      $7_1 = Math_fround(Math_fround($16 * $25) - Math_fround($26 * $14));
      $29 = Math_fround(Math_fround($26 * $8_1) - Math_fround($4_1 * $25));
      $23 = Math_fround(Math_fround($27 * $27) + Math_fround(Math_fround($7_1 * $7_1) + Math_fround($29 * $29)));
      block29 : {
       if ($23 < Math_fround(1.0000000168623835e-16)) {
        break block29
       }
       $23 = Math_fround(HEAPF32[$18 + 12 >> 2] / Math_fround(Math_sqrt($23)));
       $7_1 = Math_fround($7_1 * $23);
       $66 = HEAP32[$12_1 >> 2];
       $34 = Math_imul($66, 3);
       $79 = $34 << 2;
       $28 = $17 + $79 | 0;
       $33 = HEAPF32[$28 >> 2];
       $32 = Math_fround($33 - $0_1);
       $0_1 = HEAPF32[$18 + 4 >> 2];
       $32 = Math_fround($32 - Math_fround($0_1 * $4_1));
       $4_1 = HEAPF32[$18 + 8 >> 2];
       $32 = Math_fround($7_1 * Math_fround($32 - Math_fround($4_1 * $8_1)));
       $8_1 = Math_fround($29 * $23);
       $80 = $34 + 1 << 2;
       $30 = $17 + $80 | 0;
       $29 = HEAPF32[$30 >> 2];
       $32 = Math_fround($32 + Math_fround($8_1 * Math_fround(Math_fround(Math_fround($29 - $10_1) - Math_fround($0_1 * $16)) - Math_fround($4_1 * $14))));
       $10_1 = Math_fround($27 * $23);
       $81 = $34 + 2 << 2;
       $34 = $17 + $81 | 0;
       $23 = HEAPF32[$34 >> 2];
       $16 = Math_fround($32 + Math_fround($10_1 * Math_fround(Math_fround(Math_fround($23 - $22) - Math_fround($0_1 * $26)) - Math_fround($4_1 * $25))));
       $22 = HEAPF32[$18 + 16 >> 2];
       if ($16 >= $22) {
        break block29
       }
       $66 = $13_1 + ($66 << 2) | 0;
       $25 = HEAPF32[$66 >> 2];
       $14 = HEAPF32[$18 >> 2];
       $49 = $13_1 + ($49 << 2) | 0;
       $41 = $13_1 + ($41 << 2) | 0;
       $48 = $13_1 + ($48 << 2) | 0;
       $27 = Math_fround(Math_fround(Math_fround($25 + Math_fround($14 * Math_fround($14 * HEAPF32[$49 >> 2]))) + Math_fround($0_1 * Math_fround($0_1 * HEAPF32[$41 >> 2]))) + Math_fround($4_1 * Math_fround($4_1 * HEAPF32[$48 >> 2])));
       if ($27 <= Math_fround(0.0)) {
        break block29
       }
       $16 = Math_fround(Math_fround(Math_fround($22 - $16) / $27) * Math_fround(.5));
       $22 = Math_fround($25 * $16);
       HEAPF32[$30 >> 2] = $29 + Math_fround($8_1 * $22);
       HEAPF32[$28 >> 2] = $33 + Math_fround($7_1 * $22);
       HEAPF32[$34 >> 2] = $23 + Math_fround($10_1 * $22);
       $22 = Math_fround($16 * Math_fround(HEAPF32[$49 >> 2] * Math_fround(-$14)));
       HEAPF32[$24 >> 2] = HEAPF32[$24 >> 2] + Math_fround($7_1 * $22);
       HEAPF32[$35 >> 2] = HEAPF32[$35 >> 2] + Math_fround($8_1 * $22);
       HEAPF32[$31 >> 2] = Math_fround($10_1 * $22) + HEAPF32[$31 >> 2];
       $22 = Math_fround($16 * Math_fround(HEAPF32[$41 >> 2] * Math_fround(-$0_1)));
       HEAPF32[$21 >> 2] = HEAPF32[$21 >> 2] + Math_fround($7_1 * $22);
       HEAPF32[$19 >> 2] = HEAPF32[$19 >> 2] + Math_fround($8_1 * $22);
       HEAPF32[$20 >> 2] = Math_fround($10_1 * $22) + HEAPF32[$20 >> 2];
       $16 = Math_fround($16 * Math_fround(HEAPF32[$48 >> 2] * Math_fround(-$4_1)));
       $22 = Math_fround(HEAPF32[$38 >> 2] + Math_fround($7_1 * $16));
       HEAPF32[$38 >> 2] = $22;
       $25 = Math_fround(HEAPF32[$36 >> 2] + Math_fround($8_1 * $16));
       HEAPF32[$36 >> 2] = $25;
       $16 = Math_fround(Math_fround($10_1 * $16) + HEAPF32[$39 >> 2]);
       HEAPF32[$39 >> 2] = $16;
       $26 = HEAPF32[$28 >> 2];
       $22 = Math_fround(Math_fround($26 - HEAPF32[$9_1 + $79 >> 2]) - Math_fround(Math_fround(Math_fround($14 * Math_fround(HEAPF32[$24 >> 2] - HEAPF32[$9_1 + $51 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$21 >> 2] - HEAPF32[$9_1 + $47 >> 2]))) + Math_fround($4_1 * Math_fround($22 - HEAPF32[$9_1 + $55 >> 2]))));
       $29 = HEAPF32[$30 >> 2];
       $25 = Math_fround(Math_fround($29 - HEAPF32[$9_1 + $80 >> 2]) - Math_fround(Math_fround(Math_fround($14 * Math_fround(HEAPF32[$35 >> 2] - HEAPF32[$9_1 + $52 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$19 >> 2] - HEAPF32[$9_1 + $59 >> 2]))) + Math_fround($4_1 * Math_fround($25 - HEAPF32[$9_1 + $50 >> 2]))));
       $23 = HEAPF32[$34 >> 2];
       $14 = Math_fround(Math_fround($23 - HEAPF32[$9_1 + $81 >> 2]) - Math_fround(Math_fround(Math_fround($14 * Math_fround(HEAPF32[$31 >> 2] - HEAPF32[$9_1 + $67 >> 2])) + Math_fround($0_1 * Math_fround(HEAPF32[$20 >> 2] - HEAPF32[$9_1 + $78 >> 2]))) + Math_fround($4_1 * Math_fround($16 - HEAPF32[$9_1 + $69 >> 2]))));
       $0_1 = Math_fround(Math_fround(Math_fround($7_1 * $22) + Math_fround($8_1 * $25)) + Math_fround($10_1 * $14));
       $4_1 = Math_fround(Math_fround(HEAPF32[$66 >> 2] * Math_fround(.30000001192092896)) / $27);
       HEAPF32[$30 >> 2] = $29 - Math_fround($4_1 * Math_fround($25 - Math_fround($8_1 * $0_1)));
       HEAPF32[$28 >> 2] = $26 - Math_fround($4_1 * Math_fround($22 - Math_fround($7_1 * $0_1)));
       HEAPF32[$34 >> 2] = $23 - Math_fround($4_1 * Math_fround($14 - Math_fround($10_1 * $0_1)));
      }
      $12_1 = $12_1 + 16 | 0;
      $18 = $18 + 20 | 0;
      $15 = $15 - 1 | 0;
      if ($15) {
       continue
      }
      break;
     };
    }
    $35 = 0;
    HEAP32[322] = 0;
    $21 = HEAP32[261];
    $49 = HEAP32[284];
    block30 : {
     if (!$49) {
      break block30
     }
     if (($21 | 0) > 0) {
      $9_1 = 0;
      $33 = Math_fround(HEAP32[287] - 1 | 0);
      $13_1 = HEAP32[286];
      $37 = Math_fround($13_1 - 1 | 0);
      $34 = HEAP32[285];
      $40 = Math_fround($34 - 1 | 0);
      $4_1 = HEAPF32[293];
      $45 = HEAPF32[290];
      $22 = HEAPF32[292];
      $53 = HEAPF32[289];
      $25 = HEAPF32[291];
      $42 = HEAPF32[288];
      $28 = HEAP32[274];
      $20 = HEAP32[313];
      $17 = HEAP32[275];
      $12_1 = HEAP32[276];
      $52 = HEAP32[265];
      $59 = HEAP32[264];
      $18 = HEAP32[267];
      $51 = $34 + 1 << 2;
      $55 = Math_imul($13_1, $34) << 2;
      $15 = $21;
      while (1) {
       block32 : {
        if (HEAPF32[$18 >> 2] <= Math_fround(0.0)) {
         break block32
        }
        $30 = $9_1 + $59 | 0;
        $7_1 = HEAPF32[$30 >> 2];
        $36 = $9_1 + $52 | 0;
        $0_1 = Math_fround($7_1 - HEAPF32[$36 >> 2]);
        $10_1 = Math_fround($0_1 * $0_1);
        $38 = $30 + 4 | 0;
        $8_1 = HEAPF32[$38 >> 2];
        $48 = $36 + 4 | 0;
        $0_1 = Math_fround($8_1 - HEAPF32[$48 >> 2]);
        $27 = Math_fround($10_1 + Math_fround($0_1 * $0_1));
        $39 = $30 + 8 | 0;
        $10_1 = HEAPF32[$39 >> 2];
        $50 = $36 + 8 | 0;
        $0_1 = Math_fround($10_1 - HEAPF32[$50 >> 2]);
        $0_1 = Math_fround(HEAPF32[$12_1 >> 2] - Math_fround(Math_sqrt(Math_fround($27 + Math_fround($0_1 * $0_1)))));
        if ($0_1 > Math_fround(0.0)) {
         HEAPF32[$12_1 >> 2] = $0_1;
         break block32;
        }
        $0_1 = Math_fround(9.0);
        $7_1 = Math_fround(Math_fround($7_1 - $42) * $25);
        block33 : {
         if (!($7_1 >= Math_fround(0.0))) {
          break block33
         }
         $8_1 = Math_fround(Math_fround($8_1 - $53) * $22);
         if (!($8_1 >= Math_fround(0.0))) {
          break block33
         }
         $10_1 = Math_fround(Math_fround($10_1 - $45) * $4_1);
         if (!($10_1 >= Math_fround(0.0))) {
          break block33
         }
         if (!($7_1 < $40)) {
          break block33
         }
         if (!($8_1 < $37)) {
          break block33
         }
         if (!($10_1 < $33)) {
          break block33
         }
         if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
          $19 = ~~$7_1
         } else {
          $19 = -2147483648
         }
         $31 = $49 + ($19 << 2) | 0;
         if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
          $41 = ~~$8_1
         } else {
          $41 = -2147483648
         }
         if (Math_fround(Math_abs($10_1)) < Math_fround(2147483648.0)) {
          $24 = ~~$10_1
         } else {
          $24 = -2147483648
         }
         $31 = $31 + (Math_imul($34, $41 + Math_imul($24, $13_1) | 0) << 2) | 0;
         $47 = $31 + $55 | 0;
         $14 = HEAPF32[$47 >> 2];
         $0_1 = Math_fround($7_1 - Math_fround($19 | 0));
         $16 = Math_fround(HEAPF32[$47 + 4 >> 2] - $14);
         $27 = Math_fround($14 + Math_fround($0_1 * $16));
         $19 = $34 << 2;
         $32 = HEAPF32[$19 + $47 >> 2];
         $26 = Math_fround(HEAPF32[$47 + $51 >> 2] - $32);
         $14 = HEAPF32[$31 >> 2];
         $7_1 = Math_fround(HEAPF32[$31 + 4 >> 2] - $14);
         $23 = HEAPF32[$19 + $31 >> 2];
         $29 = Math_fround(HEAPF32[$31 + $51 >> 2] - $23);
         $57 = Math_fround($23 + Math_fround($0_1 * $29));
         $23 = Math_fround($14 + Math_fround($0_1 * $7_1));
         $14 = Math_fround($57 - $23);
         $8_1 = Math_fround($8_1 - Math_fround($41 | 0));
         $23 = Math_fround($23 + Math_fround($8_1 * $14));
         $57 = $27;
         $27 = Math_fround(Math_fround($32 + Math_fround($0_1 * $26)) - $27);
         $32 = Math_fround(Math_fround($57 + Math_fround($8_1 * $27)) - $23);
         $72 = Math_fround($4_1 * $32);
         $0_1 = Math_fround($10_1 - Math_fround($24 | 0));
         $73 = Math_fround($22 * Math_fround($14 + Math_fround($0_1 * Math_fround($27 - $14))));
         $7_1 = Math_fround($7_1 + Math_fround($8_1 * Math_fround($29 - $7_1)));
         $74 = Math_fround($25 * Math_fround($7_1 + Math_fround($0_1 * Math_fround(Math_fround($16 + Math_fround($8_1 * Math_fround($26 - $16))) - $7_1))));
         $0_1 = Math_fround($23 + Math_fround($0_1 * $32));
        }
        $7_1 = HEAPF32[$17 >> 2];
        $8_1 = HEAPF32[$20 >> 2];
        $10_1 = Math_fround($8_1 - $83);
        HEAPF32[$20 >> 2] = $10_1 < Math_fround(0.0) ? Math_fround(0.0) : $10_1;
        $7_1 = Math_fround(Math_fround($7_1 + $2_1) - $8_1);
        $7_1 = $7_1 > Math_fround(.003000000026077032) ? $7_1 : Math_fround(.003000000026077032);
        if ($7_1 <= $0_1) {
         HEAPF32[$12_1 >> 2] = Math_fround($0_1 - $7_1) * Math_fround(.699999988079071);
         break block32;
        }
        HEAP32[$12_1 >> 2] = 0;
        $35 = $35 + 1 | 0;
        HEAP32[322] = $35;
        $8_1 = Math_fround(Math_sqrt(Math_fround(Math_fround($72 * $72) + Math_fround(Math_fround($73 * $73) + Math_fround($74 * $74)))));
        if ($8_1 < Math_fround(9.999999974752427e-07)) {
         break block32
        }
        $10_1 = Math_fround(Math_fround(1.0) / $8_1);
        $8_1 = Math_fround($74 * $10_1);
        $14 = Math_fround($7_1 * Math_fround(.30000001192092896));
        $14 = $14 > Math_fround(2.7000000700354576e-03) ? $14 : Math_fround(2.7000000700354576e-03);
        $16 = Math_fround($14 - $0_1);
        $7_1 = Math_fround(Math_fround($7_1 - $0_1) * Math_fround(.20000000298023224));
        $0_1 = $0_1 < $14 ? ($7_1 < $16 ? $16 : $7_1) : $7_1;
        $0_1 = $0_1 > Math_fround(.019999999552965164) ? Math_fround(.019999999552965164) : $0_1;
        $7_1 = Math_fround(Math_fround($8_1 * $0_1) + HEAPF32[$30 >> 2]);
        HEAPF32[$30 >> 2] = $7_1;
        $14 = Math_fround($73 * $10_1);
        $16 = Math_fround(Math_fround($14 * $0_1) + HEAPF32[$38 >> 2]);
        HEAPF32[$38 >> 2] = $16;
        $10_1 = Math_fround($72 * $10_1);
        $27 = Math_fround(Math_fround($10_1 * $0_1) + HEAPF32[$39 >> 2]);
        HEAPF32[$39 >> 2] = $27;
        $26 = HEAPF32[$36 >> 2];
        $29 = Math_fround($7_1 - $26);
        $23 = HEAPF32[$48 >> 2];
        $32 = Math_fround($16 - $23);
        $44 = HEAPF32[$50 >> 2];
        $16 = Math_fround($27 - $44);
        $7_1 = Math_fround(Math_fround(Math_fround($8_1 * $29) + Math_fround($14 * $32)) + Math_fround($10_1 * $16));
        $16 = Math_fround($16 - Math_fround($10_1 * $7_1));
        $27 = $0_1 < $7_1 ? $0_1 : $7_1;
        if ($27 > Math_fround(0.0)) {
         HEAPF32[$48 >> 2] = $23 + Math_fround($14 * $27);
         HEAPF32[$36 >> 2] = $26 + Math_fround($8_1 * $27);
         HEAPF32[$50 >> 2] = $44 + Math_fround($10_1 * $27);
        }
        $10_1 = Math_fround(1.0);
        $8_1 = Math_fround($29 - Math_fround($8_1 * $7_1));
        $7_1 = Math_fround($32 - Math_fround($14 * $7_1));
        $14 = Math_fround(Math_sqrt(Math_fround(Math_fround($16 * $16) + Math_fround(Math_fround($8_1 * $8_1) + Math_fround($7_1 * $7_1)))));
        $0_1 = Math_fround($0_1 * HEAPF32[$28 >> 2]);
        if (!($14 <= $0_1)) {
         $10_1 = Math_fround(Math_fround($0_1 * Math_fround(.800000011920929)) / $14)
        }
        HEAPF32[$30 >> 2] = HEAPF32[$30 >> 2] - Math_fround($8_1 * $10_1);
        HEAPF32[$38 >> 2] = HEAPF32[$38 >> 2] - Math_fround($7_1 * $10_1);
        HEAPF32[$39 >> 2] = HEAPF32[$39 >> 2] - Math_fround($16 * $10_1);
       }
       $18 = $18 + 4 | 0;
       $9_1 = $9_1 + 12 | 0;
       $12_1 = $12_1 + 4 | 0;
       $17 = $17 + 4 | 0;
       $20 = $20 + 4 | 0;
       $28 = $28 + 4 | 0;
       $15 = $15 - 1 | 0;
       if ($15) {
        continue
       }
       break;
      };
     }
     if (($11_1 | 0) <= 0) {
      break block30
     }
     $29 = Math_fround(HEAP32[287] - 1 | 0);
     $15 = HEAP32[286];
     $23 = Math_fround($15 - 1 | 0);
     $28 = HEAP32[285];
     $33 = Math_fround($28 - 1 | 0);
     $4_1 = HEAPF32[293];
     $37 = HEAPF32[290];
     $16 = HEAPF32[292];
     $40 = HEAPF32[289];
     $27 = HEAPF32[291];
     $45 = HEAPF32[288];
     $30 = HEAP32[267];
     $34 = HEAP32[313];
     $36 = HEAP32[275];
     $38 = HEAP32[265];
     $17 = HEAP32[277];
     $39 = HEAP32[264];
     $9_1 = HEAP32[268];
     $51 = $28 + 1 << 2;
     $48 = Math_imul($15, $28) << 2;
     $13_1 = $11_1;
     while (1) {
      $50 = HEAP32[$9_1 >> 2];
      $12_1 = Math_imul($50, 12);
      $19 = $12_1 + $39 | 0;
      $0_1 = HEAPF32[$19 >> 2];
      $52 = HEAP32[$9_1 + 8 >> 2];
      $18 = Math_imul($52, 12);
      $31 = $18 + $39 | 0;
      $7_1 = HEAPF32[$31 >> 2];
      $59 = HEAP32[$9_1 + 4 >> 2];
      $24 = Math_imul($59, 12);
      $20 = $24 + $39 | 0;
      $8_1 = HEAPF32[$20 >> 2];
      block38 : {
       block37 : {
        $10_1 = HEAPF32[$17 >> 2];
        if (!($10_1 > Math_fround(0.0))) {
         $10_1 = Math_fround(Math_fround($0_1 + $8_1) + $7_1);
         $14 = Math_fround(Math_fround(HEAPF32[$19 + 8 >> 2] + HEAPF32[$20 + 8 >> 2]) + HEAPF32[$31 + 8 >> 2]);
         $7_1 = Math_fround(Math_fround(HEAPF32[$19 + 4 >> 2] + HEAPF32[$20 + 4 >> 2]) + HEAPF32[$31 + 4 >> 2]);
         break block37;
        }
        $25 = $10_1;
        $10_1 = Math_fround(Math_fround($0_1 + $8_1) + $7_1);
        $12_1 = $12_1 + $38 | 0;
        $24 = $24 + $38 | 0;
        $18 = $18 + $38 | 0;
        $0_1 = Math_fround(Math_fround(Math_fround($10_1 - HEAPF32[$12_1 >> 2]) - HEAPF32[$24 >> 2]) - HEAPF32[$18 >> 2]);
        $8_1 = Math_fround($0_1 * $0_1);
        $7_1 = Math_fround(Math_fround(HEAPF32[$19 + 4 >> 2] + HEAPF32[$20 + 4 >> 2]) + HEAPF32[$31 + 4 >> 2]);
        $0_1 = Math_fround(Math_fround(Math_fround($7_1 - HEAPF32[$12_1 + 4 >> 2]) - HEAPF32[$24 + 4 >> 2]) - HEAPF32[$18 + 4 >> 2]);
        $8_1 = Math_fround($8_1 + Math_fround($0_1 * $0_1));
        $14 = Math_fround(Math_fround(HEAPF32[$19 + 8 >> 2] + HEAPF32[$20 + 8 >> 2]) + HEAPF32[$31 + 8 >> 2]);
        $0_1 = Math_fround(Math_fround(Math_fround($14 - HEAPF32[$12_1 + 8 >> 2]) - HEAPF32[$24 + 8 >> 2]) - HEAPF32[$18 + 8 >> 2]);
        $0_1 = Math_fround($25 + Math_fround(Math_fround(Math_sqrt(Math_fround($8_1 + Math_fround($0_1 * $0_1)))) * Math_fround(-.3333333432674408)));
        if (!($0_1 > Math_fround(0.0))) {
         break block37
        }
        HEAPF32[$17 >> 2] = $0_1;
        break block38;
       }
       $0_1 = Math_fround(9.0);
       $8_1 = Math_fround(Math_fround(Math_fround($10_1 * Math_fround(.3333333432674408)) - $45) * $27);
       block39 : {
        if (!($8_1 >= Math_fround(0.0))) {
         break block39
        }
        $7_1 = Math_fround(Math_fround(Math_fround($7_1 * Math_fround(.3333333432674408)) - $40) * $16);
        if (!($7_1 >= Math_fround(0.0))) {
         break block39
        }
        $10_1 = Math_fround(Math_fround(Math_fround($14 * Math_fround(.3333333432674408)) - $37) * $4_1);
        if (!($10_1 >= Math_fround(0.0))) {
         break block39
        }
        if (!($8_1 < $33)) {
         break block39
        }
        if (!($7_1 < $23)) {
         break block39
        }
        if (!($10_1 < $29)) {
         break block39
        }
        if (Math_fround(Math_abs($8_1)) < Math_fround(2147483648.0)) {
         $24 = ~~$8_1
        } else {
         $24 = -2147483648
        }
        $18 = $49 + ($24 << 2) | 0;
        if (Math_fround(Math_abs($7_1)) < Math_fround(2147483648.0)) {
         $41 = ~~$7_1
        } else {
         $41 = -2147483648
        }
        if (Math_fround(Math_abs($10_1)) < Math_fround(2147483648.0)) {
         $12_1 = ~~$10_1
        } else {
         $12_1 = -2147483648
        }
        $18 = $18 + (Math_imul($28, $41 + Math_imul($12_1, $15) | 0) << 2) | 0;
        $47 = $18 + $48 | 0;
        $14 = HEAPF32[$47 >> 2];
        $0_1 = Math_fround($8_1 - Math_fround($24 | 0));
        $56 = Math_fround(HEAPF32[$47 + 4 >> 2] - $14);
        $43 = Math_fround($14 + Math_fround($0_1 * $56));
        $24 = $28 << 2;
        $61 = HEAPF32[$24 + $47 >> 2];
        $22 = Math_fround(HEAPF32[$47 + $51 >> 2] - $61);
        $14 = HEAPF32[$18 >> 2];
        $8_1 = Math_fround(HEAPF32[$18 + 4 >> 2] - $14);
        $26 = HEAPF32[$18 + $24 >> 2];
        $25 = Math_fround(HEAPF32[$18 + $51 >> 2] - $26);
        $32 = Math_fround($26 + Math_fround($0_1 * $25));
        $26 = Math_fround($14 + Math_fround($0_1 * $8_1));
        $14 = Math_fround($32 - $26);
        $7_1 = Math_fround($7_1 - Math_fround($41 | 0));
        $26 = Math_fround($26 + Math_fround($7_1 * $14));
        $32 = $43;
        $43 = Math_fround(Math_fround($61 + Math_fround($0_1 * $22)) - $43);
        $53 = Math_fround(Math_fround($32 + Math_fround($7_1 * $43)) - $26);
        $61 = Math_fround($4_1 * $53);
        $0_1 = Math_fround($10_1 - Math_fround($12_1 | 0));
        $43 = Math_fround($16 * Math_fround($14 + Math_fround($0_1 * Math_fround($43 - $14))));
        $8_1 = Math_fround($8_1 + Math_fround($7_1 * Math_fround($25 - $8_1)));
        $56 = Math_fround($27 * Math_fround($8_1 + Math_fround($0_1 * Math_fround(Math_fround($56 + Math_fround($7_1 * Math_fround($22 - $56))) - $8_1))));
        $0_1 = Math_fround($26 + Math_fround($0_1 * $53));
       }
       $12_1 = $50 << 2;
       $24 = $59 << 2;
       $18 = $52 << 2;
       $7_1 = Math_fround($82 + Math_fround(Math_fround(Math_fround(Math_fround(Math_fround(Math_fround(HEAPF32[$12_1 + $36 >> 2] + HEAPF32[$24 + $36 >> 2]) + HEAPF32[$18 + $36 >> 2]) - HEAPF32[$12_1 + $34 >> 2]) - HEAPF32[$24 + $34 >> 2]) - HEAPF32[$18 + $34 >> 2]) * Math_fround(.3333333432674408)));
       if ($7_1 <= $0_1) {
        HEAPF32[$17 >> 2] = Math_fround($0_1 - $7_1) * Math_fround(.699999988079071);
        break block38;
       }
       HEAP32[$17 >> 2] = 0;
       $8_1 = Math_fround(Math_sqrt(Math_fround(Math_fround($61 * $61) + Math_fround(Math_fround($43 * $43) + Math_fround($56 * $56)))));
       if ($8_1 < Math_fround(9.999999974752427e-07)) {
        break block38
       }
       $10_1 = HEAPF32[$12_1 + $30 >> 2];
       $14 = HEAPF32[$24 + $30 >> 2];
       $22 = HEAPF32[$18 + $30 >> 2];
       $25 = Math_fround(Math_fround($10_1 + $14) + $22);
       if ($25 <= Math_fround(0.0)) {
        break block38
       }
       $32 = $10_1;
       $10_1 = Math_fround($7_1 * Math_fround(.30000001192092896));
       $10_1 = $10_1 > Math_fround(2.7000000700354576e-03) ? $10_1 : Math_fround(2.7000000700354576e-03);
       $26 = Math_fround($10_1 - $0_1);
       $7_1 = Math_fround(Math_fround($7_1 - $0_1) * Math_fround(.20000000298023224));
       $0_1 = $0_1 < $10_1 ? ($7_1 < $26 ? $26 : $7_1) : $7_1;
       $0_1 = Math_fround(($0_1 > Math_fround(.019999999552965164) ? Math_fround(.019999999552965164) : $0_1) * Math_fround(Math_fround(3.0) / Math_fround($8_1 * $25)));
       $7_1 = Math_fround($32 * $0_1);
       HEAPF32[$19 + 4 >> 2] = Math_fround($43 * $7_1) + HEAPF32[$19 + 4 >> 2];
       HEAPF32[$19 + 8 >> 2] = Math_fround($61 * $7_1) + HEAPF32[$19 + 8 >> 2];
       HEAPF32[$19 >> 2] = Math_fround($56 * $7_1) + HEAPF32[$19 >> 2];
       $7_1 = Math_fround($14 * $0_1);
       HEAPF32[$20 + 4 >> 2] = Math_fround($43 * $7_1) + HEAPF32[$20 + 4 >> 2];
       HEAPF32[$20 + 8 >> 2] = Math_fround($61 * $7_1) + HEAPF32[$20 + 8 >> 2];
       HEAPF32[$20 >> 2] = Math_fround($56 * $7_1) + HEAPF32[$20 >> 2];
       $0_1 = Math_fround($22 * $0_1);
       HEAPF32[$31 + 4 >> 2] = Math_fround($43 * $0_1) + HEAPF32[$31 + 4 >> 2];
       HEAPF32[$31 + 8 >> 2] = Math_fround($61 * $0_1) + HEAPF32[$31 + 8 >> 2];
       HEAPF32[$31 >> 2] = Math_fround($56 * $0_1) + HEAPF32[$31 >> 2];
      }
      $9_1 = $9_1 + 12 | 0;
      $17 = $17 + 4 | 0;
      $13_1 = $13_1 - 1 | 0;
      if ($13_1) {
       continue
      }
      break;
     };
    }
    if (($21 | 0) > 0) {
     $9_1 = 0;
     $20 = HEAP32[274];
     $18 = HEAP32[276];
     $24 = HEAP32[266];
     $19 = HEAP32[265];
     $31 = HEAP32[264];
     $12_1 = HEAP32[267];
     $28 = ($60 | 0) != ($65 | 0);
     $17 = $21;
     while (1) {
      block43 : {
       if (HEAPF32[$12_1 >> 2] <= Math_fround(0.0)) {
        break block43
       }
       $15 = $9_1 + $31 | 0;
       $13_1 = $9_1 + $19 | 0;
       $0_1 = HEAPF32[$13_1 >> 2];
       $10_1 = Math_fround(HEAPF32[$15 >> 2] - $0_1);
       $30 = $15 + 4 | 0;
       $34 = $13_1 + 4 | 0;
       $7_1 = Math_fround(HEAPF32[$30 >> 2] - HEAPF32[$34 >> 2]);
       $36 = $15 + 8 | 0;
       $13_1 = $13_1 + 8 | 0;
       $14 = Math_fround(HEAPF32[$36 >> 2] - HEAPF32[$13_1 >> 2]);
       $4_1 = Math_fround(Math_sqrt(Math_fround(Math_fround(Math_fround($10_1 * $10_1) + Math_fround($7_1 * $7_1)) + Math_fround($14 * $14))));
       if ($6_1 < $4_1) {
        $8_1 = $0_1;
        $0_1 = Math_fround($6_1 / $4_1);
        $10_1 = Math_fround($10_1 * $0_1);
        HEAPF32[$15 >> 2] = $8_1 + $10_1;
        $7_1 = Math_fround($7_1 * $0_1);
        HEAPF32[$30 >> 2] = $7_1 + HEAPF32[$34 >> 2];
        $14 = Math_fround($14 * $0_1);
        HEAPF32[$36 >> 2] = $14 + HEAPF32[$13_1 >> 2];
        $4_1 = $6_1;
       }
       $0_1 = $46;
       if (HEAPF32[$18 >> 2] <= Math_fround(0.0)) {
        $0_1 = HEAPF32[$20 >> 2];
        $0_1 = Math_fround($46 * Math_fround(Math_fround(($0_1 < Math_fround(.75) ? $0_1 : Math_fround(.75)) * Math_fround(-.20000000298023224)) + Math_fround(1.0)));
       }
       $15 = $9_1 + $24 | 0;
       HEAPF32[$15 >> 2] = $10_1 * $0_1;
       HEAPF32[$15 + 8 >> 2] = $14 * $0_1;
       HEAPF32[$15 + 4 >> 2] = $7_1 * $0_1;
       if ($28) {
        break block43
       }
       $3_1 = $3_1 < $4_1 ? $4_1 : $3_1;
       $63 = Math_fround($63 + Math_fround($4_1 * $4_1));
      }
      $12_1 = $12_1 + 4 | 0;
      $9_1 = $9_1 + 12 | 0;
      $18 = $18 + 4 | 0;
      $20 = $20 + 4 | 0;
      $17 = $17 - 1 | 0;
      if ($17) {
       continue
      }
      break;
     };
    }
    block44 : {
     if (!($5_1 > Math_fround(0.0))) {
      break block44
     }
     if (($11_1 | 0) <= 0) {
      break block44
     }
     $20 = HEAP32[268];
     $13_1 = HEAP32[266];
     while (1) {
      $15 = $13_1 + Math_imul(HEAP32[$20 >> 2], 12) | 0;
      $4_1 = HEAPF32[$15 >> 2];
      $9_1 = $13_1 + Math_imul(HEAP32[$20 + 4 >> 2], 12) | 0;
      $17 = $13_1 + Math_imul(HEAP32[$20 + 8 >> 2], 12) | 0;
      $0_1 = Math_fround(Math_fround(Math_fround($4_1 + HEAPF32[$9_1 >> 2]) + HEAPF32[$17 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$15 >> 2] = $4_1 + Math_fround(Math_fround($0_1 - $4_1) * $5_1);
      $7_1 = HEAPF32[$15 + 4 >> 2];
      $4_1 = Math_fround(Math_fround(Math_fround($7_1 + HEAPF32[$9_1 + 4 >> 2]) + HEAPF32[$17 + 4 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$15 + 4 >> 2] = $7_1 + Math_fround(Math_fround($4_1 - $7_1) * $5_1);
      $7_1 = HEAPF32[$9_1 >> 2];
      HEAPF32[$9_1 >> 2] = $7_1 + Math_fround(Math_fround($0_1 - $7_1) * $5_1);
      $7_1 = HEAPF32[$9_1 + 4 >> 2];
      HEAPF32[$9_1 + 4 >> 2] = $7_1 + Math_fround(Math_fround($4_1 - $7_1) * $5_1);
      $7_1 = HEAPF32[$17 >> 2];
      HEAPF32[$17 >> 2] = $7_1 + Math_fround(Math_fround($0_1 - $7_1) * $5_1);
      $0_1 = HEAPF32[$17 + 4 >> 2];
      HEAPF32[$17 + 4 >> 2] = $0_1 + Math_fround(Math_fround($4_1 - $0_1) * $5_1);
      $4_1 = HEAPF32[$15 + 8 >> 2];
      $0_1 = Math_fround(Math_fround(Math_fround($4_1 + HEAPF32[$9_1 + 8 >> 2]) + HEAPF32[$17 + 8 >> 2]) * Math_fround(.3333333432674408));
      HEAPF32[$15 + 8 >> 2] = $4_1 + Math_fround(Math_fround($0_1 - $4_1) * $5_1);
      $4_1 = HEAPF32[$9_1 + 8 >> 2];
      HEAPF32[$9_1 + 8 >> 2] = $4_1 + Math_fround(Math_fround($0_1 - $4_1) * $5_1);
      $4_1 = HEAPF32[$17 + 8 >> 2];
      HEAPF32[$17 + 8 >> 2] = $4_1 + Math_fround(Math_fround($0_1 - $4_1) * $5_1);
      $20 = $20 + 12 | 0;
      $11_1 = $11_1 - 1 | 0;
      if ($11_1) {
       continue
      }
      break;
     };
    }
    $60 = $60 + 1 | 0;
    if (($60 | 0) != ($1_1 | 0)) {
     continue
    }
    break;
   };
   $15 = HEAP32[312];
  }
  HEAPF32[319] = $35 | 0;
  HEAPF32[318] = $15 | 0;
  HEAPF32[317] = $62 * $3_1;
  HEAPF32[316] = Math_fround($62 * Math_fround($62 * $63)) / Math_fround(($21 >>> 0 <= 1 ? 1 : $21) | 0);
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
