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
  slash: {"w":109,"h":98,"ox":30,"oy":90,"cols":10,"n":10},
  twin: {"w":85,"h":107,"ox":1,"oy":86,"cols":11,"n":11},
  pierce: {"w":133,"h":76,"ox":110,"oy":73,"cols":9,"n":9},
  zap: {"w":111,"h":72,"ox":73,"oy":36,"cols":12,"n":12},
  smite: {"w":180,"h":179,"ox":90,"oy":146,"cols":11,"n":14},
  claw: {"w":63,"h":57,"ox":1,"oy":46,"cols":10,"n":10},
  blunt: {"w":84,"h":74,"ox":36,"oy":55,"cols":14,"n":14},
  slam: {"w":245,"h":156,"ox":124,"oy":101,"cols":8,"n":20},
  poof: {"w":82,"h":95,"ox":48,"oy":77,"cols":20,"n":20},
};
