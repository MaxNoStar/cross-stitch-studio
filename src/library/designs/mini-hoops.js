/* Mini Hoop designs (1.2" / 30 mm hoops).
   Original hand-composed micro cross-stitch patterns sized to stay strictly under 1" across
   on 14-count Aida (circular stitch reach <= 13 stitches, <= 0.93" on 14ct) and finer fabrics. */

CS.registerDesign({
  id: 'mini-red-rose',
  title: 'Mini Red Rose',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'rose', 'flower', 'floral', 'romantic'],
  legend: { L: '3801', R: '321', r: '815', g: '702', G: '700', d: '890' },
  grid: `
    ....LRRr....
    ...LLRRrr...
    ..LLRrrRRr..
    ..LRrLLrRr..
    ..LRrRrrRr..
    ...RRRRrr...
    ....rrrr....
    ..ggdGGdgg..
    .ggG.GG.Ggg.
    ..d..GG..d..
    .....gG.....
    .....GG.....
  `,
  backstitch: [
    [5, 3, 6.5, 2.5, '902'], [6.5, 2.5, 7.5, 3.5, '902'], [7.5, 3.5, 7, 4.8, '902'],
    [7, 4.8, 5, 4.8, '902'], [5, 4.8, 4.2, 3.5, '902']
  ]
});

CS.registerDesign({
  id: 'mini-pink-tulip',
  title: 'Mini Pink Tulip',
  season: 'spring',
  tags: ['mini-hoop', 'mini', 'small', 'tulip', 'flower', 'floral', 'spring'],
  legend: { W: '3713', L: '3326', P: '899', p: '309', g: '702', G: '700', d: '890' },
  grid: `
    ...L.P.p...
    ..LLLPppp..
    ..LWPPPPP..
    ..LWPPPpp..
    ..LLPPPpp..
    ...PPppp...
    ....gGd....
    .g..gGd..g.
    .gG.gGd.Gg.
    ..gGgGdGg..
    ..gGGdGGg..
    ....GdG....
  `
});

CS.registerDesign({
  id: 'mini-sunflower',
  title: 'Mini Sunflower',
  season: 'summer',
  tags: ['mini-hoop', 'mini', 'small', 'sunflower', 'flower', 'summer', 'garden'],
  legend: { Y: '743', y: '742', O: '741', b: '801', B: '3371' },
  grid: `
    ...Y.Y.Y...
    .Y.YyOyY.Y.
    ..YOOyOOY..
    YyObbBbbOyY
    .yObBBBbOy.
    YObBbbbBbOY
    .yObBBBbOy.
    YyObbBbbOyY
    ..YOOyOOY..
    .Y.YyOyY.Y.
    ...Y.Y.Y...
  `,
  knots: [[4.5, 4.5, '743'], [6.5, 4.5, '743'], [4.5, 6.5, '743'], [6.5, 6.5, '743']]
});

CS.registerDesign({
  id: 'mini-daisy',
  title: 'Mini Wild Daisy',
  season: 'spring',
  tags: ['mini-hoop', 'mini', 'small', 'daisy', 'flower', 'spring', 'garden'],
  legend: { W: 'B5200', w: '415', Y: '743', y: '741', g: '702', G: '700' },
  grid: `
    ....W.W....
    ..W.WwW.W..
    .WwWWwWWwW.
    ..wWYYYWw..
    WwWYYyYYWwW
    ..wWYYYWw..
    .WwWWwWWwW.
    ..W.wGw.W..
    ..g..G..g..
    ..gG.G.Gg..
    ...gGGgG...
    .....G.....
  `,
  backstitch: [
    [4, 0, 5, 0, '318'], [6, 0, 7, 0, '318'], [2, 1, 3, 1, '318'], [8, 1, 9, 1, '318'],
    [1, 2, 2, 1, '318'], [10, 2, 9, 1, '318'], [0, 4, 0, 5, '318'], [11, 4, 11, 5, '318'],
    [1, 7, 2, 8, '318'], [10, 7, 9, 8, '318'], [4, 3, 7, 3, '741'], [4, 6, 7, 6, '741']
  ]
});

