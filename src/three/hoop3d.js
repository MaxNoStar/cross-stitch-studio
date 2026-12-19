/* 3D embroidery hoop view (Three.js r158, global THREE). Units are inches. */
window.CS = window.CS || {};
(function () {
  class Orbit {
    constructor(cam, dom, onChange) {
      this.cam = cam; this.dom = dom; this.onChange = onChange;
      this.target = new THREE.Vector3(0, 0, 0);
      this.theta = 0; this.phi = Math.PI / 2 - 0.12; this.radius = 12;
      this.minR = 2; this.maxR = 60; this.pan = new THREE.Vector3();
      this.auto = false; this.vel = { t: 0, p: 0 };
      let drag = null; const pointers = new Map();
      dom.addEventListener('contextmenu', e => e.preventDefault());
      dom.addEventListener('pointerdown', e => {
        dom.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        drag = { x: e.clientX, y: e.clientY, btn: e.button, shift: e.shiftKey, pinch: pointers.size === 2 ? this._pinchDist(pointers) : 0 };
        this.vel = { t: 0, p: 0 };
      });
      dom.addEventListener('pointermove', e => {
        if (!drag) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2) {
          const d = this._pinchDist(pointers);
          if (drag.pinch) this.zoom(drag.pinch / d);
          drag.pinch = d; return;
        }
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY;
        if (drag.btn === 2 || drag.shift) {
          const s = this.radius * 0.0018;
          const right = new THREE.Vector3().setFromMatrixColumn(this.cam.matrix, 0), up = new THREE.Vector3().setFromMatrixColumn(this.cam.matrix, 1);
          this.target.addScaledVector(right, -dx * s).addScaledVector(up, dy * s);
        } else {
          this.vel = { t: -dx * 0.008, p: -dy * 0.008 };
          this.theta += this.vel.t; this.phi += this.vel.p;
        }
        this.update();
      });
      const end = e => { pointers.delete(e.pointerId); if (!pointers.size) drag = null; };
      dom.addEventListener('pointerup', end); dom.addEventListener('pointercancel', end);
      dom.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0015)); }, { passive: false });
    }
    _pinchDist(m) { const a = [...m.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; }
    zoom(f) { this.radius = Math.max(this.minR, Math.min(this.maxR, this.radius * f)); this.update(); }
    step() {
      let moved = false;
      if (this.auto) { this.theta += 0.004; moved = true; }
      if (Math.abs(this.vel.t) + Math.abs(this.vel.p) > 0.0002) {
        this.theta += this.vel.t * 0.92; this.phi += this.vel.p * 0.92;
        this.vel.t *= 0.92; this.vel.p *= 0.92; moved = true;
      }
      if (moved) this.update();
      return moved;
    }
    update() {
      this.phi = Math.max(0.05, Math.min(Math.PI - 0.05, this.phi));
      const sp = Math.sin(this.phi);
      this.cam.position.set(this.target.x + this.radius * sp * Math.sin(this.theta), this.target.y + this.radius * Math.cos(this.phi), this.target.z + this.radius * sp * Math.cos(this.theta));
      this.cam.lookAt(this.target);
      this.onChange && this.onChange();
    }
  }

  function woodTexture() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#D9B27C'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 140; i++) {
      const y = Math.random() * c.height, a = 0.05 + Math.random() * 0.12;
      g.strokeStyle = Math.random() < 0.5 ? `rgba(120,70,30,${a})` : `rgba(255,235,200,${a})`;
      g.lineWidth = 0.5 + Math.random() * 2.5;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= c.width; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 2.5);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  class Hoop3D {
    constructor(host) {
      this.host = host;
      this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      host.appendChild(this.renderer.domElement);
      this.renderer.domElement.className = 'hoop-canvas';

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#EFE8DC');
      this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 500);
      this.controls = new Orbit(this.camera, this.renderer.domElement, () => { this.dirty = true; });

      this.scene.add(new THREE.HemisphereLight(0xfff8ee, 0x8a7a66, 0.9));
      const key = new THREE.DirectionalLight(0xffffff, 1.6);
      key.position.set(-6, 9, 12); key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 });
      key.shadow.bias = -0.0005;
      this.scene.add(key);
      this.keyLight = key;
      const rim = new THREE.DirectionalLight(0xffe7c4, 0.6); rim.position.set(8, -3, -10); this.scene.add(rim);
      const fill = new THREE.DirectionalLight(0xdfe8ff, 0.35); fill.position.set(10, 2, 6); this.scene.add(fill);

      // backdrop wall that receives the hoop's shadow
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.18 }));
      wall.position.z = -3.2; wall.receiveShadow = true; this.scene.add(wall);
      this.wall = wall;

      this.group = new THREE.Group(); this.scene.add(this.group);
      this.wood = woodTexture();
      this.pattern = null; this.hoopIn = 0; this.dirty = true;
      this._loop = this._loop.bind(this);
      this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(host);
      this.resize();
      requestAnimationFrame(this._loop);
    }
    /* move the 3D view into another container (the library preview and the designer share one WebGL context) */
    attach(host) {
      if (host === this.host) return;
      this._ro.unobserve(this.host);
      this.host = host; host.appendChild(this.renderer.domElement);
      this._ro.observe(host); this.resize();
    }
    resize() {
      const r = this.host.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      this.renderer.setSize(r.width, r.height, false);
      this.renderer.domElement.style.width = r.width + 'px'; this.renderer.domElement.style.height = r.height + 'px';
      this.camera.aspect = r.width / r.height; this.camera.updateProjectionMatrix(); this.dirty = true;
    }
    _loop() {
      requestAnimationFrame(this._loop);
      if (!this.host.offsetParent) return; // hidden
      if (this.controls.step()) this.dirty = true;
      this.wall.visible = this.camera.position.z > this.wall.position.z + 1;
      if (this.dirty) { this.renderer.render(this.scene, this.camera); this.dirty = false; }
    }
    resetView() {
      const R = this.hoopIn / 2 || 3;
      const s = Math.min(1, (this.hoopIn || 6) / 3);
      this.camera.near = Math.min(0.1, R * 0.08);
      this.camera.updateProjectionMatrix();
      this.controls.theta = 0; this.controls.phi = Math.PI / 2 - 0.12;
      this.controls.radius = R * 4.4 + 3 * (0.72 + 0.28 * s); this.controls.target.set(0, 0.22 * (1 - s), 0);
      this.controls.minR = R * 0.6; this.controls.maxR = R * 14;
      this.controls.update();
    }
    setAutoRotate(on) { this.controls.auto = on; }
    showBack() { this.controls.theta = Math.PI; this.controls.update(); }

    _buildHoop(hoopIn) {
      // clear
      while (this.group.children.length) { const o = this.group.children.pop(); o.traverse && o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
      const s = Math.min(1, hoopIn / 3), ringScale = 0.55 + 0.45 * s, hw = 0.35 + 0.65 * s;
      const R = hoopIn / 2, thick = (0.13 + hoopIn * 0.006) * ringScale, height = (0.32 + hoopIn * 0.012) * ringScale;
      this.R = R; this.thick = thick; this.height = height;
      const woodMat = new THREE.MeshStandardMaterial({ map: this.wood, color: 0xffffff, roughness: 0.62, metalness: 0.0 });
      woodMat.map.repeat.set(Math.max(2, Math.round(hoopIn)), 1);
      const ring = (inner, t, h) => {
        // rounded rectangle profile revolved around the Y axis, then rotated so the hoop faces +Z
        const pts = [], rr = Math.min(t, h) * 0.35, steps = 6;
        const corner = (cx, cy, a0) => { for (let i = 0; i <= steps; i++) { const a = a0 + i / steps * Math.PI / 2; pts.push(new THREE.Vector2(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)); } };
        corner(inner + t - rr, -h / 2 + rr, -Math.PI / 2);
        corner(inner + t - rr, h / 2 - rr, 0);
        corner(inner + rr, h / 2 - rr, Math.PI / 2);
        corner(inner + rr, -h / 2 + rr, Math.PI);
        pts.push(pts[0].clone());
        const g = new THREE.LatheGeometry(pts, 160);
        const m = new THREE.Mesh(g, woodMat);
        m.rotation.x = Math.PI / 2; m.castShadow = true; m.receiveShadow = true;
        return m;
      };
      const inner = ring(R, thick, height);
      const gap = 0.035 * ringScale;
      const outerIn = R + thick + gap;
      const outer = ring(outerIn, thick, height * 1.02);
      this.group.add(inner, outer);
      // clamp tabs + screw at the top of the outer ring
      const tabW = (0.22 + hoopIn * 0.008) * hw, tabH = (0.5 + hoopIn * 0.01) * hw, tabD = height * 1.02;
      const tabGeo = new THREE.BoxGeometry(tabW, tabH, tabD);
      const yTop = outerIn + thick * 0.5 + tabH / 2 - 0.08 * hw;
      [-1, 1].forEach(side => {
        const tab = new THREE.Mesh(tabGeo, woodMat);
        tab.position.set(side * (tabW / 2 + 0.03 * hw), yTop, 0); tab.castShadow = true; this.group.add(tab);
      });
      const brass = new THREE.MeshStandardMaterial({ color: 0xC9A045, metalness: 0.9, roughness: 0.3 });
      const screwLen = tabW * 2 + 0.5 * hw;
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * hw, 0.045 * hw, screwLen, 16), brass);
      screw.rotation.z = Math.PI / 2; screw.position.set(0.1 * hw, yTop + tabH * 0.12, 0); this.group.add(screw);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * hw, 0.16 * hw, 0.16 * hw, 24), brass);
      head.rotation.z = Math.PI / 2; head.position.set(0.1 * hw + screwLen / 2 + 0.06 * hw, yTop + tabH * 0.12, 0); head.castShadow = true; this.group.add(head);
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * hw, 0.09 * hw, 0.08 * hw, 6), brass);
      nut.rotation.z = Math.PI / 2; nut.position.set(-(tabW + 0.12 * hw), yTop + tabH * 0.12, 0); this.group.add(nut);
      // ribbon loop for hanging
      const ry = yTop + tabH / 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.05 * hw, ry - 0.05 * hw, 0), new THREE.Vector3(-0.35 * hw, ry + 0.6 * hw, -0.05 * hw), new THREE.Vector3(0, ry + 1.05 * hw, -0.08 * hw),
        new THREE.Vector3(0.35 * hw, ry + 0.6 * hw, -0.05 * hw), new THREE.Vector3(0.05 * hw, ry - 0.05 * hw, 0)]);
      const ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.035 * hw, 8, false), new THREE.MeshStandardMaterial({ color: this.ribbonColor || 0xB33B4B, roughness: 0.5 }));
      ribbon.castShadow = true; ribbon.scale.set(1, 1, 1); this.group.add(ribbon);
      this.ribbon = ribbon;
      // fabric sheet
      const F = hoopIn + 3.2 * (0.1 + 0.9 * s); // fabric square size
      this.fabricSize = F;
      const seg = 140;
      const geo = new THREE.PlaneGeometry(F, F, seg, seg);
      const pos = geo.attributes.position;
      const R1 = outerIn + thick + 0.02 * ringScale, top = height / 2;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x);
        let z, dy = 0;
        if (r <= R) z = top + 0.004;                       // drum-tight across the inner ring
        else if (r <= R + thick) z = top + 0.008;          // over the inner ring's front edge
        else if (r <= R1) z = top - (r - R - thick) / (R1 - R - thick) * height; // tucked between the rings
        else {                                             // loose cloth hanging out the back
          const d = r - R1;
          z = -top - d * 0.5 - d * d * 0.08 + Math.sin(a * 9 + d * 1.5) * 0.05 * d;
          dy = -d * d * 0.04;
        }
        pos.setZ(i, z); pos.setY(i, y + dy);
      }
      geo.computeVertexNormals();
      this.frontMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.FrontSide, bumpScale: 0.6 });
      this.backMat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, side: THREE.BackSide });
      const front = new THREE.Mesh(geo, this.frontMat), back = new THREE.Mesh(geo, this.backMat);
      front.receiveShadow = true; front.castShadow = true; back.receiveShadow = true;
      this.group.add(front, back);
      this.wall.position.z = -(3.2 * (0.35 + 0.65 * s)) - hoopIn * 0.15;
      if (this.keyLight) {
        const sf = Math.max(3, Math.min(12, hoopIn * 2.2));
        Object.assign(this.keyLight.shadow.camera, { left: -sf, right: sf, top: sf, bottom: -sf });
        this.keyLight.shadow.camera.updateProjectionMatrix();
      }
    }

    setPattern(p) {
      this.pattern = p;
      if (p.hoop !== this.hoopIn) { this.hoopIn = p.hoop; this._buildHoop(p.hoop); this.resetView(); }
      this.updateTexture();
    }

    updateTexture() {
      const p = this.pattern; if (!p) return;
      const fab = CS.getFabric(p.fabricId), F = this.fabricSize;
      const stitchesAcross = F * fab.spi;
      const maxTex = Math.min(4096, this.renderer.capabilities.maxTextureSize);
      let size = 2048;
      if (2048 / stitchesAcross < 14 && maxTex >= 4096) size = 4096;
      const px = size / stitchesAcross; // pixels per stitch
      const fabricHex = CS.getFabricColor(p.fabricColor).hex;
      const ox = size / 2 - p.width * px / 2, oy = size / 2 - p.height * px / 2;

      const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
      const front = this._front || mk(); if (front.width !== size) { front.width = front.height = size; }
      const g = front.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = fabricHex; g.fillRect(0, 0, size, size);
      // weave over the whole sheet (aligned with the stitch grid)
      g.save(); g.translate(ox - Math.ceil(ox / px) * px, oy - Math.ceil(oy / px) * px);
      CS.drawWeave(g, 0, 0, Math.ceil(size / px) + 2, Math.ceil(size / px) + 2, px, fabricHex);
      g.restore();
      CS.renderPattern(g, p, { cell: px, mode: px >= 5 ? 'realistic' : 'color', ox, oy, noBackground: true });
      this._front = front;

      // bump: threads light, fabric dark
      const bump = this._bump || mk(); if (bump.width !== size) bump.width = bump.height = size;
      const b = bump.getContext('2d');
      b.fillStyle = '#3a3a3a'; b.fillRect(0, 0, size, size);
      b.save(); b.translate(ox - Math.ceil(ox / px) * px, oy - Math.ceil(oy / px) * px);
      CS.drawWeave(b, 0, 0, Math.ceil(size / px) + 2, Math.ceil(size / px) + 2, px, '#3a3a3a');
      b.restore();
      const mono = p.clone(); mono.palette.forEach(e => { e.dmc = 'B5200'; e.blend = null; });
      CS.renderPattern(b, mono, { cell: px, mode: 'realistic', ox, oy, noBackground: true });
      this._bump = bump;

      // back of the work: mirrored, muted, with travelling threads
      const back = this._back || mk(); if (back.width !== size) back.width = back.height = size;
      const k = back.getContext('2d');
      k.setTransform(1, 0, 0, 1, 0, 0);
      k.fillStyle = fabricHex; k.fillRect(0, 0, size, size);
      k.save(); // seen from behind the sheet this is mirrored automatically
      CS.renderPattern(k, p, { cell: px, mode: 'color', ox, oy, noBackground: true });
      k.globalAlpha = 0.5; k.lineWidth = Math.max(1, px * 0.18); k.lineCap = 'round';
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let ci = 1; ci <= p.palette.length; ci++) {
        k.strokeStyle = p.colorHex(ci);
        let last = null, n = 0;
        for (let y = 0; y < p.height && n < 400; y++) for (let x = 0; x < p.width && n < 400; x++) {
          if (p.full[y * p.width + x] !== ci) continue;
          if (last && rnd() < 0.12) { k.beginPath(); k.moveTo(ox + (last[0] + 0.5) * px, oy + (last[1] + 0.5) * px); k.lineTo(ox + (x + 0.5) * px, oy + (y + 0.5) * px); k.stroke(); n++; }
          last = [x, y];
        }
      }
      k.restore();
      k.globalAlpha = 0.25; k.fillStyle = fabricHex; k.fillRect(0, 0, size, size); k.globalAlpha = 1;
      this._backCanvas = back;

      const setTex = (mat, key, canvas, srgb) => {
        if (mat[key] && mat[key].image === canvas) { mat[key].needsUpdate = true; return; }
        if (mat[key]) mat[key].dispose();
        const t = new THREE.CanvasTexture(canvas);
        t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        mat[key] = t; mat.needsUpdate = true;
      };
      setTex(this.frontMat, 'map', front, true);
      setTex(this.frontMat, 'bumpMap', bump, false);
      setTex(this.backMat, 'map', back, true);
      this.frontMat.bumpScale = 0.5;
      this.dirty = true;
    }

    screenshot() {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    }
  }
  CS.Hoop3D = Hoop3D;
})();
