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

  CS.registerDesign = function (d) {
    d.kind = 'pixel';
    d.rows = CS.parseGrid(d.grid);
    d.width = Math.max.apply(null, d.rows.map(r => r.length));
    d.height = d.rows.length;
    d.backstitch = d.backstitch || [];
    d.knots = d.knots || [];
    CS.LIBRARY.push(d);
  };

  CS.registerGenerator = function (g) {
    g.kind = 'generator';
    CS.LIBRARY.push(g);
  };
})();