CS.registerDesign({
  id: 'mini-honeybee',
  title: 'Mini Honeybee',
  season: 'spring',
  tags: ['mini-hoop', 'mini', 'small', 'bee', 'honeybee', 'insect', 'spring', 'nature'],
  legend: { W: 'B5200', b: '3756', B: '3755', Y: '743', y: '742', K: '310', k: '413' },
  grid: `
    ............
    ...BB..BB...
    ..BWWBBWWB..
    ..bWWbbWWb..
    ...bbBBbb...
    ..KKYYKYYk..
    .KkKYYKYYKy.
    .KKKYYKYYKyK
    ..KKyyKyyKy.
    ....yYKyy...
    ............
  `,
  backstitch: [
    [2, 5, 1, 3.5, '310'], [3, 5, 2.5, 3, '310']
  ],
  knots: [[1, 3.5, '310'], [2.5, 3, '310']]
});

CS.registerDesign({
  id: 'mini-butterfly',
  title: 'Mini Monarch Butterfly',
  season: 'summer',
  tags: ['mini-hoop', 'mini', 'small', 'butterfly', 'monarch', 'insect', 'summer', 'nature'],
  legend: { K: '310', W: 'B5200', O: '740', o: '970', Y: '742' },
  grid: `
    ...........
    ..KK...KK..
    .KWKK.KKWK.
    KOOOK.KOOOK
    KOYOKKKOYOK
    KOOOKKKOOOK
    .KKoKKKoKK.
    .KooKKKooK.
    .KWoKKKoWK.
    ..KK.K.KK..
    ...........
  `,
  backstitch: [
    [5.2, 4, 4, 1.5, '310'], [5.8, 4, 7, 1.5, '310']
  ],
  knots: [[4, 1.5, '310'], [7, 1.5, '310']]
});

CS.registerDesign({
  id: 'mini-strawberry',
  title: 'Mini Strawberry',
  season: 'summer',
  tags: ['mini-hoop', 'mini', 'small', 'strawberry', 'fruit', 'berry', 'summer', 'kitchen'],
  legend: { g: '702', G: '700', d: '890', L: '666', R: '321', r: '815', Y: '744' },
  grid: `
    .....d.....
    ...g.G.g...
    ..ggGGGgg..
    .LLgGgGgRR.
    .LYLLRRYRR.
    .LLLRRRRrr.
    .LRLYRYRrr.
    ..RRRRRrr..
    ..RRYRRrr..
    ...RRRrr...
    ....Rrr....
    .....r.....
  `
});

CS.registerDesign({
  id: 'mini-mushroom',
  title: 'Mini Red Toadstool',
  season: 'autumn',
  tags: ['mini-hoop', 'mini', 'small', 'mushroom', 'toadstool', 'woodland', 'autumn', 'nature'],
  legend: { W: 'B5200', L: '666', R: '321', r: '815', c: '3865', C: '739', t: '738', g: '702', G: '700' },
  grid: `
    ....RRR....
    ..LLWRRrr..
    .LLLRRRRrr.
    .LWRRWRRRr.
    LLLRRRRRWr.
    RRRWWrrrrrr
    .rtttttttr.
    ....cCC....
    ....cCC....
    ...ccCCt...
    ..gcCCCtg..
    ...gGGGg...
  `
});

