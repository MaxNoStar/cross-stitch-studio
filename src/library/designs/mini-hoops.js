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
