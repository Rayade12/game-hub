// PROTOTYPE - NOT FOR PRODUCTION
// Written by tools/bake-fx.mjs: the frames of assets/fx/*.webp (effects of pixelfx, MIT: assets/fx/LICENSE.txt).
'use strict';
const FX_FPS = 20;
const FX_SHEETS = {
  shield: {"w":68,"h":71,"ox":34,"oy":59,"cols":30,"n":48},
  leaf: {"w":101,"h":90,"ox":52,"oy":82,"cols":20,"n":24},
  arrow: {"w":84,"h":13,"ox":82,"oy":6,"cols":12,"n":12},
  spark: {"w":90,"h":59,"ox":22,"oy":48,"cols":10,"n":10},
  rune: {"w":110,"h":95,"ox":55,"oy":61,"cols":18,"n":26},
  stars: {"w":162,"h":152,"ox":90,"oy":129,"cols":12,"n":44},
  heal: {"w":222,"h":110,"ox":111,"oy":71,"cols":9,"n":41},
  bless: {"w":46,"h":120,"ox":23,"oy":108,"cols":30,"n":30},
  flurry: {"w":129,"h":73,"ox":14,"oy":60,"cols":15,"n":19},
  crit: {"w":158,"h":119,"ox":63,"oy":85,"cols":12,"n":18},
};