CS.registerDesign({
  id: 'mini-autumn-leaf',
  title: 'Mini Maple Leaf',
  season: 'autumn',
  tags: ['mini-hoop', 'mini', 'small', 'leaf', 'maple', 'autumn', 'fall', 'nature'],
  legend: { Y: '742', O: '970', R: '900', r: '815', B: '433' },
  grid: `
    .....Y.....
    ....YOY....
    ...YOOOR...
    .Y.OOORR.R.
    .YOOOOORRr.
    .OOOOORRRr.
    ..OORRRRrr.
    .OORRRRRrr.
    ...RRRRrr..
    .....B.....
    .....B.....
    ....B......
  `,
  backstitch: [
    [5.5, 8.5, 5.5, 3, '433'], [5.5, 7, 3, 5, '433'], [5.5, 7, 8, 5, '433']
  ]
});

CS.registerDesign({
  id: 'mini-snowflake',
  title: 'Mini Ice Snowflake',
  season: 'winter',
  tags: ['mini-hoop', 'mini', 'small', 'snowflake', 'snow', 'winter', 'ice', 'christmas'],
  legend: { W: 'B5200', L: '3756', B: '3755', D: '799' },
  grid: `
    .....B.....
    ..L.BWB.L..
    .LDB.B.BDL.
    ..B.LWL.B..
    .B.LWDWL.B.
    BWB.DWD.BWB
    .B.LWDWL.B.
    ..B.LWL.B..
    .LDB.B.BDL.
    ..L.BWB.L..
    .....B.....
  `,
  knots: [[5.5, 5.5, 'E168', 'bead']]
});

CS.registerDesign({
  id: 'mini-christmas-tree',
  title: 'Mini Evergreen Tree',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'tree', 'ornament', 'winter', 'evergreen'],
  legend: { Y: 'E3821', l: '702', G: '699', d: '890', R: '321', O: '743', B: '433', b: '801' },
  grid: `
    .....Y.....
    ....YYY....
    ....lGd....
    ...lGRdd...
    ..lGOGGdd..
    ...lGGdd...
    ..lGRGGOd..
    .lGGOGGGRd.
    .lGRGGGddd.
    ..GGdGGdd..
    ....BBb....
    ....BBb....
  `,
  knots: [[5.5, 1.5, 'E3821', 'bead']]
});

CS.registerDesign({
  id: 'mini-holly-berries',
  title: 'Mini Holly & Berries',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'holly', 'berries', 'winter', 'ornament'],
  legend: { l: '702', G: '699', d: '890', L: '666', R: '321', r: '815' },
  grid: `
    ............
    ............
    ..lG....Gl..
    .lGGd..dGGl.
    lGGdGLRdGGdl
    .dGGGRRdGGd.
    lGGdLRRLdGGl
    .dGGRrRrGGd.
    ..dd.rr.dd..
    ............
    ............
  `,
  backstitch: [
    [1, 4, 4.5, 5.5, '890'], [11, 4, 7.5, 5.5, '890']
  ]
});

CS.registerDesign({
  id: 'mini-pumpkin',
  title: 'Mini Harvest Pumpkin',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'halloween', 'thanksgiving', 'autumn', 'pumpkin', 'harvest'],
  legend: { B: '433', b: '801', g: '702', G: '700', Y: '742', O: '740', o: '970', d: '900' },
  grid: `
    .....bB.....
    .....Bgg....
    ...ooBdoG...
    .ooOdOOdOoo.
    oOOdOYOOdOOo
    oOOdOYOOdOOo
    oOOdOOOOdOOo
    oOOdOOOOdOOo
    .ooOdOOdOoo.
    ..dddOOddd..
    ............
  `
});

CS.registerDesign({
  id: 'mini-shamrock',
  title: 'Mini Lucky Shamrock',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'stpatrick', 'shamrock', 'clover', 'luck', 'spring', 'irish'],
  legend: { l: '703', g: '702', G: '700', d: '890' },
  grid: `
    ....l.g....
    ...lgGgG...
    ...lgGGG...
    ....gGd....
    .lg..d..gG.
    lggG.d.GGGd
    lgGGdddGGGd
    .gGGGdGGGd.
    ..dd.G.dd..
    .....G.....
    ....Gd.....
    ...Gd......
  `
});

