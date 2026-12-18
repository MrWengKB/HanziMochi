(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  function createRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    const camera = { x: 0, y: 0, viewW: 800, viewH: 600 };
    const particles = [];
    const floatTexts = [];

    function resize() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      camera.viewW = w;
      camera.viewH = h;
    }

    function snapCamera(state) {
      if (!state || !state.map) return;
      const target = computeCameraTarget(state);
      camera.x = target.x;
      camera.y = target.y;
    }

    function computeCameraTarget(state) {
      const map = state.map;
      let tx, ty;
      if (map.width <= camera.viewW) {
        tx = -(camera.viewW - map.width) / 2;
      } else {
        tx = Math.max(0, Math.min(map.width - camera.viewW, state.player.x - camera.viewW / 2));
      }
      if (map.height <= camera.viewH) {
        ty = -(camera.viewH - map.height) / 2;
      } else {
        ty = Math.max(0, Math.min(map.height - camera.viewH, state.player.y - camera.viewH / 2));
      }
      return { x: tx, y: ty };
    }

    function updateCamera(state, dt) {
      if (!state || !state.map) return;
      const target = computeCameraTarget(state);
      const lerp = 1 - Math.exp(-8.5 * dt);
      camera.x += (target.x - camera.x) * lerp;
      camera.y += (target.y - camera.y) * lerp;
    }

    function spawnBurst(x, y, colors, count) {
      const n = count || 14;
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
        const speed = 55 + Math.random() * 115;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 25,
          radius: 3 + Math.random() * 3.5,
          color: colors[i % colors.length],
          life: 1.0,
          decay: 1.3 + Math.random() * 0.7
        });
      }
    }

    function spawnFloatText(x, y, text, color, scale) {
      floatTexts.push({
        x: x,
        y: y,
        text: text,
        color: color || '#FFFDF7',
        scale: scale || 1,
        life: 1.0,
        vy: -42
      });
    }

    function clearEffects() {
      particles.length = 0;
      floatTexts.length = 0;
    }

    function updateEffects(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const ft = floatTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= 0.72 * dt;
        if (ft.life <= 0) floatTexts.splice(i, 1);
      }
    }

    function drawRoundedRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawPathTile(biomeId, x, y, ts, biome) {
      if (biomeId === 'beach') {
        // Warm wooden boardwalk planks
        ctx.fillStyle = biome.pathFill;
        drawRoundedRect(x + 3, y + 4, ts - 6, ts - 8, 7);
        ctx.fill();
        ctx.strokeStyle = biome.pathDetail;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 5, y + ts * 0.34);
        ctx.lineTo(x + ts - 5, y + ts * 0.34);
        ctx.moveTo(x + 5, y + ts * 0.67);
        ctx.lineTo(x + ts - 5, y + ts * 0.67);
        ctx.stroke();
        ctx.fillStyle = '#9D7346';
        const nails = [
          [x + 10, y + ts * 0.19],
          [x + ts - 10, y + ts * 0.19],
          [x + 10, y + ts * 0.82],
          [x + ts - 10, y + ts * 0.82]
        ];
        for (let n = 0; n < nails.length; n++) {
          ctx.beginPath();
          ctx.arc(nails[n][0], nails[n][1], 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (biomeId === 'mountain') {
        // Carved slate flagstones
        ctx.fillStyle = biome.pathFill;
        drawRoundedRect(x + 4, y + 4, ts * 0.44, ts * 0.42, 6);
        ctx.fill();
        drawRoundedRect(x + ts * 0.52, y + 5, ts * 0.41, ts * 0.38, 6);
        ctx.fill();
        drawRoundedRect(x + 5, y + ts * 0.52, ts * 0.52, ts * 0.4, 6);
        ctx.fill();
        drawRoundedRect(x + ts * 0.62, y + ts * 0.50, ts * 0.31, ts * 0.42, 6);
        ctx.fill();
        ctx.fillStyle = biome.pathDetail;
        ctx.beginPath();
        ctx.arc(x + ts * 0.25, y + ts * 0.25, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + ts * 0.74, y + ts * 0.72, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = biome.pathFill;
        drawRoundedRect(x + 3, y + 3, ts - 6, ts - 6, 12);
        ctx.fill();
        ctx.fillStyle = biome.pathDetail;
        ctx.beginPath();
        ctx.arc(x + ts * 0.3, y + ts * 0.35, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + ts * 0.72, y + ts * 0.68, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawDecor(biomeId, d) {
      if (biomeId === 'beach') {
        if (d.kind === 'tuft') {
          // Gentle sand ripple
          ctx.strokeStyle = 'rgba(196, 158, 98, 0.48)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 1.5, 0.2, Math.PI - 0.2);
          ctx.stroke();
        } else {
          // Tiny shell or starfish
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 0.72, Math.PI, 0);
          ctx.lineTo(d.x, d.y + d.size * 0.45);
          ctx.closePath();
          ctx.fill();
        }
      } else if (biomeId === 'snow') {
        if (d.kind === 'tuft') {
          ctx.strokeStyle = 'rgba(165, 206, 232, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 1.4, Math.PI + 0.3, -0.3);
          ctx.stroke();
        } else {
          // 4-point frost crystal sparkle
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.6;
          const s = d.size * 0.85;
          ctx.beginPath();
          ctx.moveTo(d.x - s, d.y);
          ctx.lineTo(d.x + s, d.y);
          ctx.moveTo(d.x, d.y - s);
          ctx.lineTo(d.x, d.y + s);
          ctx.stroke();
        }
      } else if (biomeId === 'mountain') {
        if (d.kind === 'tuft') {
          ctx.strokeStyle = '#8B9A6E';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 3, d.y - d.size * 1.1);
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + 2.5, d.y - d.size);
          ctx.stroke();
        } else {
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.ellipse(d.x, d.y, d.size * 0.8, d.size * 0.5, d.rot || 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (biomeId === 'sakura') {
        if (d.kind === 'tuft') {
          ctx.strokeStyle = '#82B96E';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 2.5, d.y - d.size * 1.2);
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + 2.5, d.y - d.size);
          ctx.stroke();
        } else {
          // Fallen cherry blossom petal
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.rotate(d.rot || 0);
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, d.size * 0.85, d.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else {
        // Meadow & Forest
        if (d.kind === 'tuft' || d.kind === 'grass') {
          ctx.strokeStyle = biomeId === 'forest' ? '#4C844F' : '#7BB666';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 3, d.y - d.size * 1.4);
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + 2.5, d.y - d.size * 1.2);
          ctx.stroke();
        } else {
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F7C948';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function drawObstacle(biomeId, tile, cx, cy, c, r, time) {
      const sway = Math.sin(time * 1.5 + c * 0.7 + r * 0.5) * 1.3;

      if (biomeId === 'beach') {
        if (tile === HM.MapGen.TILE_TREE) {
          // Tropical Palm Tree
          ctx.fillStyle = 'rgba(138, 108, 62, 0.22)';
          ctx.beginPath();
          ctx.ellipse(cx + 2, cy + 16, 20, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          // Curved trunk
          ctx.strokeStyle = '#B87D4B';
          ctx.lineWidth = 8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - 2, cy + 16);
          ctx.quadraticCurveTo(cx + 5, cy + 4, cx + sway * 0.5, cy - 8);
          ctx.stroke();
          // 5 swaying palm fronds
          const fx = cx + sway * 0.5;
          const fy = cy - 9;
          const angles = [-2.5, -1.7, -0.6, 0.25, 2.2];
          for (let i = 0; i < angles.length; i++) {
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(angles[i] + sway * 0.04);
            ctx.fillStyle = i % 2 === 0 ? '#4AA85B' : '#63C26E';
            ctx.beginPath();
            ctx.ellipse(10, 0, 12, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          // Cute coconuts
          ctx.fillStyle = '#7C4F2B';
          ctx.beginPath();
          ctx.arc(fx - 3, fy + 3, 3.2, 0, Math.PI * 2);
          ctx.arc(fx + 3, fy + 3.5, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === HM.MapGen.TILE_BUSH) {
          // Shimmering turquoise tide pool
          ctx.fillStyle = '#E3C892';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 2, 23, 17, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4EC0D6';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 1, 19.5, 13.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7CE0EE';
          ctx.beginPath();
          ctx.ellipse(cx - 3, cy - 2, 11, 6, -0.15, 0, Math.PI * 2);
          ctx.fill();
          // Gentle wave sparkle
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 1.6;
          const wave = Math.sin(time * 2.4 + c + r) * 2;
          ctx.beginPath();
          ctx.moveTo(cx - 8 + wave, cy + 3);
          ctx.quadraticCurveTo(cx - 3 + wave, cy + 1, cx + 2 + wave, cy + 3);
          ctx.stroke();
        } else {
          // Coastal reef rock with pink coral
          ctx.fillStyle = 'rgba(138, 108, 62, 0.22)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 13, 19, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#9D968A';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 3, 18, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#B8B0A3';
          ctx.beginPath();
          ctx.ellipse(cx - 4, cy - 1, 10, 6.5, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F78A99';
          ctx.beginPath();
          ctx.arc(cx + 8, cy - 4, 4.5, 0, Math.PI * 2);
          ctx.arc(cx + 4, cy - 7, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      if (biomeId === 'forest') {
        if (tile === HM.MapGen.TILE_TREE) {
          // Deep layered evergreen pine tree
          ctx.fillStyle = 'rgba(22, 48, 28, 0.28)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 17, 20, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#754C2E';
          drawRoundedRect(cx - 4.5, cy + 6, 9, 13, 3);
          ctx.fill();
          // 3 conifer tiers
          const tiers = [
            { y: cy + 9, w: 22, h: 17, col: '#2D6B44' },
            { y: cy - 1, w: 18, h: 16, col: '#3B8353' },
            { y: cy - 10, w: 13, h: 14, col: '#4F9E67' }
          ];
          for (let i = 0; i < tiers.length; i++) {
            const t = tiers[i];
            ctx.fillStyle = t.col;
            ctx.beginPath();
            ctx.moveTo(cx + sway * 0.5, t.y - t.h);
            ctx.lineTo(cx - t.w, t.y);
            ctx.lineTo(cx + t.w, t.y);
            ctx.closePath();
            ctx.fill();
          }
        } else if (tile === HM.MapGen.TILE_BUSH) {
          // Woodland ringed tree stump with fern
          ctx.fillStyle = 'rgba(22, 48, 28, 0.24)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 13, 19, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8A5C38';
          drawRoundedRect(cx - 14, cy - 4, 28, 18, 7);
          ctx.fill();
          ctx.fillStyle = '#DFC295';
          ctx.beginPath();
          ctx.ellipse(cx, cy - 4, 14, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#B58D5B';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(cx, cy - 4, 8, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
          // Little green fern sprout on side
          ctx.fillStyle = '#5BB365';
          ctx.beginPath();
          ctx.ellipse(cx + 13, cy + 7, 7, 3.5, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(cx - 13, cy + 8, 6, 3, 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Ancient mossy boulder
          ctx.fillStyle = 'rgba(22, 48, 28, 0.24)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 13, 19, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#6E7D78';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 3, 18, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#899A93';
          ctx.beginPath();
          ctx.ellipse(cx - 4, cy - 1, 10, 6.5, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#53A65B';
          ctx.beginPath();
          ctx.ellipse(cx + 2, cy - 5, 11, 5.5, 0.15, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      if (biomeId === 'mountain') {
        if (tile === HM.MapGen.TILE_TREE) {
          // Craggy mini mountain peak
          ctx.fillStyle = 'rgba(72, 62, 48, 0.24)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 15, 22, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          // Main crag
          ctx.fillStyle = '#82776B';
          ctx.beginPath();
          ctx.moveTo(cx - 22, cy + 14);
          ctx.lineTo(cx - 2, cy - 19);
          ctx.lineTo(cx + 22, cy + 14);
          ctx.closePath();
          ctx.fill();
          // Sunlit left slope
          ctx.fillStyle = '#A69A8A';
          ctx.beginPath();
          ctx.moveTo(cx - 22, cy + 14);
          ctx.lineTo(cx - 2, cy - 19);
          ctx.lineTo(cx + 2, cy + 14);
          ctx.closePath();
          ctx.fill();
          // Pale summit cap
          ctx.fillStyle = '#EFE9DD';
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy - 9);
          ctx.lineTo(cx - 2, cy - 19);
          ctx.lineTo(cx + 6, cy - 8);
          ctx.lineTo(cx, cy - 5);
          ctx.closePath();
          ctx.fill();
        } else if (tile === HM.MapGen.TILE_BUSH) {
          // Compact highland cedar scrub
          ctx.fillStyle = 'rgba(72, 62, 48, 0.2)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 13, 18, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7D5C3E';
          drawRoundedRect(cx - 4, cy + 5, 8, 10, 3);
          ctx.fill();
          ctx.fillStyle = '#4A7B56';
          ctx.beginPath();
          ctx.arc(cx - 8, cy + 2, 11, 0, Math.PI * 2);
          ctx.arc(cx + 8, cy + 2, 10, 0, Math.PI * 2);
          ctx.arc(cx, cy - 6, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#689C70';
          ctx.beginPath();
          ctx.arc(cx - 3, cy - 9, 6.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Stacked granite boulders
          ctx.fillStyle = 'rgba(72, 62, 48, 0.22)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 13, 20, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8F877D';
          ctx.beginPath();
          ctx.ellipse(cx - 4, cy + 5, 16, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ABA296';
          ctx.beginPath();
          ctx.ellipse(cx + 7, cy - 2, 11, 9, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#C9C0B2';
          ctx.beginPath();
          ctx.ellipse(cx + 4, cy - 5, 6, 4, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      if (biomeId === 'snow') {
        if (tile === HM.MapGen.TILE_TREE) {
          // Snow-capped frosted evergreen
          ctx.fillStyle = 'rgba(116, 152, 182, 0.28)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 17, 19, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#82634A';
          drawRoundedRect(cx - 4.5, cy + 7, 9, 12, 3);
          ctx.fill();
          const tiers = [
            { y: cy + 9, w: 21, h: 16, col: '#48817E' },
            { y: cy - 1, w: 17, h: 15, col: '#579692' },
            { y: cy - 10, w: 12, h: 13, col: '#69ACA7' }
          ];
          for (let i = 0; i < tiers.length; i++) {
            const t = tiers[i];
            ctx.fillStyle = t.col;
            ctx.beginPath();
            ctx.moveTo(cx + sway * 0.4, t.y - t.h);
            ctx.lineTo(cx - t.w, t.y);
            ctx.lineTo(cx + t.w, t.y);
            ctx.closePath();
            ctx.fill();
            // Thick white snow cap on each tier
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.moveTo(cx + sway * 0.4, t.y - t.h);
            ctx.lineTo(cx - t.w * 0.62, t.y - t.h * 0.35);
            ctx.quadraticCurveTo(cx, t.y - t.h * 0.12, cx + t.w * 0.62, t.y - t.h * 0.35);
            ctx.closePath();
            ctx.fill();
          }
        } else if (tile === HM.MapGen.TILE_BUSH) {
          // Frozen glacial ice pond
          ctx.fillStyle = '#D1E7F5';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 2, 22, 16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8ED3F0';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 1, 18.5, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          // Diagonal crystal shine stripes
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - 9, cy + 4);
          ctx.lineTo(cx - 1, cy - 6);
          ctx.moveTo(cx + 1, cy + 6);
          ctx.lineTo(cx + 9, cy - 4);
          ctx.stroke();
        } else {
          // Frosted boulder / ice crystal
          ctx.fillStyle = 'rgba(116, 152, 182, 0.25)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 13, 19, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#9BB8CF';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 3, 18, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(cx, cy - 3, 15, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      if (biomeId === 'sakura') {
        if (tile === HM.MapGen.TILE_TREE) {
          // Blossoming Sakura Cherry Tree
          ctx.fillStyle = 'rgba(72, 92, 66, 0.2)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 16, 20, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8C5B44';
          drawRoundedRect(cx - 5, cy + 2, 10, 16, 4);
          ctx.fill();
          ctx.fillStyle = '#F29EB8';
          ctx.beginPath();
          ctx.arc(cx + sway, cy - 3, 21, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFC2D4';
          ctx.beginPath();
          ctx.arc(cx - 5 + sway, cy - 8, 14, 0, Math.PI * 2);
          ctx.arc(cx + 8 + sway, cy - 5, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFE6EE';
          ctx.beginPath();
          ctx.arc(cx - 7 + sway, cy - 12, 6.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === HM.MapGen.TILE_BUSH) {
          // Blooming azalea bush
          ctx.fillStyle = 'rgba(72, 92, 66, 0.18)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 12, 20, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#62A862';
          ctx.beginPath();
          ctx.arc(cx - 9, cy + 3, 12, 0, Math.PI * 2);
          ctx.arc(cx + 9, cy + 3, 12, 0, Math.PI * 2);
          ctx.arc(cx, cy - 3, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FF9EBE';
          ctx.beginPath();
          ctx.arc(cx - 7, cy - 3, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx + 6, cy - 5, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx, cy + 3, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Zen garden lantern stone
          ctx.fillStyle = 'rgba(72, 92, 66, 0.18)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 12, 18, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#A0A7A5';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 3, 17, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#C2C9C6';
          ctx.beginPath();
          ctx.ellipse(cx - 3, cy - 1, 10, 6.5, -0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFB7CE';
          ctx.beginPath();
          ctx.arc(cx + 6, cy - 4, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      // Default: Meadow (晨露草原)
      if (tile === HM.MapGen.TILE_TREE) {
        ctx.fillStyle = 'rgba(46, 82, 42, 0.20)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 16, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9C6B43';
        drawRoundedRect(cx - 5, cy + 2, 10, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#4F9454';
        ctx.beginPath();
        ctx.arc(cx + sway, cy - 3, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#68B266';
        ctx.beginPath();
        ctx.arc(cx - 4 + sway, cy - 9, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#87CA7B';
        ctx.beginPath();
        ctx.arc(cx - 8 + sway, cy - 13, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === HM.MapGen.TILE_BUSH) {
        ctx.fillStyle = 'rgba(46, 82, 42, 0.16)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5CA158';
        ctx.beginPath();
        ctx.arc(cx - 9, cy + 2, 13, 0, Math.PI * 2);
        ctx.arc(cx + 9, cy + 3, 12, 0, Math.PI * 2);
        ctx.arc(cx, cy - 4, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7AC270';
        ctx.beginPath();
        ctx.arc(cx - 3, cy - 8, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF7E79';
        ctx.beginPath();
        ctx.arc(cx - 8, cy + 1, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 7, cy - 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 2, cy + 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === HM.MapGen.TILE_ROCK) {
        ctx.fillStyle = 'rgba(46, 82, 42, 0.18)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12, 19, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9BA6A0';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 3, 18, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#B8C3BC';
        ctx.beginPath();
        ctx.ellipse(cx - 4, cy - 1, 11, 7, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7BC06B';
        ctx.beginPath();
        ctx.ellipse(cx + 5, cy - 5, 7, 4, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawGroundAndObstacles(map, biome, time) {
      const ts = map.tileSize;
      const startC = Math.max(0, Math.floor(camera.x / ts) - 1);
      const endC = Math.min(map.cols - 1, Math.ceil((camera.x + camera.viewW) / ts) + 1);
      const startR = Math.max(0, Math.floor(camera.y / ts) - 1);
      const endR = Math.min(map.rows - 1, Math.ceil((camera.y + camera.viewH) / ts) + 1);

      // Base ground fill
      ctx.fillStyle = biome.groundB;
      ctx.fillRect(0, 0, map.width, map.height);

      // Tiles
      for (let r = startR; r <= endR; r++) {
        for (let c = startC; c <= endC; c++) {
          const tile = map.grid[r][c];
          const x = c * ts;
          const y = r * ts;

          ctx.fillStyle = (r + c) % 2 === 0 ? biome.groundA : biome.groundB;
          ctx.fillRect(x, y, ts, ts);

          if (tile === HM.MapGen.TILE_PATH) {
            drawPathTile(biome.id, x, y, ts, biome);
          }
        }
      }

      // Ground decorations
      for (let i = 0; i < map.decors.length; i++) {
        const d = map.decors[i];
        if (d.x < camera.x - 20 || d.x > camera.x + camera.viewW + 20 ||
            d.y < camera.y - 20 || d.y > camera.y + camera.viewH + 20) continue;
        drawDecor(biome.id, d);
      }

      // Obstacles
      for (let r = startR; r <= endR; r++) {
        for (let c = startC; c <= endC; c++) {
          const tile = map.grid[r][c];
          if (tile === HM.MapGen.TILE_TREE || tile === HM.MapGen.TILE_BUSH || tile === HM.MapGen.TILE_ROCK) {
            const cx = (c + 0.5) * ts;
            const cy = (r + 0.5) * ts;
            drawObstacle(biome.id, tile, cx, cy, c, r, time);
          }
        }
      }
    }

    function drawAmbientWeather(biomeId, time) {
      if (biomeId !== 'snow' && biomeId !== 'sakura') return;
      ctx.save();
      const count = biomeId === 'snow' ? 28 : 18;
      for (let i = 0; i < count; i++) {
        const seed = i * 97.3;
        const speedY = biomeId === 'snow' ? 24 + (i % 5) * 6 : 18 + (i % 4) * 5;
        const driftX = biomeId === 'snow' ? Math.sin(time * 0.9 + seed) * 24 : Math.sin(time * 1.1 + seed) * 38 + time * 14;
        const x = ((seed * 31.7 + driftX) % (camera.viewW + 40) + (camera.viewW + 40)) % (camera.viewW + 40) - 20;
        const y = ((seed * 19.3 + time * speedY) % (camera.viewH + 30)) - 15;
        if (biomeId === 'snow') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.beginPath();
          ctx.arc(x, y, 2 + (i % 3) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(time * 1.4 + seed);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 192, 212, 0.78)' : 'rgba(255, 224, 236, 0.78)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.5, 2.3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    function drawExitPortal(state, time) {
      const ex = state.map.exit.x;
      const ey = state.map.exit.y;
      const unlocked = HM.GameState.canExitStage(state);
      const remaining = Math.max(0, state.requiredTeamSize - state.team.length);

      ctx.save();
      ctx.translate(ex, ey);

      // Pulsing magic floor aura
      const pulse = 1 + Math.sin(time * 3.2) * 0.08;
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 42 * pulse);
      if (unlocked) {
        grad.addColorStop(0, 'rgba(255, 241, 150, 0.92)');
        grad.addColorStop(0.55, 'rgba(110, 224, 158, 0.55)');
        grad.addColorStop(1, 'rgba(110, 224, 158, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 225, 168, 0.72)');
        grad.addColorStop(0.6, 'rgba(232, 178, 102, 0.28)');
        grad.addColorStop(1, 'rgba(232, 178, 102, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 42 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Stone platform
      ctx.fillStyle = '#EDE3C8';
      ctx.beginPath();
      ctx.ellipse(0, 14, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden archway
      ctx.strokeStyle = '#8C5B34';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 4, 22, Math.PI, 0, false);
      ctx.lineTo(22, 16);
      ctx.moveTo(-22, 4);
      ctx.lineTo(-22, 16);
      ctx.stroke();

      // Swirling inner portal
      ctx.fillStyle = unlocked ? '#5EE0A0' : '#E7C18A';
      ctx.beginPath();
      ctx.arc(0, 4, 15, Math.PI, 0, false);
      ctx.lineTo(15, 14);
      ctx.lineTo(-15, 14);
      ctx.closePath();
      ctx.fill();

      if (unlocked) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 4, 9, time * 3, time * 3 + Math.PI * 1.3);
        ctx.stroke();
      }

      // Label pill above arch
      const label = unlocked ? '✨ 出口已开！' : ('出口 · 需 ' + state.requiredTeamSize + ' 人 (差 ' + remaining + ')');
      ctx.font = '700 12px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
      const tw = ctx.measureText(label).width;
      const pw = tw + 18;
      const ph = 24;
      ctx.fillStyle = unlocked ? 'rgba(34, 139, 86, 0.92)' : 'rgba(92, 64, 42, 0.88)';
      drawRoundedRect(-pw / 2, -44, pw, ph, 12);
      ctx.fill();
      ctx.fillStyle = '#FFFDF7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -32);

      ctx.restore();
    }

    function drawMushrooms(mushrooms, time) {
      for (let i = 0; i < mushrooms.length; i++) {
        const m = mushrooms[i];
        if (m.eaten) continue;
        if (m.x < camera.x - 30 || m.x > camera.x + camera.viewW + 30 ||
            m.y < camera.y - 30 || m.y > camera.y + camera.viewH + 30) continue;

        const sway = Math.sin(time * 2.5 + m.swayOffset) * 0.08;
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.scale(m.scale, m.scale);

        // Ground shadow
        ctx.fillStyle = 'rgba(46, 82, 42, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 11, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(sway);

        // Plump stem
        ctx.fillStyle = '#FFF3DC';
        drawRoundedRect(-5.5, -1, 11, 13, 5);
        ctx.fill();
        ctx.fillStyle = '#ECD9BA';
        drawRoundedRect(1, 0, 4, 11, 3);
        ctx.fill();

        // Cap
        ctx.fillStyle = m.style.cap;
        ctx.beginPath();
        ctx.ellipse(0, -2, 14, 10, 0, Math.PI, 0, false);
        ctx.quadraticCurveTo(14, 3, 0, 3);
        ctx.quadraticCurveTo(-14, 3, -14, -2);
        ctx.fill();

        // Cap spots
        ctx.fillStyle = m.style.spots;
        ctx.beginPath();
        ctx.arc(-5, -5, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(4.5, -6, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0.5, -1.5, 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    function drawMochiSphere(x, y, radius, palette, label, isNumberMode, isPlayer, isHighlighted, time, bobOffset) {
      const bob = Math.sin(time * (isPlayer ? 4.2 : 2.6) + (bobOffset || 0)) * (isPlayer ? 2.4 : 2.0);

      ctx.save();
      ctx.translate(x, y);

      // Highlight aura when player is nearby a wild mochi
      if (isHighlighted) {
        const pulseR = radius + 10 + Math.sin(time * 6) * 2.5;
        ctx.strokeStyle = '#FFB703';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, bob, pulseR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Soft ground shadow
      ctx.fillStyle = 'rgba(46, 72, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, radius - 1, radius * 0.85, radius * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, bob);

      // Player golden soft halo
      if (isPlayer) {
        const halo = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius + 11);
        halo.addColorStop(0, 'rgba(255, 214, 102, 0.45)');
        halo.addColorStop(1, 'rgba(255, 214, 102, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Main mochi sphere body (slightly plump oblate circle)
      const grad = ctx.createRadialGradient(-radius * 0.32, -radius * 0.35, radius * 0.15, 0, 0, radius * 1.1);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.28, palette.body);
      grad.addColorStop(1, palette.shade);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.05, radius * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle warm outline (slightly crisper on snow/beach for contrast)
      ctx.strokeStyle = isPlayer ? '#E08E2B' : 'rgba(104, 76, 52, 0.44)';
      ctx.lineWidth = isPlayer ? 2.8 : 2.0;
      ctx.stroke();

      // Glossy specular shine
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-radius * 0.38, -radius * 0.4, radius * 0.24, radius * 0.13, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // Cute rosy cheeks
      ctx.fillStyle = palette.cheek;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(-radius * 0.58, radius * 0.16, radius * 0.17, radius * 0.1, 0, 0, Math.PI * 2);
      ctx.ellipse(radius * 0.58, radius * 0.16, radius * 0.17, radius * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Center character or team count number
      ctx.fillStyle = palette.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (isNumberMode) {
        ctx.font = '800 ' + Math.round(radius * 1.08) + 'px "Nunito", "PingFang SC", sans-serif';
      } else {
        ctx.font = '700 ' + Math.round(radius * 0.98) + 'px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
      }
      ctx.fillText(String(label), 0, 1.5);

      ctx.restore();
    }

    function drawPointerGuide(state, pointerVis) {
      if (!pointerVis) return;
      if (pointerVis.ripple) {
        const rp = pointerVis.ripple;
        const r = 10 + (1 - rp.life) * 26;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 248, 220, ' + (rp.life * 0.85) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (pointerVis.target) {
        const t = pointerVis.target;
        const dist = Math.hypot(t.x - state.player.x, t.y - state.player.y);
        if (dist > 28) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 250, 232, 0.55)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(state.player.x, state.player.y);
          ctx.lineTo(t.x, t.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(255, 250, 232, 0.85)';
          ctx.beginPath();
          ctx.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    function drawParticlesAndFloats() {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = 0; i < floatTexts.length; i++) {
        const ft = floatTexts[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.font = '800 ' + Math.round(16 * ft.scale) + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(58, 40, 24, 0.78)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }

    function drawExitCompass(state, time) {
      const ex = state.map.exit.x - camera.x;
      const ey = state.map.exit.y - camera.y;
      const pad = 34;
      if (ex >= pad && ex <= camera.viewW - pad && ey >= pad && ey <= camera.viewH - pad) {
        return; // Exit is already visible on screen
      }

      const cx = camera.viewW / 2;
      const cy = camera.viewH / 2;
      const angle = Math.atan2(ey - cy, ex - cx);
      const halfW = camera.viewW / 2 - 42;
      const halfH = camera.viewH / 2 - 42;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const scale = Math.min(
        Math.abs(cos) > 0.001 ? halfW / Math.abs(cos) : 9999,
        Math.abs(sin) > 0.001 ? halfH / Math.abs(sin) : 9999
      );
      const ix = cx + cos * scale;
      const iy = cy + sin * scale;
      const unlocked = HM.GameState.canExitStage(state);

      ctx.save();
      ctx.translate(ix, iy);
      const bob = Math.sin(time * 5) * 2.5;
      ctx.translate(cos * bob, sin * bob);

      ctx.fillStyle = unlocked ? 'rgba(34, 155, 92, 0.92)' : 'rgba(130, 88, 48, 0.84)';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFDF5';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.rotate(angle);
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawMinimap(state, biome) {
      const map = state.map;
      const maxW = camera.viewW < 520 ? 96 : 132;
      const scale = maxW / map.width;
      const mw = Math.round(map.width * scale);
      const mh = Math.round(map.height * scale);
      const mx = camera.viewW - mw - 12;
      const my = 12;

      ctx.save();
      ctx.fillStyle = 'rgba(36, 48, 40, 0.56)';
      drawRoundedRect(mx - 4, my - 4, mw + 8, mh + 8, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 250, 236, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Ground
      ctx.fillStyle = biome.minimapGround;
      drawRoundedRect(mx, my, mw, mh, 6);
      ctx.fill();

      // Obstacles
      const ts = map.tileSize * scale;
      ctx.fillStyle = biome.minimapObs;
      for (let r = 0; r < map.rows; r++) {
        for (let c = 0; c < map.cols; c++) {
          const t = map.grid[r][c];
          if (t === HM.MapGen.TILE_TREE || t === HM.MapGen.TILE_BUSH || t === HM.MapGen.TILE_ROCK) {
            ctx.fillRect(mx + c * ts, my + r * ts, ts + 0.5, ts + 0.5);
          }
        }
      }

      // Mushrooms
      ctx.fillStyle = '#F25F5C';
      for (let i = 0; i < map.mushrooms.length; i++) {
        const m = map.mushrooms[i];
        if (m.eaten) continue;
        ctx.beginPath();
        ctx.arc(mx + m.x * scale, my + m.y * scale, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wild mochis
      ctx.fillStyle = '#FFF8E8';
      for (let i = 0; i < map.wildMochis.length; i++) {
        const w = map.wildMochis[i];
        if (w.recruited) continue;
        ctx.beginPath();
        ctx.arc(mx + w.x * scale, my + w.y * scale, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Exit
      ctx.fillStyle = HM.GameState.canExitStage(state) ? '#38E58C' : '#F4B942';
      ctx.beginPath();
      ctx.arc(mx + map.exit.x * scale, my + map.exit.y * scale, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Player
      ctx.fillStyle = '#FF9F1C';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx + state.player.x * scale, my + state.player.y * scale, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    function render(state, time, pointerVis) {
      ctx.clearRect(0, 0, camera.viewW, camera.viewH);
      if (!state || !state.map) return;

      const biome = HM.MapGen.getBiomeById(state.map.biomeId);

      // Background outside map bounds (if viewport > map)
      ctx.fillStyle = biome.outerBg;
      ctx.fillRect(0, 0, camera.viewW, camera.viewH);

      ctx.save();
      ctx.translate(-camera.x, -camera.y);

      drawGroundAndObstacles(state.map, biome, time);
      drawExitPortal(state, time);
      drawMushrooms(state.map.mushrooms, time);
      drawPointerGuide(state, pointerVis);

      // Draw wild mochis sorted by Y for natural depth
      const drawList = [];
      for (let i = 0; i < state.map.wildMochis.length; i++) {
        const w = state.map.wildMochis[i];
        if (!w.recruited) {
          drawList.push({ kind: 'wild', y: w.y, obj: w });
        }
      }
      drawList.push({ kind: 'player', y: state.player.y, obj: state.player });
      drawList.sort(function (a, b) { return a.y - b.y; });

      const playerPalette = state.team.length >= 2
        ? { body: '#FFE599', shade: '#F5C451', cheek: '#FF8A80', text: '#5A3410' }
        : { body: '#FFFBF0', shade: '#F7E3B5', cheek: '#FF9E9E', text: '#4B321C' };

      for (let i = 0; i < drawList.length; i++) {
        const item = drawList[i];
        if (item.kind === 'wild') {
          const w = item.obj;
          const highlighted = state.nearbyWild && state.nearbyWild.id === w.id;
          drawMochiSphere(
            w.x, w.y,
            HM.Data.CONFIG.WILD_RADIUS,
            w.palette,
            w.entry.char,
            false,
            false,
            highlighted,
            time,
            w.bobOffset
          );
        } else {
          // Strict GDD 3.2 rule: 1 member -> show starting hanzi; >=2 members -> show total team size number
          const isNumberMode = state.team.length >= 2;
          const playerLabel = isNumberMode ? String(state.team.length) : state.team[0].char;
          drawMochiSphere(
            state.player.x, state.player.y,
            HM.Data.CONFIG.PLAYER_RADIUS,
            playerPalette,
            playerLabel,
            isNumberMode,
            true,
            false,
            time,
            0
          );
        }
      }

      drawParticlesAndFloats();
      ctx.restore();

      // Screen-space ambient weather & overlays
      drawAmbientWeather(biome.id, time);
      drawExitCompass(state, time);
      drawMinimap(state, biome);
    }

    return {
      camera: camera,
      resize: resize,
      snapCamera: snapCamera,
      updateCamera: updateCamera,
      spawnBurst: spawnBurst,
      spawnFloatText: spawnFloatText,
      clearEffects: clearEffects,
      updateEffects: updateEffects,
      render: render
    };
  }

  HM.Renderer = {
    createRenderer: createRenderer
  };
})(window);
