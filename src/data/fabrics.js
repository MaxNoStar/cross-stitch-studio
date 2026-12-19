/* Fabrics, fabric colors and hoop sizes */
window.CS = window.CS || {};
(function () {
  // count = threads (or blocks) per inch. stitchesPerInch accounts for working over 2 threads on evenweave/linen.
  CS.FABRICS = [
    { id: 'aida11', name: 'Aida 11 count', type: 'aida', count: 11, over: 1, strands: 3 },
    { id: 'aida14', name: 'Aida 14 count', type: 'aida', count: 14, over: 1, strands: 2 },
    { id: 'aida16', name: 'Aida 16 count', type: 'aida', count: 16, over: 1, strands: 2 },
    { id: 'aida18', name: 'Aida 18 count', type: 'aida', count: 18, over: 1, strands: 2 },
    { id: 'aida20', name: 'Aida 20 count', type: 'aida', count: 20, over: 1, strands: 1 },
    { id: 'aida22', name: 'Hardanger 22 count', type: 'aida', count: 22, over: 1, strands: 1 },
    { id: 'even25', name: 'Evenweave 25 count (over 2)', type: 'evenweave', count: 25, over: 2, strands: 2 },
    { id: 'even28', name: 'Evenweave 28 count (over 2)', type: 'evenweave', count: 28, over: 2, strands: 2 },
    { id: 'even32', name: 'Evenweave 32 count (over 2)', type: 'evenweave', count: 32, over: 2, strands: 2 },
    { id: 'linen28', name: 'Linen 28 count (over 2)', type: 'linen', count: 28, over: 2, strands: 2 },
    { id: 'linen32', name: 'Linen 32 count (over 2)', type: 'linen', count: 32, over: 2, strands: 2 },
    { id: 'linen36', name: 'Linen 36 count (over 2)', type: 'linen', count: 36, over: 2, strands: 1 },
    { id: 'linen40', name: 'Linen 40 count (over 2)', type: 'linen', count: 40, over: 2, strands: 1 }
  ];
  CS.FABRICS.forEach(f => { f.spi = f.count / f.over; });
  CS.getFabric = id => CS.FABRICS.find(f => f.id === id) || CS.FABRICS[1];

  CS.FABRIC_COLORS = [
    { id: 'white', name: 'White', hex: '#FBFBF8' },
    { id: 'antique', name: 'Antique White', hex: '#F4EEDD' },
    { id: 'ivory', name: 'Ivory', hex: '#F7F1E1' },
    { id: 'cream', name: 'Cream', hex: '#F1E6C8' },
    { id: 'oatmeal', name: 'Oatmeal', hex: '#DDD0B5' },
    { id: 'natural', name: 'Natural Linen', hex: '#CDBB9A' },
    { id: 'sage', name: 'Sage', hex: '#C3CDB4' },
    { id: 'skyblue', name: 'Light Blue', hex: '#C9DDEB' },
    { id: 'pink', name: 'Blush Pink', hex: '#F3D6D6' },
    { id: 'lavender', name: 'Lavender', hex: '#DCD3E8' },
    { id: 'lemon', name: 'Lemon', hex: '#F5EDB8' },
    { id: 'gray', name: 'Dove Gray', hex: '#C8C8C6' },
    { id: 'christmasred', name: 'Christmas Red', hex: '#A8202C' },
    { id: 'christmasgreen', name: 'Christmas Green', hex: '#1F5A36' },
    { id: 'navy', name: 'Navy', hex: '#1F2A44' },
    { id: 'black', name: 'Black', hex: '#1A1A1A' }
  ];
  CS.getFabricColor = id => CS.FABRIC_COLORS.find(f => f.id === id) || CS.FABRIC_COLORS[0];

  // Embroidery hoop inner diameters in inches (1.2" = 30 mm mini pendant hoop)
  CS.HOOPS = [1.2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14];
  CS.HOOP_MARGIN_IN = 0.5; // stitch-free margin inside standard hoops (3"+) on each side
  CS.hoopMargin = function (hoopIn) {
    return hoopIn < 3 ? 0.125 : CS.HOOP_MARGIN_IN;
  };

  /* Usable stitching diameter (stitches) inside a hoop's circle */
  CS.hoopCapacity = function (hoopIn, fabricId) {
    const f = CS.getFabric(fabricId);
    const usable = Math.max(0.25, hoopIn - CS.hoopMargin(hoopIn) * 2);
    return Math.floor(usable * f.spi);
  };
  /* Does a circular stitched reach (diameter in stitches) fit inside the hoop? */
  CS.fitsHoopReach = function (reach, hoopIn, fabricId) {
    return reach <= CS.hoopCapacity(hoopIn, fabricId) + 0.5;
  };
  /* Does a w x h design fit inside the hoop circle? (rectangle inscribed in circle) */
  CS.fitsHoop = function (w, h, hoopIn, fabricId) {
    return CS.fitsHoopReach(Math.sqrt(w * w + h * h), hoopIn, fabricId);
  };
  CS.STRAND_LENGTH_SKEIN_CM = 800; // 8 m skein, 6 strands
})();
