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
    aCtx.beginPath(); aCtx.arc(0, 24, 3, 0, Math.PI * 2); aCtx