CS.registerDesign({
  id: 'mini-valentine-heart',
  title: 'Mini Stitched Heart',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'valentine', 'heart', 'love', 'romantic'],
  legend: { W: 'B5200', L: '3801', R: '321', r: '815', d: '902' },
  grid: `
    ...........
    ..LL...RR..
    .LWWL.RRRR.
    LWLLLRRRRrr
    LLLRRRRRRrr
    LLRRRRRRRrd
    .RRRRRRRrd.
    ..RRRRRrd..
    ...RRRrd...
    ....Rrd....
    .....d.....
  `
});

CS.registerDesign({
  id: 'mini-music-note',
  title: 'Mini Beamed Eighth Notes',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'notes', 'melody', 'musician'],
  legend: { K: '310', k: '413', W: 'B5200', Y: 'E3821' },
  grid: `
    ............
    ......KKKK..
    ....KKKKKk..
    ....Kkkk.K..
    ..Y.K....K..
    ....K....K..
    ....K..KKK..
    ..KKK.KWKK..
    .KWKK.KKKk..
    ..KKk..kk...
    ............
  `,
  knots: [[2.5, 4.5, 'E3821'], [10.5, 3.5, 'E3821']]
});

CS.registerDesign({
  id: 'mini-crescent-moon',
  title: 'Mini Crescent Moon & Stars',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'moon', 'stars', 'celestial', 'night', 'sky'],
  legend: { W: 'B5200', L: '744', Y: '743', y: '742', B: '336', b: '820' },
  grid: `
    ....bbb....
    ..bbLLybb..
    .bbLYbbWbb.
    .bLYbbbbbbb
    bbLYbbbbbWb
    bbLYbbbbbbb
    bbLYbbWbbbb
    .bLYbbbbbbb
    .bbLYybbbB.
    ..bbLyyBBB.
    ....BBB....
  `,
  knots: [[7.5, 2.5, 'E3821'], [9.5, 4.5, 'E3821'], [6.5, 6.5, 'E3821']]
});

CS.registerDesign({
  id: 'mini-black-cat',
  title: 'Mini Sitting Cat',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'cat', 'kitten', 'pet', 'animal', 'cute', 'halloween'],
  legend: { K: '310', k: '413', G: '702', P: '3326', R: '321', Y: 'E3821' },
  grid: `
    ...K...K...
    ...KP.PK...
    ..KKKKKKK..
    ..KGKKKGK..
    ..KKKPKKK..
    ...RRYRR...
    ..kkKKKKK..
    ..kKKKKKK.K
    ..kKKKKKK.K
    ..kKKKKKKK.
    ...kKKKKK..
    ....kKKk...
  `,
  backstitch: [
    [2.5, 4, 1, 3.6, '415'], [2.5, 4.5, 1, 4.7, '415'],
    [8.5, 4, 10, 3.6, '415'], [8.5, 4.5, 10, 4.7, '415']
  ]
});

/* ---- Christmas Mini Hoops ---- */

CS.registerDesign({
  id: 'mini-santa-hat',
  title: 'Mini Santa Hat',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'santa', 'hat', 'winter', 'ornament'],
  legend: { L: '666', R: '321', r: '815', W: 'B5200', w: '762', g: '415' },
  grid: `
    ............
    ....LLRR....
    ...LLRRRRr..
    ..LLRRRRrrr.
    ..LLRRRrr.Rr
    .LLRRRRr.wWw
    .LRRRRRr.WWw
    .wWWWWWWw.g.
    .WWWWWWww...
    ..ggwwgg....
    ............
  `,
  backstitch: [
    [1, 7, 9, 7, '318'], [1, 7, 1, 9, '318'], [1, 9, 2, 10, '318'],
    [2, 10, 8, 10, '318'], [8, 10, 9, 9, '318'], [9, 9, 9, 7, '318'],
    [9.5, 5, 11.5, 5, '318'], [11.5, 5, 12, 5.5, '318'], [12, 5.5, 12, 6.8, '318'],
    [12, 6.8, 11.2, 7.8, '318'], [11.2, 7.8, 10, 7.8, '318'], [10, 7.8, 9, 7, '318'],
    [9, 7, 9, 5.5, '318'], [9, 5.5, 9.5, 5, '318']
  ]
});

