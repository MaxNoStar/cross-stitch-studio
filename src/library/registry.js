/* Design library registry.
   Hand-drawn designs:  CS.registerDesign({ id, title, season, tags, legend, grid, backstitch?, knots?, note? })
   Procedural designs:  CS.registerGenerator({ id, title, season, tags, generate(w, h, opts) => Pattern })  */
window.CS = window.CS || {};
(function () {
  CS.LIBRARY = CS.LIBRARY || [];
  CS.SEASONS = [
    { id: 'spring', label: 'Spring' },
    { id: 'summer', label: 'Summer' },
    { id: 'autumn', label: 'Autumn' },
    { id: 'winter', label: 'Winter' },
    { id: 'holiday', label: 'Holidays' },
    { id: 'everyday', label: 'Every Day' }
  ];

  /* Holiday groups for the library's second row of chips. A holiday design belongs to the first group
     whose tags it carries; anything unmatched goes to "Other". */
  CS.HOLIDAYS = [
    { id: 'christmas', label: 'Christmas', tags: ['christmas'] },
    { id: 'hanukkah', label: 'Hanukkah', tags: ['hanukkah'] },
    { id: 'newyear', label: 'New Year', tags: ['newyear'] },
    { id: 'valentine', label: "Valentine's", tags: ['valentine'] },
    { id: 'stpatrick', label: "St Patrick's", tags: ['stpatrick'] },
    { id: 'easter', label: 'Easter', tags: ['easter'] },
    { id: 'parents', label: "Mother's & Father's Day", tags: ['mothersday', 'fathersday'] },
    { id: 'july4', label: 'July 4th', tags: ['july4'] },
    { id: 'halloween', label: 'Halloween', tags: ['halloween'] },
    { id: 'thanksgiving', label: 'Thanksgiving', tags: ['thanksgiving'] },
    { id: 'world', label: 'Around the World', tags: ['kwanzaa', 'diwali', 'lunarnewyear', 'diadelosmuertos'] },
    { id: 'celebrations', label: 'Birthdays & Weddings', tags: ['birthday', 'wedding'] },
    { id: 'other', label: 'Other', tags: [] }
  ];
  CS.holidayOf = function (d) {
    if (d.season !== 'holiday') return null;
    const tags = d.tags || [];
    const g = CS.HOLIDAYS.find(h => h.tags.some(t => tags.includes(t)));
    return g ? g.id : 'other';
  };
  // Specific name for a design's holiday, e.g. "Diwali" rather than its group "Around the World".
  CS.HOLIDAY_NAMES = { mothersday: "Mother's Day", fathersday: "Father's Day", kwanzaa: 'Kwanzaa', diwali: 'Diwali',
    lunarnewyear: 'Lunar New Year', diadelosmuertos: 'Día de los Muertos', birthday: 'Birthday', wedding: 'Wedding' };
  CS.holidayLabel = function (d) {
    const id = CS.holidayOf(d);
    if (!id || id === 'other') return null;
    const g = CS.HOLIDAYS.find(h => h.id === id);
    const t = g.tags.length > 1 && (d.tags || []).find(x => g.tags.includes(x));
    return (t && CS.HOLIDAY_NAMES[t]) || g.label;
  };

  // Themed collections that cut across seasons (shown as their own chip row in the Library).
  CS.COLLECTIONS = [
    { id: 'mini', label: 'Mini Hoops (1.2")', tags: ['mini-hoop'] },
    { id: 'music', label: 'Music & Violin', tags: ['music', 'violin'] },
    { id: 'flowers', label: 'Tulips & Roses', tags: ['tulip', 'tulips', 'rose', 'roses'] },
    { id: 'jewelry', label: 'Jewelry', tags: ['jewelry', 'wearable'] },
  ];
  CS.inCollection = function (d, id) {
    const c = CS.COLLECTIONS.find(x => x.id === id);
    return !!c && (d.tags || []).some(t => c.tags.includes(t));
  };

  CS.parseGrid = function (grid) {
    const rows = grid.split('\n').map(r => r.replace(/\s+$/, '')).filter(r => r.trim().length);
    // strip common leading indentation
    const indent = Math.min.apply(null, rows.map(r => r.match(/^ */)[0].length));
    return rows.map(r => r.slice(indent));
  };

  /* Widest stitched span (diameter in stitches) through a pixel design's center */
  CS.designReach = function (d) {
    const cx = d.width / 2, cy = d.height / 2;
    let m = 0;
    const cell = (x, y) => {
      const dx = Math.max(Math.abs(x - cx), Math.abs(x + 1 - cx));
      const dy = Math.max(Math.abs(y - cy), Math.abs(y + 1 - cy));
      const r2 = dx * dx + dy * dy;
      if (r2 > m) m = r2;
    };
    d.rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') cell(x, y); });
    (d.backstitch || []).forEach(b => {
      m = Math.max(m, (b[0] - cx) ** 2 + (b[1] - cy) ** 2, (b[2] - cx) ** 2 + (b[3] - cy) ** 2);
    });
    (d.knots || []).forEach(k => { m = Math.max(m, (k[0] - cx) ** 2 + (k[1] - cy) ** 2); });
    return m ? 2 * Math.sqrt(m) : Math.hypot(d.width, d.height);
  };

  CS.registerDesign = function (d) {
    d.kind = 'pixel';
    d.rows = CS.parseGrid(d.grid);
    d.width = Math.max.apply(null, d.rows.map(r => r.length));
    d.height = d.rows.length;
    d.backstitch = d.backstitch || [];
    d.knots = d.knots || [];
    d.reach = CS.designReach(d);
    CS.LIBRARY.push(d);
  };

  CS.registerGenerator = function (g) {
    g.kind = 'generator';
    CS.LIBRARY.push(g);
  };
})();
