/* PIGEON, PLEASE! — Interactive Desk Props Engine */

const DeskProps = (() => {
  let activeDay = 1;
  let activeCustomer = null;
  let hasMailmanCaps = false;
  let isUnlocked = false;
  let onStateChangeCallback = null;

  let pigeonIntervals = [];
  let draggedPigeonData = null;
  let listenersBound = false;

  // Day 1: Cubbies
  let cubbyState = {
    pigeonsInCubbies: [[], [], []],
    cratePigeons: []
  };

  // Day 2: Blind Mailbag
  let mailbagState = {
    drawnItems: [],
    scriptedSequence: [],
    isDrawing: false,
    shakeUntil: 0,
    matchedIndices: [],
    complete: false
  };

  // Day 3: Roof Blueprint (2m x 2m square on 420x320 canvas)
  const ROOF_BOX = { x: 100, y: 45, size: 220 }; // 110px per meter
  let roofState = {
    birds: [], // { id, mx, my, color, wingColor }
    crateBirds: [], // { id, color, wingColor }
    draggingIdx: -1,
    minDist: Infinity,
    conflictPairs: []
  };

  // Day 4: Telegraph Wire (420x300 canvas)
  let wireState = {
    numPigeons: 5,
    mode: 'noMonoTriangle', // 'noMonoTriangle' | 'distinctDegrees'
    pigeons: [], // { x, y, label }
    edges: [], // { u, v, state: 0=unwired, 1=blue, 2=red }
    hoveredEdgeIdx: -1,
    monoTriangles: [],
    degrees: [],
    duplicateDegrees: false
  };

  const PIGEON_PALETTE = [
    { color: '#a4b0be', wingColor: '#747d8c' },
    { color: '#747d8c', wingColor: '#57606f' },
    { color: '#ced6e0', wingColor: '#a4b0be' },
    { color: '#8293a8', wingColor: '#5d6d7e' },
    { color: '#9aa5b1', wingColor: '#616e7c' },
    { color: '#b8c2cc', wingColor: '#7b8794' }
  ];

  function clearIntervals() {
    pigeonIntervals.forEach(id => clearInterval(id));
    pigeonIntervals = [];
  }

  function setUnlocked(unlocked) {
    isUnlocked = unlocked;
  }

  function setHasCaps(caps) {
    hasMailmanCaps = !!caps;
  }

  function bindGlobalCanvasListeners() {
    if (listenersBound) return;
    listenersBound = true;

    // Day 2: Click mailbag or apprentice to draw
    const mailbagCanvas = document.getElementById('mailbag-canvas');
    const apprenticeCanvas = document.getElementById('apprentice-canvas');
    if (mailbagCanvas) {
      mailbagCanvas.style.cursor = 'pointer';
      mailbagCanvas.addEventListener('click', () => {
        if (activeDay === 2 && isUnlocked) drawNextMailbagItem();
      });
    }
    if (apprenticeCanvas) {
      apprenticeCanvas.style.cursor = 'pointer';
      apprenticeCanvas.addEventListener('click', () => {
        if (activeDay === 2 && isUnlocked) drawNextMailbagItem();
      });
    }

    // Day 3: Roof Blueprint pointer events
    const roofCanvas = document.getElementById('roof-blueprint-canvas');
    if (roofCanvas) {
      roofCanvas.addEventListener('mousedown', handleRoofMouseDown);
      window.addEventListener('mousemove', handleRoofMouseMove);
      window.addEventListener('mouseup', handleRoofMouseUp);
      roofCanvas.addEventListener('contextmenu', handleRoofRightClick);
      roofCanvas.addEventListener('dragover', (e) => e.preventDefault());
      roofCanvas.addEventListener('drop', handleRoofDrop);
    }

    // Day 4: Telegraph Wire pointer events
    const wireCanvas = document.getElementById('wire-canvas');
    if (wireCanvas) {
      wireCanvas.style.cursor = 'pointer';
      wireCanvas.addEventListener('mousemove', handleWireMouseMove);
      wireCanvas.addEventListener('mouseleave', () => { wireState.hoveredEdgeIdx = -1; });
      wireCanvas.addEventListener('click', handleWireClick);
    }
  }

  function initProp(day, customer, upgrades = {}, onStateChange = null) {
    clearIntervals();
    bindGlobalCanvasListeners();

    activeDay = day;
    activeCustomer = customer;
    hasMailmanCaps = !!upgrades.caps;
    isUnlocked = false;
    onStateChangeCallback = onStateChange;

    document.querySelectorAll('.prop-subview').forEach(v => v.classList.add('hidden'));

    if (day === 1) {
      document.getElementById('prop-cubbies').classList.remove('hidden');
      document.getElementById('prop-title').textContent = "WOODEN MAIL CUBBIES";
      setupCubbies();
    } else if (day === 2) {
      document.getElementById('prop-mailbag').classList.remove('hidden');
      document.getElementById('prop-title').textContent = "BLIND MAILBAG SORTING";
      setupMailbag();
    } else if (day === 3) {
      document.getElementById('prop-roof').classList.remove('hidden');
      document.getElementById('prop-title').textContent = "2m × 2m ROOF LEDGE BLUEPRINT";
      setupRoof();
    } else if (day === 4) {
      document.getElementById('prop-wire').classList.remove('hidden');
      document.getElementById('prop-title').textContent = "TELEGRAPH WIRE DISPATCH";
      setupWire();
    }
  }

  function notifyChange() {
    if (typeof onStateChangeCallback === 'function') {
      onStateChangeCallback();
    }
  }

  // ==========================================
  // PARTICLES HELPER
  // ==========================================
  function spawnParticles(rect, type, count = 6) {
    const overlay = document.getElementById('particles-overlay');
    const container = document.getElementById('game-container');
    if (!overlay || !container || !rect) return;

    const cRect = container.getBoundingClientRect();
    const baseX = rect.left - cRect.left + rect.width / 2;
    const baseY = rect.top - cRect.top + rect.height / 2;

    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = `particle ${type}-particle`;
      const offsetX = (Math.random() - 0.5) * 24;
      const offsetY = (Math.random() - 0.5) * 16;
      p.style.left = `${baseX + offsetX}px`;
      p.style.top = `${baseY + offsetY}px`;
      p.style.setProperty('--dx', `${(Math.random() - 0.5) * 70}px`);
      p.style.setProperty('--dy', `${-20 - Math.random() * 55}px`);
      overlay.appendChild(p);
      setTimeout(() => p.remove(), 1500);
    }
  }

  function spawnFeathers(rect) {
    spawnParticles(rect, 'feather', 5);
  }

  // ==========================================
  // DAY 1: CUBBIES MECHANICS
  // ==========================================
  function setupCubbies() {
    const grid = document.getElementById('cubbies-grid');
    grid.innerHTML = '';
    cubbyState.pigeonsInCubbies = [[], [], []];

    const rules = activeCustomer.rules;

    for (let i = 0; i < rules.cubbies; i++) {
      const slot = document.createElement('div');
      slot.className = 'cubby-slot';
      slot.dataset.index = i;

      const label = document.createElement('div');
      label.className = 'cubby-label';
      label.textContent = `CUBBY #${i + 1}`;

      const birdContainer = document.createElement('div');
      birdContainer.className = 'cubby-birds';
      birdContainer.id = `cubby-birds-${i}`;

      const cap = document.createElement('div');
      cap.className = 'cubby-capacity';
      cap.id = `cubby-cap-${i}`;
      cap.textContent = `0 / ${rules.maxPerCubby}`;

      slot.appendChild(label);
      slot.appendChild(birdContainer);
      slot.appendChild(cap);

      slot.addEventListener('dragover', (e) => {
        e.preventDefault();
        slot.style.borderColor = '#d6a347';
      });
      slot.addEventListener('dragleave', () => {
        slot.style.borderColor = '';
      });
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.style.borderColor = '';
        if (draggedPigeonData && isUnlocked) {
          dropPigeonInCubby(draggedPigeonData, i);
        }
      });

      // Click-to-place convenience: click a cubby to move next crate pigeon in
      slot.addEventListener('click', (e) => {
        if (!isUnlocked) return;
        if (e.target.classList.contains('pigeon-sprite')) return;
        if (cubbyState.cratePigeons.length > 0) {
          const nextId = cubbyState.cratePigeons[0];
          const el = document.querySelector(`#pigeon-crate .pigeon-sprite[data-id="${nextId}"]`);
          if (el) dropPigeonInCubby({ id: nextId, el }, i);
        }
      });

      grid.appendChild(slot);
    }

    const crate = document.getElementById('pigeon-crate');
    crate.innerHTML = '';
    cubbyState.cratePigeons = [];

    for (let i = 0; i < rules.birds; i++) {
      const p = createPigeonElement(i);
      crate.appendChild(p);
      cubbyState.cratePigeons.push(i);
    }

    crate.ondragover = (e) => e.preventDefault();
    crate.ondrop = (e) => {
      e.preventDefault();
      if (draggedPigeonData && isUnlocked) {
        returnPigeonToCrate(draggedPigeonData);
      }
    };
  }

  function createPigeonElement(id) {
    const canvas = document.createElement('canvas');
    canvas.width = 44;
    canvas.height = 44;
    canvas.className = 'pigeon-sprite';
    canvas.draggable = true;
    canvas.dataset.id = id;

    const ctx = canvas.getContext('2d');
    const pal = PIGEON_PALETTE[id % PIGEON_PALETTE.length];

    function render() {
      ctx.clearRect(0, 0, 44, 44);
      Assets.drawPigeon(ctx, 22, 22, {
        radius: 15,
        color: pal.color,
        wingColor: pal.wingColor,
        hasHat: hasMailmanCaps,
        isFlapping: canvas.classList.contains('dragging')
      });
    }

    render();
    pigeonIntervals.push(setInterval(render, 350));

    canvas.addEventListener('dragstart', (e) => {
      if (!isUnlocked) {
        e.preventDefault();
        return;
      }
      AudioEngine.playCoo();
      canvas.classList.add('dragging');
      draggedPigeonData = { id, el: canvas };
      if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', String(id));
      }
    });

    canvas.addEventListener('dragend', () => {
      canvas.classList.remove('dragging');
      draggedPigeonData = null;
    });

    // Click pigeon in a cubby to send back to crate; click in crate to auto-place in first open cubby
    canvas.addEventListener('click', (e) => {
      if (!isUnlocked) return;
      e.stopPropagation();
      const inCrate = cubbyState.cratePigeons.includes(id);
      if (inCrate) {
        const max = activeCustomer.rules.maxPerCubby;
        let targetIdx = cubbyState.pigeonsInCubbies.findIndex(arr => arr.length < max);
        if (targetIdx === -1) targetIdx = 0; // Triggers full bonk feedback
        dropPigeonInCubby({ id, el: canvas }, targetIdx);
      } else {
        AudioEngine.playPaper();
        returnPigeonToCrate({ id, el: canvas });
      }
    });

    return canvas;
  }

  function dropPigeonInCubby(pData, cubbyIdx) {
    const max = activeCustomer.rules.maxPerCubby;
    const currentList = cubbyState.pigeonsInCubbies[cubbyIdx];
    const alreadyThere = currentList.includes(pData.id);

    if (!alreadyThere && currentList.length >= max) {
      AudioEngine.playBonk();
      const slot = document.querySelector(`.cubby-slot[data-index="${cubbyIdx}"]`);
      if (slot) {
        slot.classList.add('desk-shake');
        setTimeout(() => slot.classList.remove('desk-shake'), 280);
        spawnFeathers(slot.getBoundingClientRect());
      }
      return;
    }

    AudioEngine.playPaper();
    removeFromAll(pData.id);

    cubbyState.pigeonsInCubbies[cubbyIdx].push(pData.id);
    document.getElementById(`cubby-birds-${cubbyIdx}`).appendChild(pData.el);
    updateCubbyCapBadges();
    notifyChange();
  }

  function returnPigeonToCrate(pData) {
    removeFromAll(pData.id);
    cubbyState.cratePigeons.push(pData.id);
    document.getElementById('pigeon-crate').appendChild(pData.el);
    updateCubbyCapBadges();
    notifyChange();
  }

  function removeFromAll(id) {
    cubbyState.cratePigeons = cubbyState.cratePigeons.filter(x => x !== id);
    for (let i = 0; i < cubbyState.pigeonsInCubbies.length; i++) {
      cubbyState.pigeonsInCubbies[i] = cubbyState.pigeonsInCubbies[i].filter(x => x !== id);
    }
  }

  function updateCubbyCapBadges() {
    const max = activeCustomer.rules.maxPerCubby;
    for (let i = 0; i < cubbyState.pigeonsInCubbies.length; i++) {
      const count = cubbyState.pigeonsInCubbies[i].length;
      const cap = document.getElementById(`cubby-cap-${i}`);
      if (!cap) continue;
      cap.textContent = `${count} / ${max}`;
      cap.classList.toggle('overlimit', count > max);
    }
  }

  // ==========================================
  // DAY 2: BLIND MAILBAG MECHANICS
  // ==========================================
  function buildAdversarialSequence(rules) {
    if (rules.type === 'scarves') {
      // Worst-case 2 of each color first, then 7th forces a trio
      const colors = ['red', 'blue', 'gold'];
      const seq = [
        { type: 'scarf', color: 'red', label: 'RED' },
        { type: 'scarf', color: 'blue', label: 'BLUE' },
        { type: 'scarf', color: 'gold', label: 'GOLD' },
        { type: 'scarf', color: 'red', label: 'RED' },
        { type: 'scarf', color: 'blue', label: 'BLUE' },
        { type: 'scarf', color: 'gold', label: 'GOLD' }
      ];
      while (seq.length < rules.items) {
        const c = colors[Math.floor(Math.random() * colors.length)];
        seq.push({ type: 'scarf', color: c, label: c.toUpperCase() });
      }
      return seq.slice(0, rules.items);
    }

    // Zip tags 1..10, complement pairs summing to 11: {1,10}, {2,9}, {3,8}, {4,7}, {5,6}
    const pairs = [[1, 10], [2, 9], [3, 8], [4, 7], [5, 6]];
    // Shuffle pair order
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    const firstFive = [];
    const remaining = [];
    pairs.forEach(pair => {
      const pickFirst = Math.random() < 0.5 ? 0 : 1;
      firstFive.push({ type: 'tag', value: pair[pickFirst], label: `#${pair[pickFirst]}` });
      remaining.push({ type: 'tag', value: pair[1 - pickFirst], label: `#${pair[1 - pickFirst]}` });
    });

    const seq = [...firstFive, ...remaining];
    return seq.slice(0, rules.items);
  }

  function setupMailbag() {
    const rules = activeCustomer.rules;
    mailbagState.drawnItems = [];
    mailbagState.scriptedSequence = buildAdversarialSequence(rules);
    mailbagState.isDrawing = false;
    mailbagState.shakeUntil = 0;
    mailbagState.matchedIndices = [];
    mailbagState.complete = false;

    document.getElementById('sorting-tray').innerHTML = '';
    document.getElementById('mailbag-progress').textContent =
      `Click the Mailbag to draw (0 / ${rules.items})`;
    document.getElementById('apprentice-speech').textContent = `"Click the bag to draw, boss!"`;
  }

  function drawNextMailbagItem() {
    const rules = activeCustomer.rules;
    if (mailbagState.complete || mailbagState.drawnItems.length >= rules.items) return;

    const item = mailbagState.scriptedSequence[mailbagState.drawnItems.length];
    mailbagState.drawnItems.push(item);
    mailbagState.shakeUntil = Date.now() + 320;
    AudioEngine.playPaper();

    const tray = document.getElementById('sorting-tray');
    const el = document.createElement('div');
    const idx = mailbagState.drawnItems.length - 1;
    el.dataset.idx = idx;

    if (item.type === 'scarf') {
      el.className = `drawn-item scarf-${item.color}`;
      el.textContent = item.label;
    } else {
      el.className = 'drawn-item tag-num';
      el.textContent = item.value;
    }
    tray.appendChild(el);

    const count = mailbagState.drawnItems.length;
    const progressEl = document.getElementById('mailbag-progress');
    const speechEl = document.getElementById('apprentice-speech');

    // Check for guarantee match
    const matchInfo = findMailbagMatch();
    if (matchInfo.found) {
      mailbagState.matchedIndices = matchInfo.indices;
      matchInfo.indices.forEach(mi => {
        const node = tray.querySelector(`[data-idx="${mi}"]`);
        if (node) node.classList.add('matched');
      });
    }

    if (count < rules.items) {
      progressEl.textContent = `Drawn ${count} / ${rules.items} — Click bag again!`;
      if (rules.type === 'scarves') {
        speechEl.textContent = count === 6
          ? `"2 of each color! Next draw MUST make 3!"`
          : `"Drew a ${item.label} scarf... keep going!"`;
      } else {
        speechEl.textContent = count === 5 && rules.items === 6
          ? `"Still no pair summing to 11... 6th draw MUST match!"`
          : `"Pulled zip tag #${item.value}! No 11-pair yet..."`;
      }
    } else {
      mailbagState.complete = true;
      if (matchInfo.found) {
        AudioEngine.playCoin();
        progressEl.textContent = `All ${rules.items} drawn — ${matchInfo.summary}`;
        speechEl.textContent = `"${matchInfo.summary} Ring the bell!"`;
      } else {
        AudioEngine.playBonk();
        progressEl.textContent = `All ${rules.items} drawn — NO MATCH FOUND!`;
        speechEl.textContent = `"Uh oh... zero pairs sum to 11! Not guaranteed!"`;
      }
    }

    notifyChange();
  }

  function findMailbagMatch() {
    const rules = activeCustomer.rules;
    const items = mailbagState.drawnItems;

    if (rules.type === 'scarves') {
      const groups = {};
      items.forEach((it, idx) => {
        if (!groups[it.color]) groups[it.color] = [];
        groups[it.color].push(idx);
      });
      for (const [color, indices] of Object.entries(groups)) {
        if (indices.length >= rules.targetMatch) {
          return {
            found: true,
            indices,
            summary: `3 ${color.toUpperCase()} scarves guaranteed!`
          };
        }
      }
      return { found: false, indices: [], summary: '' };
    } else {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          if (items[i].value + items[j].value === rules.targetSum) {
            return {
              found: true,
              indices: [i, j],
              summary: `${items[i].value} + ${items[j].value} = ${rules.targetSum}!`
            };
          }
        }
      }
      return { found: false, indices: [], summary: '' };
    }
  }

  function renderMailbagCanvas() {
    const mCanvas = document.getElementById('mailbag-canvas');
    const aCanvas = document.getElementById('apprentice-canvas');
    if (!mCanvas || !aCanvas) return;

    const mCtx = mCanvas.getContext('2d');
    const aCtx = aCanvas.getContext('2d');
    mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
    aCtx.clearRect(0, 0, aCanvas.width, aCanvas.height);

    const isShaking = Date.now() < mailbagState.shakeUntil;
    const shake = isShaking ? Math.sin(Date.now() * 0.08) * 5 : 0;
    const pulse = (isUnlocked && !mailbagState.complete) ? Math.sin(Date.now() * 0.005) * 2 : 0;

    // Draw Canvas Mailbag
    mCtx.save();
    mCtx.translate(mCanvas.width / 2 + shake, mCanvas.height / 2 + pulse);
    mCtx.fillStyle = '#b38b6d';
    mCtx.strokeStyle = '#2b211c';
    mCtx.lineWidth = 3;
    mCtx.beginPath();
    mCtx.moveTo(-28, -48);
    mCtx.bezierCurveTo(-55, -18, -62, 40, -48, 68);
    mCtx.bezierCurveTo(-28, 82, 28, 82, 48, 68);
    mCtx.bezierCurveTo(62, 40, 55, -18, 28, -48);
    mCtx.bezierCurveTo(14, -42, -14, -42, -28, -48);
    mCtx.closePath();
    mCtx.fill();
    mCtx.stroke();

    // Bag ruffle top
    mCtx.fillStyle = '#9c7557';
    mCtx.beginPath();
    mCtx.moveTo(-28, -48);
    mCtx.lineTo(-36, -64);
    mCtx.lineTo(-12, -56);
    mCtx.lineTo(0, -66);
    mCtx.lineTo(14, -56);
    mCtx.lineTo(36, -64);
    mCtx.lineTo(28, -48);
    mCtx.closePath();
    mCtx.fill();
    mCtx.stroke();

    // Brass tie cord
    mCtx.fillStyle = '#d6a347';
    mCtx.beginPath();
    mCtx.ellipse(0, -42, 26, 6, 0, 0, Math.PI * 2);
    mCtx.fill();
    mCtx.stroke();

    // Bag emblem
    mCtx.fillStyle = '#732626';
    mCtx.font = 'bold 10px "Special Elite", monospace';
    mCtx.textAlign = 'center';
    mCtx.fillText("BUREAU", 0, 10);
    mCtx.fillText("BLIND BAG", 0, 24);
    if (isUnlocked && !mailbagState.complete) {
      mCtx.fillStyle = '#f5d176';
      mCtx.font = 'bold 9px "Courier Prime", monospace';
      mCtx.fillText("[ CLICK TO DRAW ]", 0, 50);
    }
    mCtx.restore();

    // Draw Blindfolded Apprentice Pigeon/Clerk
    aCtx.save();
    aCtx.translate(aCanvas.width / 2, aCanvas.height / 2 + 12);
    const bob = Math.sin(Date.now() * 0.004) * 2;

    // Uniform shoulders
    aCtx.fillStyle = '#2e5984';
    aCtx.strokeStyle = '#2b211c';
    aCtx.lineWidth = 2.5;
    aCtx.beginPath();
    aCtx.moveTo(-36, 55);
    aCtx.bezierCurveTo(-34, 15, -18, 8, 0, 8);
    aCtx.bezierCurveTo(18, 8, 34, 15, 36, 55);
    aCtx.closePath();
    aCtx.fill();
    aCtx.stroke();

    // Collar & brass buttons
    aCtx.fillStyle = '#d6a347';
    aCtx.beginPath(); aCtx.arc(0, 24, 3, 0, Math.PI * 2); aCtx.fill();
    aCtx.beginPath(); aCtx.arc(0, 38, 3, 0, Math.PI * 2); aCtx.fill();

    // Head
    aCtx.fillStyle = '#f3a683';
    aCtx.beginPath();
    aCtx.arc(0, -14 + bob, 20, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.stroke();

    // Blindfold band
    aCtx.fillStyle = '#c0392b';
    aCtx.fillRect(-20, -22 + bob, 40, 10);
    aCtx.strokeRect(-20, -22 + bob, 40, 10);

    // Postal cap
    aCtx.fillStyle = '#1b3b5c';
    aCtx.beginPath();
    aCtx.moveTo(-18, -28 + bob);
    aCtx.lineTo(18, -28 + bob);
    aCtx.lineTo(14, -40 + bob);
    aCtx.lineTo(-14, -40 + bob);
    aCtx.closePath();
    aCtx.fill();
    aCtx.stroke();

    // Smile
    aCtx.beginPath();
    aCtx.arc(0, -6 + bob, 5, 0.1, Math.PI - 0.1);
    aCtx.stroke();
    aCtx.restore();
  }

  // ==========================================
  // DAY 3: ROOF BLUEPRINT MECHANICS
  // ==========================================
  function setupRoof() {
    const rules = activeCustomer.rules;
    roofState.birds = [];
    roofState.crateBirds = [];
    roofState.draggingIdx = -1;
    roofState.minDist = Infinity;
    roofState.conflictPairs = [];

    for (let i = 0; i < rules.birds; i++) {
      const pal = PIGEON_PALETTE[i % PIGEON_PALETTE.length];
      roofState.crateBirds.push({ id: i, color: pal.color, wingColor: pal.wingColor });
    }

    renderRoofCrate();
    recalcRoofDistances();
  }

  function renderRoofCrate() {
    const crate = document.getElementById('roof-crate');
    if (!crate) return;
    crate.innerHTML = '';

    if (roofState.crateBirds.length === 0) {
      const msg = document.createElement('span');
      msg.style.fontSize = '10px';
      msg.style.color = '#bf9b7a';
      msg.style.fontFamily = '"Courier Prime", monospace';
      msg.textContent = 'All birds perched! Drag birds on the blueprint to adjust spacing.';
      crate.appendChild(msg);
      return;
    }

    roofState.crateBirds.forEach((bird, idx) => {
      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 40;
      c.className = 'pigeon-sprite';
      c.style.width = '38px';
      c.style.height = '38px';
      c.draggable = true;
      c.title = 'Drag or click to place on roof';

      const ctx = c.getContext('2d');
      Assets.drawPigeon(ctx, 20, 20, {
        radius: 13,
        color: bird.color,
        wingColor: bird.wingColor,
        hasHat: hasMailmanCaps
      });

      c.addEventListener('dragstart', (e) => {
        if (!isUnlocked) { e.preventDefault(); return; }
        AudioEngine.playCoo();
        e.dataTransfer.setData('text/plain', String(bird.id));
      });

      c.addEventListener('click', () => {
        if (!isUnlocked) return;
        // Place at a helpful unoccupied spot (corners first)
        const presets = [
          { mx: 0.05, my: 0.05 },
          { mx: 1.95, my: 0.05 },
          { mx: 0.05, my: 1.95 },
          { mx: 1.95, my: 1.95 },
          { mx: 1.0, my: 1.0 }
        ];
        const spot = presets[roofState.birds.length % presets.length];
        placeCrateBirdOnRoof(bird.id, spot.mx, spot.my);
      });

      crate.appendChild(c);
    });
  }

  function placeCrateBirdOnRoof(birdId, mx, my) {
    const idx = roofState.crateBirds.findIndex(b => b.id === birdId);
    if (idx === -1) return;
    const [bird] = roofState.crateBirds.splice(idx, 1);
    roofState.birds.push({
      ...bird,
      mx: Math.max(0, Math.min(2, mx)),
      my: Math.max(0, Math.min(2, my))
    });
    AudioEngine.playPaper();
    renderRoofCrate();
    recalcRoofDistances();
    notifyChange();
  }

  function canvasCoords(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function handleRoofDrop(e) {
    e.preventDefault();
    if (activeDay !== 3 || !isUnlocked) return;
    const birdId = parseInt(e.dataTransfer.getData('text/plain'), 10);
    if (Number.isNaN(birdId)) return;

    const canvas = document.getElementById('roof-blueprint-canvas');
    const pt = canvasCoords(canvas, e.clientX, e.clientY);
    const mx = ((pt.x - ROOF_BOX.x) / ROOF_BOX.size) * 2;
    const my = ((pt.y - ROOF_BOX.y) / ROOF_BOX.size) * 2;
    placeCrateBirdOnRoof(birdId, mx, my);
  }

  function handleRoofMouseDown(e) {
    if (activeDay !== 3 || !isUnlocked || e.button !== 0) return;
    const canvas = document.getElementById('roof-blueprint-canvas');
    const pt = canvasCoords(canvas, e.clientX, e.clientY);

    // Check if clicking an existing perched bird
    for (let i = roofState.birds.length - 1; i >= 0; i--) {
      const b = roofState.birds[i];
      const bx = ROOF_BOX.x + (b.mx / 2) * ROOF_BOX.size;
      const by = ROOF_BOX.y + (b.my / 2) * ROOF_BOX.size;
      if (Math.hypot(pt.x - bx, pt.y - by) <= 22) {
        roofState.draggingIdx = i;
        AudioEngine.playCoo();
        return;
      }
    }

    // Otherwise if crate still has birds and click is inside/near roof, place next bird here!
    if (roofState.crateBirds.length > 0 &&
        pt.x >= ROOF_BOX.x - 15 && pt.x <= ROOF_BOX.x + ROOF_BOX.size + 15 &&
        pt.y >= ROOF_BOX.y - 15 && pt.y <= ROOF_BOX.y + ROOF_BOX.size + 15) {
      const mx = ((pt.x - ROOF_BOX.x) / ROOF_BOX.size) * 2;
      const my = ((pt.y - ROOF_BOX.y) / ROOF_BOX.size) * 2;
      placeCrateBirdOnRoof(roofState.crateBirds[0].id, mx, my);
    }
  }

  function handleRoofMouseMove(e) {
    if (activeDay !== 3 || roofState.draggingIdx === -1) return;
    const canvas = document.getElementById('roof-blueprint-canvas');
    const pt = canvasCoords(canvas, e.clientX, e.clientY);
    const mx = Math.max(0, Math.min(2, ((pt.x - ROOF_BOX.x) / ROOF_BOX.size) * 2));
    const my = Math.max(0, Math.min(2, ((pt.y - ROOF_BOX.y) / ROOF_BOX.size) * 2));
    roofState.birds[roofState.draggingIdx].mx = mx;
    roofState.birds[roofState.draggingIdx].my = my;
    recalcRoofDistances();
  }

  function handleRoofMouseUp() {
    if (roofState.draggingIdx !== -1) {
      roofState.draggingIdx = -1;
      if (roofState.conflictPairs.length > 0) {
        AudioEngine.playBonk();
      }
      notifyChange();
    }
  }

  function handleRoofRightClick(e) {
    e.preventDefault();
    if (activeDay !== 3 || !isUnlocked) return;
    const canvas = document.getElementById('roof-blueprint-canvas');
    const pt = canvasCoords(canvas, e.clientX, e.clientY);
    for (let i = roofState.birds.length - 1; i >= 0; i--) {
      const b = roofState.birds[i];
      const bx = ROOF_BOX.x + (b.mx / 2) * ROOF_BOX.size;
      const by = ROOF_BOX.y + (b.my / 2) * ROOF_BOX.size;
      if (Math.hypot(pt.x - bx, pt.y - by) <= 22) {
        const [removed] = roofState.birds.splice(i, 1);
        roofState.crateBirds.push({ id: removed.id, color: removed.color, wingColor: removed.wingColor });
        AudioEngine.playPaper();
        renderRoofCrate();
        recalcRoofDistances();
        notifyChange();
        return;
      }
    }
  }

  function recalcRoofDistances() {
    let minD = Infinity;
    const conflicts = [];
    const limit = activeCustomer.rules.minDistance; // Math.SQRT2 (~1.41421356)

    for (let i = 0; i < roofState.birds.length; i++) {
      for (let j = i + 1; j < roofState.birds.length; j++) {
        const d = Math.hypot(
          roofState.birds[i].mx - roofState.birds[j].mx,
          roofState.birds[i].my - roofState.birds[j].my
        );
        if (d < minD) minD = d;
        if (d <= limit + 0.0005) {
          conflicts.push({ i, j, d });
        }
      }
    }

    roofState.minDist = minD;
    roofState.conflictPairs = conflicts;

    const status = document.getElementById('roof-status-text');
    if (!status) return;
    if (roofState.birds.length < 2) {
      status.textContent = `Placed ${roofState.birds.length}/${activeCustomer.rules.birds} birds — Need all > √2 m (~1.41m) apart`;
      status.style.color = '#ffb86c';
    } else if (conflicts.length > 0) {
      status.textContent = `PECKING! Closest pair: ${minD.toFixed(2)}m ≤ 1.41m (${conflicts.length} conflict${conflicts.length > 1 ? 's' : ''})`;
      status.style.color = '#ff7675';
    } else {
      status.textContent = `SAFE SPACING! Closest pair: ${minD.toFixed(2)}m > 1.41m (${roofState.birds.length}/${activeCustomer.rules.birds} perched)`;
      status.style.color = '#55efc4';
    }
  }

  function renderRoofCanvas() {
    const canvas = document.getElementById('roof-blueprint-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Blueprint background grid
    ctx.strokeStyle = 'rgba(116, 185, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    const { x, y, size } = ROOF_BOX;

    // 2m x 2m Roof Ledge Square
    ctx.fillStyle = 'rgba(20, 48, 78, 0.75)';
    ctx.strokeStyle = '#74b9ff';
    ctx.lineWidth = 3;
    ctx.fillRect(x, y, size, size);
    ctx.strokeRect(x, y, size, size);

    // Faint 1m x 1m quadrant reference dashes
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(116, 185, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + size / 2, y); ctx.lineTo(x + size / 2, y + size);
    ctx.moveTo(x, y + size / 2); ctx.lineTo(x + size, y + size / 2);
    ctx.stroke();
    ctx.restore();

    // Dimension labels
    ctx.fillStyle = '#a3d4f7';
    ctx.font = 'bold 11px "Courier Prime", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('2.0m', x + size / 2, y - 10);
    ctx.fillText('1m', x + size / 4, y + size + 16);
    ctx.fillText('1m', x + (3 * size) / 4, y + size + 16);
    ctx.save();
    ctx.translate(x - 16, y + size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('2.0m', 0, 0);
    ctx.restore();

    // Conflict pecking lines
    roofState.conflictPairs.forEach(({ i, j, d }) => {
      const b1 = roofState.birds[i];
      const b2 = roofState.birds[j];
      const x1 = x + (b1.mx / 2) * size;
      const y1 = y + (b1.my / 2) * size;
      const x2 = x + (b2.mx / 2) * size;
      const y2 = y + (b2.my / 2) * size;

      ctx.save();
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Distance badge
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(mx - 22, my - 9, 44, 16);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px "Courier Prime", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${d.toFixed(2)}m`, mx, my + 3);
      ctx.restore();
    });

    // Draw perched birds
    roofState.birds.forEach((b, idx) => {
      const bx = x + (b.mx / 2) * size;
      const by = y + (b.my / 2) * size;
      const isConflict = roofState.conflictPairs.some(c => c.i === idx || c.j === idx);

      if (isConflict) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 21 + Math.sin(Date.now() * 0.015) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      Assets.drawPigeon(ctx, bx, by, {
        radius: 14,
        color: b.color,
        wingColor: b.wingColor,
        hasHat: hasMailmanCaps,
        isFlapping: isConflict || roofState.draggingIdx === idx
      });
    });
  }

  // ==========================================
  // DAY 4: TELEGRAPH WIRE MECHANICS
  // ==========================================
  function setupWire() {
    const rules = activeCustomer.rules;
    wireState.numPigeons = rules.pigeons;
    wireState.mode = rules.distinctDegrees ? 'distinctDegrees' : 'noMonoTriangle';
    wireState.pigeons = [];
    wireState.edges = [];
    wireState.hoveredEdgeIdx = -1;

    const cx = 210;
    const cy = 138;
    const radius = 92;

    for (let i = 0; i < wireState.numPigeons; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / wireState.numPigeons;
      wireState.pigeons.push({
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
        label: String(i + 1)
      });
    }

    for (let u = 0; u < wireState.numPigeons; u++) {
      for (let v = u + 1; v < wireState.numPigeons; v++) {
        wireState.edges.push({ u, v, state: 0 });
      }
    }

    const legend = document.querySelector('.wire-legend');
    if (legend) {
      if (wireState.mode === 'distinctDegrees') {
        legend.innerHTML = `Click wire to toggle friendship: <span class="legend-item blue">■ Friends</span> <span class="legend-item neutral">■ Not Friends</span>`;
      } else {
        legend.innerHTML = `Click wire to cycle: <span class="legend-item blue">■ Besties</span> <span class="legend-item red">■ Rivals</span> <span class="legend-item neutral">■ Unwired</span>`;
      }
    }

    recalcWireStatus();
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    // Avoid picking edges right on top of pigeon nodes
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    if (Math.hypot(projX - x1, projY - y1) < 16 || Math.hypot(projX - x2, projY - y2) < 16) {
      return Infinity;
    }
    return Math.hypot(px - projX, py - projY);
  }

  function findClosestWireEdge(pt) {
    let bestIdx = -1;
    let bestDist = 11;
    wireState.edges.forEach((edge, idx) => {
      const p1 = wireState.pigeons[edge.u];
      const p2 = wireState.pigeons[edge.v];
      const d = pointToSegmentDist(pt.x, pt.y, p1.x, p1.y, p2.x, p2.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  function handleWireMouseMove(e) {
    if (activeDay !== 4 || !isUnlocked) {
      wireState.hoveredEdgeIdx = -1;
      return;
    }
    const canvas = document.getElementById('wire-canvas');
    const pt = canvasCoords(canvas, e.clientX, e.clientY);
    wireState.hoveredEdgeIdx = findClosestWireEdge(pt);
  }

  function handleWireClick(e) {
    if (activeDay !== 4 || !isUnlocked) return;
    const canvas = document.getElementById('wire-canvas');
    const pt = canvasCoords(canvas, e.clientX, e.clientY);
    const idx = findClosestWireEdge(pt);
    if (idx === -1) return;

    const edge = wireState.edges[idx];
    if (wireState.mode === 'distinctDegrees') {
      edge.state = edge.state === 1 ? 0 : 1;
    } else {
      edge.state = (edge.state + 1) % 3;
    }

    AudioEngine.playPaper();
    recalcWireStatus();
    if (wireState.mode === 'noMonoTriangle' && wireState.monoTriangles.length > 0) {
      AudioEngine.playBonk();
    }
    notifyChange();
  }

  function getEdgeState(u, v) {
    const a = Math.min(u, v);
    const b = Math.max(u, v);
    const found = wireState.edges.find(e => e.u === a && e.v === b);
    return found ? found.state : 0;
  }

  function recalcWireStatus() {
    const infoBar = document.getElementById('wire-info-bar');
    const n = wireState.numPigeons;

    if (wireState.mode === 'distinctDegrees') {
      const deg = new Array(n).fill(0);
      wireState.edges.forEach(e => {
        if (e.state === 1) {
          deg[e.u]++;
          deg[e.v]++;
        }
      });
      wireState.degrees = deg;
      wireState.duplicateDegrees = new Set(deg).size < n;

      if (infoBar) {
        infoBar.textContent = wireState.duplicateDegrees
          ? `Friend counts: [${deg.join(', ')}] — Duplicate count detected!`
          : `Friend counts: [${deg.join(', ')}] — All distinct!`;
        infoBar.style.color = wireState.duplicateDegrees ? '#ff7675' : '#55efc4';
      }
      return;
    }

    // Check monochromatic triangles
    const tris = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const s1 = getEdgeState(i, j);
        if (s1 === 0) continue;
        for (let k = j + 1; k < n; k++) {
          const s2 = getEdgeState(j, k);
          const s3 = getEdgeState(i, k);
          if (s1 === s2 && s2 === s3) {
            tris.push({ nodes: [i, j, k], color: s1 });
          }
        }
      }
    }
    wireState.monoTriangles = tris;

    const wiredCount = wireState.edges.filter(e => e.state !== 0).length;
    const totalEdges = wireState.edges.length;

    if (infoBar) {
      if (tris.length > 0) {
        const cName = tris[0].color === 1 ? 'BLUE clique' : 'RED turf war';
        const labels = tris[0].nodes.map(x => x + 1).join('-');
        infoBar.textContent = `CONFLICT! ${cName} on birds ${labels}! (${wiredCount}/${totalEdges} wired)`;
        infoBar.style.color = '#ff7675';
      } else if (wiredCount === totalEdges) {
        infoBar.textContent = `PERFECT! ${wiredCount}/${totalEdges} wired with ZERO monochromatic triangles!`;
        infoBar.style.color = '#55efc4';
      } else {
        infoBar.textContent = `Wired ${wiredCount}/${totalEdges} pairs — 0 triangles so far`;
        infoBar.style.color = '#f1c40f';
      }
    }
  }

  function renderWireCanvas() {
    const canvas = document.getElementById('wire-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Identify edges in conflict triangles
    const conflictEdgeSet = new Set();
    wireState.monoTriangles.forEach(t => {
      const [a, b, c] = t.nodes;
      conflictEdgeSet.add(`${a}-${b}`);
      conflictEdgeSet.add(`${b}-${c}`);
      conflictEdgeSet.add(`${a}-${c}`);
    });

    // Draw edges
    wireState.edges.forEach((edge, idx) => {
      const p1 = wireState.pigeons[edge.u];
      const p2 = wireState.pigeons[edge.v];
      const key = `${edge.u}-${edge.v}`;
      const isConflict = conflictEdgeSet.has(key);
      const isHovered = idx === wireState.hoveredEdgeIdx;

      ctx.save();
      if (edge.state === 0) {
        ctx.strokeStyle = isHovered ? '#f5d176' : 'rgba(131, 149, 167, 0.35)';
        ctx.lineWidth = isHovered ? 3.5 : 1.8;
        ctx.setLineDash([5, 5]);
      } else if (edge.state === 1) {
        ctx.strokeStyle = isHovered ? '#82ccdd' : '#54a0ff';
        ctx.lineWidth = isConflict ? 5.5 : (isHovered ? 4.5 : 3);
      } else {
        ctx.strokeStyle = isHovered ? '#fab1a0' : '#ff6b6b';
        ctx.lineWidth = isConflict ? 5.5 : (isHovered ? 4.5 : 3);
      }

      if (isConflict) {
        ctx.shadowColor = edge.state === 1 ? '#54a0ff' : '#ff4757';
        ctx.shadowBlur = 10 + Math.sin(Date.now() * 0.015) * 4;
      }

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    });

    // Draw pigeons on wire poles
    wireState.pigeons.forEach((p, idx) => {
      const pal = PIGEON_PALETTE[idx % PIGEON_PALETTE.length];
      Assets.drawPigeon(ctx, p.x, p.y, {
        radius: 14,
        color: pal.color,
        wingColor: pal.wingColor,
        hasHat: hasMailmanCaps
      });

      // Badge label or degree count
      const cx = 210;
      const cy = 138;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const len = Math.hypot(dx, dy) || 1;
      const bx = p.x + (dx / len) * 24;
      const by = p.y + (dy / len) * 24;

      if (wireState.mode === 'distinctDegrees') {
        const deg = wireState.degrees[idx] ?? 0;
        const isDup = wireState.degrees.filter(d => d === deg).length > 1;
        ctx.fillStyle = isDup ? '#c0392b' : '#27ae60';
        ctx.beginPath();
        ctx.arc(bx, by, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px "Courier Prime", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(deg), bx, by);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5d176';
        ctx.font = 'bold 10px "Courier Prime", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, bx, by);
      }
    });
  }

  // ==========================================
  // VALIDATION & ANIMATION TICK
  // ==========================================
  function validateSolution() {
    if (!activeCustomer) return { valid: false, reason: 'No active customer.' };

    if (activeDay === 1) {
      const remaining = cubbyState.cratePigeons.length;
      if (remaining > 0) {
        return {
          valid: false,
          reason: `${remaining} pigeon${remaining > 1 ? 's' : ''} still waiting in the crate!`
        };
      }
      const max = activeCustomer.rules.maxPerCubby;
      const over = cubbyState.pigeonsInCubbies.some(arr => arr.length > max);
      if (over) {
        return { valid: false, reason: `A cubby exceeds the max limit of ${max}!` };
      }
      return { valid: true };
    }

    if (activeDay === 2) {
      const needed = activeCustomer.rules.items;
      if (mailbagState.drawnItems.length < needed) {
        return {
          valid: false,
          reason: `Click the Mailbag to finish drawing all ${needed} items first!`
        };
      }
      const match = findMailbagMatch();
      if (!match.found) {
        return {
          valid: false,
          reason: `All ${needed} items drawn and NO match occurred — guarantee failed!`
        };
      }
      return { valid: true };
    }

    if (activeDay === 3) {
      if (roofState.crateBirds.length > 0) {
        return {
          valid: false,
          reason: `Place all ${activeCustomer.rules.birds} pigeons on the roof blueprint first!`
        };
      }
      if (roofState.conflictPairs.length > 0) {
        return {
          valid: false,
          reason: `Closest pair is ${roofState.minDist.toFixed(2)}m (must be strictly > 1.41m)!`
        };
      }
      return { valid: true };
    }

    if (activeDay === 4) {
      if (wireState.mode === 'distinctDegrees') {
        if (wireState.duplicateDegrees) {
          return {
            valid: false,
            reason: `At least two birds still share the same friend count!`
          };
        }
        return { valid: true };
      } else {
        const unwired = wireState.edges.filter(e => e.state === 0).length;
        if (unwired > 0) {
          return {
            valid: false,
            reason: `${unwired} wire${unwired > 1 ? 's' : ''} still unwired! Connect every pair.`
          };
        }
        if (wireState.monoTriangles.length > 0) {
          return {
            valid: false,
            reason: `Monochromatic triangle detected! Break all 3-bird cliques/turf wars.`
          };
        }
        return { valid: true };
      }
    }

    return { valid: false, reason: 'Unknown prop.' };
  }

  function tick() {
    if (activeDay === 2) renderMailbagCanvas();
    else if (activeDay === 3) renderRoofCanvas();
    else if (activeDay === 4) renderWireCanvas();
  }

  // ==========================================
  // CHALK PROOF OVERLAY
  // ==========================================
  function showChalkProof(customer, onContinue) {
    const overlay = document.getElementById('chalk-proof-overlay');
    const canvas = document.getElementById('chalk-canvas');
    const textEl = document.getElementById('chalk-explanation-text');
    const btn = document.getElementById('close-chalk-btn');

    if (!overlay || !canvas || !customer.chalkData) {
      if (onContinue) onContinue();
      return;
    }

    textEl.textContent = customer.chalkData.explanation;
    overlay.classList.remove('hidden');

    // Sync canvas pixel resolution after becoming visible
    const w = canvas.clientWidth || 560;
    const h = canvas.clientHeight || 175;
    canvas.width = w;
    canvas.height = h;
    drawChalkDiagram(canvas, customer.chalkData.drawType);

    btn.onclick = () => {
      AudioEngine.playPaper();
      overlay.classList.add('hidden');
      if (onContinue) onContinue();
    };
  }

  function drawChalkDiagram(canvas, drawType) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = '#f7f4eb';
    ctx.fillStyle = '#f7f4eb';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.font = 'bold 13px "Special Elite", monospace';
    ctx.textAlign = 'center';

    if (drawType === 'cubbies_7_3' || drawType === 'cubbies_10_3') {
      const perBox = drawType === 'cubbies_7_3' ? 2 : 3;
      const total = drawType === 'cubbies_7_3' ? 7 : 10;
      const boxW = 90;
      const boxH = 74;
      const gap = 26;
      const startX = (w - (boxW * 3 + gap * 2)) / 2 - 40;
      const startY = h / 2 - boxH / 2 + 6;

      ctx.fillStyle = '#a3d4f7';
      ctx.fillText(`GENERALIZED PIGEONHOLE: ⌈${total} / 3⌉ = ${perBox + 1} > MAX ${perBox}`, w / 2, 22);

      for (let i = 0; i < 3; i++) {
        const bx = startX + i * (boxW + gap);
        ctx.strokeStyle = i === 2 ? '#ff7675' : '#f7f4eb';
        ctx.strokeRect(bx, startY, boxW, boxH);
        ctx.fillStyle = '#f7f4eb';
        ctx.fillText(`Box ${i + 1}`, bx + boxW / 2, startY + boxH + 18);

        for (let b = 0; b < perBox; b++) {
          ctx.beginPath();
          ctx.arc(bx + 22 + b * 22, startY + boxH / 2, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Leftover bird with arrow
      const extraX = startX + 3 * (boxW + gap) + 28;
      const extraY = startY + boxH / 2;
      ctx.fillStyle = '#ff7675';
      ctx.beginPath();
      ctx.arc(extraX, extraY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(`#${total}!`, extraX, extraY - 16);

      ctx.strokeStyle = '#ff7675';
      ctx.beginPath();
      ctx.moveTo(extraX - 14, extraY);
      ctx.lineTo(startX + 2 * (boxW + gap) + boxW + 6, extraY);
      ctx.stroke();
      ctx.fillText(`FORCES ${perBox + 1}!`, extraX, extraY + 26);

    } else if (drawType === 'sum_11_fail') {
      ctx.fillStyle = '#a3d4f7';
      ctx.fillText('5 COMPLEMENT HOLES SUMMING TO 11 — 5 DRAWS CAN DODGE EVERY PAIR!', w / 2, 22);
      const pairs = ['{1, 10}', '{2, 9}', '{3, 8}', '{4, 7}', '{5, 6}'];
      const picked = ['1', '2', '3', '4', '5'];
      const bw = 82;
      const gap = 14;
      const startX = (w - (bw * 5 + gap * 4)) / 2;
      const y = h / 2 - 22;

      pairs.forEach((p, i) => {
        const bx = startX + i * (bw + gap);
        ctx.strokeStyle = '#f7f4eb';
        ctx.strokeRect(bx, y, bw, 56);
        ctx.fillStyle = '#f2aa6b';
        ctx.fillText(p, bx + bw / 2, y - 8);
        ctx.fillStyle = '#55efc4';
        ctx.beginPath();
        ctx.arc(bx + bw / 2, y + 28, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(picked[i], bx + bw / 2, y + 33);
      });
      ctx.fillStyle = '#ff7675';
      ctx.fillText('0 PAIRS SUM TO 11! (NEED 6 DRAWS TO FORCE 2 IN ONE HOLE)', w / 2, h - 14);

    } else if (drawType === 'roof_5_birds') {
      ctx.fillStyle = '#a3d4f7';
      ctx.fillText('4 QUADRANTS (1m × 1m) — 5 BIRDS FORCE ≥ 2 IN ONE QUADRANT', w / 2, 20);
      const s = Math.min(116, h - 50);
      const sx = w / 2 - s - 20;
      const sy = 34;

      ctx.strokeStyle = '#f7f4eb';
      ctx.strokeRect(sx, sy, s, s);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx + s / 2, sy); ctx.lineTo(sx + s / 2, sy + s);
      ctx.moveTo(sx, sy + s / 2); ctx.lineTo(sx + s, sy + s / 2);
      ctx.stroke();
      ctx.restore();

      // Highlight top-right 1x1 quadrant with 2 birds + diagonal
      ctx.strokeStyle = '#ff7675';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx + s / 2, sy, s / 2, s / 2);
      ctx.beginPath();
      ctx.moveTo(sx + s / 2 + 6, sy + s / 2 - 6);
      ctx.lineTo(sx + s - 6, sy + 6);
      ctx.stroke();

      // 5 chalk dots
      const dots = [
        [sx + 18, sy + 20],
        [sx + 20, sy + s - 18],
        [sx + s - 20, sy + s - 18],
        [sx + s / 2 + 12, sy + s / 2 - 12],
        [sx + s - 12, sy + 12]
      ];
      ctx.fillStyle = '#f2aa6b';
      dots.forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
      });

      ctx.textAlign = 'left';
      ctx.fillStyle = '#f7f4eb';
      ctx.fillText('Max distance in 1×1:', sx + s + 24, sy + 36);
      ctx.fillStyle = '#ff7675';
      ctx.fillText('√(1² + 1²) = √2 ≈ 1.414m', sx + s + 24, sy + 62);
      ctx.fillStyle = '#55efc4';
      ctx.fillText('Cannot be strictly > √2!', sx + s + 24, sy + 90);

    } else if (drawType === 'degrees_5') {
      ctx.fillStyle = '#a3d4f7';
      ctx.fillText('POSSIBLE FRIEND COUNTS FOR 5 BIRDS: {0, 1, 2, 3, 4}', w / 2, 22);
      const vals = [0, 1, 2, 3, 4];
      const bw = 56;
      const gap = 18;
      const startX = (w - (bw * 5 + gap * 4)) / 2;
      const y = h / 2 - 24;

      vals.forEach((v, i) => {
        const bx = startX + i * (bw + gap);
        ctx.strokeStyle = (v === 0 || v === 4) ? '#ff7675' : '#f7f4eb';
        ctx.strokeRect(bx, y, bw, 46);
        ctx.fillStyle = (v === 0 || v === 4) ? '#ff7675' : '#f7f4eb';
        ctx.fillText(`${v}`, bx + bw / 2, y + 28);
      });

      // Arc showing 0 and 4 cannot coexist
      ctx.strokeStyle = '#ff7675';
      ctx.beginPath();
      ctx.moveTo(startX + bw / 2, y + 52);
      ctx.quadraticCurveTo(w / 2, y + 92, startX + 4 * (bw + gap) + bw / 2, y + 52);
      ctx.stroke();
      ctx.fillStyle = '#f2aa6b';
      ctx.fillText('✗ 0 & 4 CANNOT COEXIST → ONLY 4 HOLES FOR 5 BIRDS!', w / 2, h - 10);

    } else if (drawType === 'ramsey_6') {
      ctx.fillStyle = '#a3d4f7';
      ctx.fillText('RAMSEY R(3,3) = 6: MONOCHROMATIC TRIANGLE INEVITABLE', w / 2, 20);
      const cx = w / 2 - 90;
      const cy = h / 2 + 12;
      const r = Math.min(54, h / 2 - 24);
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }

      // 3 blue wires from node 0 to nodes 1, 2, 3
      ctx.strokeStyle = '#54a0ff';
      ctx.lineWidth = 3;
      [1, 2, 3].forEach(idx => {
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[idx][0], pts[idx][1]); ctx.stroke();
      });
      // Red triangle among 1, 2, 3
      ctx.strokeStyle = '#ff6b6b';
      ctx.setLineDash([4, 3]);
      [[1, 2], [2, 3], [1, 3]].forEach(([a, b]) => {
        ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke();
      });
      ctx.setLineDash([]);

      pts.forEach(([px, py], i) => {
        ctx.fillStyle = i === 0 ? '#f5d176' : '#f7f4eb';
        ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      });

      ctx.textAlign = 'left';
      ctx.fillStyle = '#f7f4eb';
      ctx.fillText('1 bird has 5 wires:', cx + r + 26, cy - 26);
      ctx.fillStyle = '#54a0ff';
      ctx.fillText('≥ 3 match (say Blue to B,C,D)', cx + r + 26, cy - 4);
      ctx.fillStyle = '#f2aa6b';
      ctx.fillText('• Any Blue among B,C,D → Blue Δ', cx + r + 26, cy + 18);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillText('• None Blue → B,C,D form Red Δ!', cx + r + 26, cy + 40);
    }
  }

  return {
    initProp,
    setUnlocked,
    setHasCaps,
    validateSolution,
    tick,
    showChalkProof,
    spawnParticles
  };
})();