CS.registerDesign({
  id: 'mini-candy-cane',
  title: 'Mini Candy Cane',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'candy cane', 'sweets', 'holly', 'ornament'],
  legend: { L: '666', R: '321', r: '815', W: 'B5200', w: '762', g: '702', G: '699', d: '890' },
  grid: `
    ...wWLR....
    ..LRWWLR...
    ..Ww..Rw...
    ..RL..WW...
    ..wW.gLRg..
    ....gGLLGg.
    ....dGRRGd.
    .....gWWgd.
    ......Rw...
    ......LR...
    ......wW...
    ......Lr...
  `,
  backstitch: [
    [3, 0, 7, 0, '318'], [2, 1, 3, 0, '318'], [7, 0, 8, 1, '318'],
    [2, 1, 2, 5, '318'], [2, 5, 4, 5, '318'], [4, 2, 4, 5, '318'],
    [4, 2, 6, 2, '318'], [6, 2, 6, 4, '318'], [8, 1, 8, 4, '318'],
    [6, 8, 6, 12, '318'], [8, 8, 8, 12, '318'], [6, 12, 8, 12, '318']
  ]
});

CS.registerDesign({
  id: 'mini-christmas-bauble',
  title: 'Mini Red Bauble',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'bauble', 'ornament', 'ball', 'gold'],
  legend: { Y: 'E3821', y: '783', W: 'B5200', L: '666', R: '321', r: '815', d: '814' },
  grid: `
    .....Y.....
    ....yYy....
    ....YYY....
    ...LLRRr...
    ..LWWLRRr..
    .LLWLRRRrd.
    .LRRRYRRRd.
    .LYYYWYYYd.
    .LRRRYRRRd.
    .RRRRRRrdd.
    ..RRRRrrd..
    ...RRddd...
  `,
  knots: [[5.5, 7.5, 'E3821', 'bead']]
});

CS.registerDesign({
  id: 'mini-christmas-wreath',
  title: 'Mini Evergreen Wreath',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'wreath', 'evergreen', 'holly', 'bow', 'ornament'],
  legend: { l: '702', G: '699', d: '890', L: '666', R: '321', Y: 'E3821' },
  grid: `
    ...lGGGd...
    ..lGGGGGd..
    .lGGdGdGGd.
    lGGd...dGGd
    GGG.....dGG
    GGd.....GGG
    dGG.....dGd
    dGGG...dGGd
    .dGRLRLRGd.
    ..dRRYRRd..
    ...RL.LR...
  `,
  knots: [
    [5.5, 1.5, '666'], [1.5, 4.5, '666'], [9.5, 5.5, '666'],
    [2.5, 7.5, '666'], [8.5, 3.5, '666'], [5.5, 9.5, 'E3821', 'bead']
  ]
});

CS.registerDesign({
  id: 'mini-christmas-stocking',
  title: 'Mini Holiday Stocking',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'stocking', 'fireplace', 'cozy', 'ornament'],
  legend: { Y: 'E3821', W: 'B5200', w: '762', g: '415', L: '666', R: '321', r: '815', e: '702', G: '699' },
  grid: `
    .......Y...
    ...wWWWWw..
    ...WWWWwg..
    ....YYYY...
    ....LLRr...
    ....LLRr...
    ....LRRr...
    ..LLLRReG..
    .eeLLRRGG..
    .eGLRRRGG..
    ..GGRRRG...
    ...rrrr....
  `,
  backstitch: [
    [3.3, 1, 8.7, 1, '415'], [3, 1.3, 3.3, 1, '415'], [8.7, 1, 9, 1.3, '415'],
    [3, 1.3, 3, 3, '415'], [9, 1.3, 9, 3, '415'],
    [7, 1, 7.5, 0, 'E3821'], [7.5, 0, 8, 1, 'E3821']
  ]
});

CS.registerDesign({
  id: 'mini-gingerbread',
  title: 'Mini Gingerbread Man',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'gingerbread', 'cookie', 'sweets', 'cute'],
  legend: { t: '436', B: '435', b: '434', W: 'B5200', K: '3371', R: '666', G: '702' },
  grid: `
    ....tBb....
    ...tKBKb...
    ...tBBBb...
    ....BBB....
    .tWBBBBBWb.
    .bWBBGBBWb.
    ...tBBBb...
    ...tBRBb...
    ...tBBBb...
    ..tBB.BBb..
    ..tWW.WWb..
    ...Bb.Bb...
  `,
  backstitch: [
    [4.1, 2.5, 4.9, 2.95, 'B5200'], [4.9, 2.95, 6.1, 2.95, 'B5200'], [6.1, 2.95, 6.9, 2.5, 'B5200']
  ]
});

CS.registerDesign({
  id: 'mini-christmas-bell',
  title: 'Mini Golden Bell',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'bell', 'bells', 'gold', 'holly', 'bow', 'ornament'],
  legend: { L: '666', R: '321', g: '702', G: '699', W: '745', Y: 'E3821', y: '783', d: '780' },
  grid: `
    ...LR.RL...
    ..gGRLRGg..
    ...gWYYg...
    ...WYYyd...
    ...WYYyd...
    ..WWYYyyd..
    ..WYYyyyd..
    .WWYYYYydd.
    .WYYYYyydd.
    ..ddyyydd..
    ....dYd....
    ...........
  `,
  backstitch: [
    [1.5, 9, 9.5, 9, '780']
  ],
  knots: [[5.5, 10.5, 'E3821', 'bead']]
});

CS.registerDesign({
  id: 'mini-snowman',
  title: 'Mini Top-Hat Snowman',
  season: 'holiday',
  tags: ['mini-hoop', 'mini', 'small', 'christmas', 'snowman', 'winter', 'snow', 'top hat', 'scarf'],
  legend: { K: '310', k: '413', L: '666', R: '321', O: '740', W: 'B5200', b: '3756', B: '3755' },
  grid: `
    ....kKK....
    ....RRR....
    ...KKKKK...
    ...bWWWB...
    ..bWKWKWB..
    ..bWWOWWB..
    ...LRRRL...
    ..bWWKWRB..
    .bWWWWWRBB.
    .bWWWKWWBB.
    ..BBWWWBB..
    ...BBBBB...
  `,
  backstitch: [
    [2, 7.5, 0.5, 6, '433'], [1, 6.5, 0.5, 7, '433'],
    [9, 7.5, 10.5, 6, '433'], [10, 6.5, 10.5, 7, '433'],
    [5.5, 5.5, 7, 5.5, '740']
  ]
});

/* ---- Music Mini Hoops ---- */

CS.registerDesign({
  id: 'mini-violin',
  title: 'Mini Violin & Bow',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'violin', 'instrument', 'strings', 'classical'],
  legend: { Y: '977', A: '976', B: '434', d: '433', K: '310', w: '739' },
  grid: `
    .....B.....
    ....dKd....
    .....K.....
    ...dBKAd...
    ..dYAKABd..
    ...dBKAd...
    ...dBwAd...
    ..dYAAABd..
    .dYYAKAAAd.
    .dYAAKAAAd.
    ..dKKKBBd..
    ...ddddd...
  `,
  backstitch: [
    [3.8, 1.2, 4.6, 1.2, '310'], [6.4, 1.2, 7.2, 1.2, '310'],
    [3.8, 1.8, 4.6, 1.8, '310'], [6.4, 1.8, 7.2, 1.8, '310'],
    [5.3, 1.8, 5.3, 8.2, '739'], [5.7, 1.8, 5.7, 8.2, 'E3821'],
    [3.9, 5.7, 3.6, 6.9, '310'], [7.1, 5.7, 7.4, 6.9, '310'],
    [1.2, 7.8, 9.6, 2.2, '433'], [1.4, 8.1, 9.8, 2.5, '739']
  ],
  knots: [[1.4, 7.8, '310']]
});

CS.registerDesign({
  id: 'mini-treble-clef',
  title: 'Mini Treble Clef',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'clef', 'treble clef', 'notes', 'melody'],
  legend: { K: '310', k: '413' },
  grid: `
    .....KK....
    ....K..K...
    ....K..K...
    .....KK....
    ....KK.....
    ...K.K.k...
    ..K..K..K..
    ..K.kK..K..
    ...KKKKK...
    .....K.....
    ...K.K.....
    ...KK......
  `,
  backstitch: [
    [4.5, 2.5, 4.5, 1.2, '310'], [4.5, 1.2, 5.5, 0.5, '310'], [5.5, 0.5, 6.5, 0.5, '310'],
    [6.5, 0.5, 7.5, 1.5, '310'], [7.5, 1.5, 7.5, 2.5, '310'], [7.5, 2.5, 5.5, 3.8, '310'],
    [5.5, 3.8, 3.5, 5.2, '310'], [3.5, 5.2, 2.5, 6.5, '310'], [2.5, 6.5, 2.5, 7.5, '310'],
    [2.5, 7.5, 3.8, 8.5, '310'], [3.8, 8.5, 7.2, 8.5, '310'], [7.2, 8.5, 8.5, 7.5, '310'],
    [8.5, 7.5, 8.5, 6.3, '310'], [8.5, 6.3, 7.3, 5.5, '310'], [7.3, 5.5, 5.8, 5.5, '310'],
    [5.8, 5.5, 4.8, 6.5, '310'], [4.8, 6.5, 5.5, 7.3, '310'], [5.5, 0.8, 5.5, 10.5, '310'],
    [5.5, 10.5, 4.5, 11.5, '310'], [4.5, 11.5, 3.5, 11.2, '310'], [3.5, 11.2, 3.5, 10.5, '310']
  ],
  knots: [[2.0, 3.5, 'E3821'], [9.0, 4.5, 'E3821']]
});

CS.registerDesign({
  id: 'mini-bass-clef',
  title: 'Mini Bass Clef',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'clef', 'bass clef', 'notes', 'melody'],
  legend: { K: '310', k: '413' },
  grid: `
    ...........
    ...KKKK....
    ..K...KK.K.
    .KKk...K...
    .KK....K...
    .......K.K.
    ......KK...
    .....KK....
    ...KKk.....
    ..kk.......
    ...........
  `,
  backstitch: [
    [2.5, 2.5, 3.5, 1.5, '310'], [3.5, 1.5, 6.5, 1.5, '310'], [6.5, 1.5, 7.5, 3.0, '310'],
    [7.5, 3.0, 7.5, 5.5, '310'], [7.5, 5.5, 5.5, 7.5, '310'], [5.5, 7.5, 2.5, 9.5, '310']
  ],
  knots: [[9.5, 2.5, '310'], [9.5, 5.5, '310'], [2.5, 7.0, 'E3821']]
});

CS.registerDesign({
  id: 'mini-piano-keys',
  title: 'Mini Piano Keys',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'piano', 'keys', 'keyboard', 'instrument'],
  legend: { B: '434', d: '433', Y: 'E3821', r: '815', W: '3865', w: '762', K: '310', k: '413' },
  grid: `
    ...BBBBBB...
    ..BdYYYYdB..
    .BrrrrrrrrB.
    BWKWKWWKWKWB
    BWKWKWWKWKWB
    BWkWkWWkWkWB
    BWWWWWWWWWWB
    BWWWWWWWWWWB
    .BwwwwwwwwB.
    ..BBBBBBBB..
    ...dddddd...
  `,
  backstitch: [
    [2.5, 6, 2.5, 9, '414'], [4.5, 6, 4.5, 9, '414'], [6, 3, 6, 9, '414'],
    [7.5, 6, 7.5, 9, '414'], [9.5, 6, 9.5, 9, '414']
  ]
});

CS.registerDesign({
  id: 'mini-golden-harp',
  title: 'Mini Golden Harp',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'harp', 'strings', 'instrument', 'gold', 'classical'],
  legend: { W: '3822', Y: 'E3821', y: '783', d: '780' },
  grid: `
    ...WYd.....
    ..WYYy.Yd..
    ..WY.yYYd..
    ..WY....Yd.
    ..WY...yYd.
    ..WY...ydd.
    ..WY..ydd..
    ..WY.ydd...
    ..WYydd....
    ..WYYdd....
    ..yYYYd....
    ...ddd.....
  `,
  backstitch: [
    [4.5, 2.0, 4.5, 8.5, '729'], [5.5, 2.5, 5.5, 7.5, '729'],
    [6.5, 2.5, 6.5, 6.5, '729'], [7.5, 2.5, 7.5, 5.5, '729']
  ]
});

CS.registerDesign({
  id: 'mini-musical-heart',
  title: 'Mini Musical Heart',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'notes', 'heart', 'love', 'melody'],
  legend: { L: '3801', R: '321', r: '815', d: '902', W: 'B5200' },
  grid: `
    ...........
    ..LL...RR..
    .LLLL.RRRR.
    LLLRRRRRRrr
    LLLRRWWWRrr
    LLRRRWRWRrd
    .RRRWWRRRd.
    ..RRWWRrd..
    ...RRRrd...
    ....Rrd....
    .....d.....
  `,
  backstitch: [
    [5.4, 7.6, 5.4, 4.3, 'B5200'], [5.4, 4.3, 7.5, 4.3, 'B5200'], [7.5, 4.3, 7.5, 5.6, 'B5200']
  ],
  knots: [[2.2, 3.2, 'E3821'], [8.8, 6.2, 'E3821']]
});

CS.registerDesign({
  id: 'mini-acoustic-guitar',
  title: 'Mini Acoustic Guitar',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'guitar', 'acoustic', 'strings', 'instrument'],
  legend: { T: '738', H: '437', B: '435', d: '433', K: '310' },
  grid: `
    ....dKd....
    .....K.....
    .....K.....
    ...BBKBB...
    ..BTTKTTB..
    ...BTTTB...
    ..BTTKTTB..
    .BTTTTTTTB.
    .BTTKKKTTB.
    .BHTTTTTHB.
    ..BHHHHHB..
    ...BBBBB...
  `,
  backstitch: [
    [5.2, 0.8, 5.2, 8.3, '415'], [5.8, 0.8, 5.8, 8.3, 'E168'],
    [4.1, 8.4, 6.9, 8.4, '739']
  ]
});

CS.registerDesign({
  id: 'mini-vinyl-record',
  title: 'Mini Vinyl Record',
  season: 'everyday',
  tags: ['mini-hoop', 'mini', 'small', 'music', 'vinyl', 'record', 'album', 'retro'],
  legend: { K: '310', k: '3799', g: '414', s: '318', L: '666', R: '321', Y: 'E3821', W: '3865' },
  grid: `
    ...kKKKk...
    ..KkgKKKK..
    .KgsKKKKKK.
    KgsKKKKKKKk
    KgKKLRRKKKk
    KKKKRWRKKKk
    KKKKYYRKKgk
    kKKKKKKKsgK
    .KKKKKKsgK.
    ..KKKKgkK..
    ...kKKKk...
  `
});
