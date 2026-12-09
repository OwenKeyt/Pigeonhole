/* PIGEON, PLEASE! — Interactive Desk Props Engine */

const DeskProps = (() => {
  let activeDay = 1;
  let activeCustomer = null;
  let hasMailmanCaps = false;

  let cubbyState = {
    pigeonsInCubbies: [[], [], []],
    cratePigeons: []
  };

  let mailbagState = {
    drawnItems: [],
    drawInterval: null,
    isDrawing: false,
    apprenticeFrame: 0,
    bagShake: 0
  };

  let roofState = {
    birds: [],
    crateBirdsCount: 0,
    draggingBirdIdx: -1
  };

  let wireState = {
    numPigeons: 5,
    pigeons: [],
    edges: [],
    selectedEdgeIdx: -1
  };

  let draggedPigeonData = null;

  function initProp(day, customer, upgrades = {}) {
    activeDay = day;
    activeCustomer = customer;
    hasMailmanCaps = !!upgrades.caps;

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

  // ==========================================
  // DAY 1: CUBBIES MECHANICS
  // ==========================================
  function setupCubbies() {
    const grid = document.getElementById('cubbies-grid');
    grid.innerHTML = '';
    cubbyState.pigeonsInCubbies = [[], [], []];

    const rules = activeCustomer.rules;

    for (let i = 0; i < 3; i++) {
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

      birdContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
        birdContainer.classList.add('drag-over');
      });
      birdContainer.addEventListener('dragleave', () => {
        birdContainer.classList.remove('drag-over');
      });
      birdContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        birdContainer.classList.remove('drag-over');
        if (draggedPigeonData) {
          dropPigeonInCubby(draggedPigeonData, i);
        }
      });

      grid.appendChild(slot);
    }

    const crate = document.getElementById('pigeon-crate');
    crate.innerHTML = '';
    cubbyState.cratePigeons = [];

    const totalBirds = rules.birds;
    for (let i = 0; i < totalBirds; i++) {
      const p = createPigeonElement(i);
      crate.appendChild(p);
      cubbyState.cratePigeons.push(i);
    }

    crate.addEventListener('dragover', (e) => e.preventDefault());
    crate.addEventListener('drop', (e) => {
      e.preventDefault();
      if (draggedPigeonData) {
        returnPigeonToCrate(draggedPigeonData);
      }
    });
  }

  function createPigeonElement(id) {
    const canvas = document.createElement('canvas');
    canvas.width = 44;
    canvas.height = 44;
    canvas.className = 'pigeon-sprite';
    canvas.draggable = true;
    canvas.dataset.id = id;

    const ctx = canvas.getContext('2d');
    const color = ['#a4b0be', '#747d8c', '#ced6e0', '#8293a8'][id % 4];
    const wingColor = ['#747d8c', '#57606f', '#a4b0be', '#5d6d7e'][id % 4];

    function render() {
      Assets.drawPigeon(ctx, 22, 22, {
        radius: 16,
        color,
        wingColor,
        hasHat: hasMailmanCaps,
        isFlapping: canvas.classList.contains('dragging')
      });
    }

    render();
    setInterval(render, 350);

    canvas.addEventListener('dragstart', (e) => {
      AudioEngine.playCoo();
      canvas.classList.add('dragging');
      draggedPigeonData = { id, el: canvas };
      const ghost = document.createElement('div');
      e.dataTransfer.setDragImage(ghost, 0, 0);
    });

    canvas.addEventListener('dragend', () => {
      canvas.classList.remove('dragging');
    });

    return canvas;
  }

  function dropPigeonInCubby(pData, cubbyIdx) {
    const max = activeCustomer.rules.maxPerCubby;
    const currentCount = cubbyState.pigeonsInCubbies[cubbyIdx].length;

    if (currentCount >= max) {
      AudioEngine.playBonk();
      pData.el.classList.add('bonk-shake');
      setTimeout(() => pData.el.classList.remove('bonk-shake'), 300);
      spawnFeathers(pData.el.getBoundingClientRect());
      return;
    }

    AudioEngine.playPaper();
    removeFromAll(pData.id);

    cubbyState.pigeonsInCubbies[cubbyIdx].push(pData.id);
    document.getElementById(`cubby-birds-${cubbyIdx}`).appendChild(pData.el);
    updateCubbyCapBadges();
  }

  function returnPigeonToCrate(pData) {
    removeFromAll(pData.id);
    cubbyState.cratePigeons.push(pData.id);
    document.getElementById('pigeon-crate').appendChild(pData.el);
    updateCubbyCapBadges();
  }

  function removeFromAll(id) {
    cubbyState.cratePigeons = cubbyState.cratePigeons.filter(x => x !== id);
    for (let i = 0; i < 3; i++) {
      cubbyState.pigeonsInCubbies[i] = cubbyState.pigeonsInCubbies[i].filter(x => x !== id);
    }
  }

  function updateCubbyCapBadges() {
    const max = activeCustomer.rules.maxPerCubby;
    for (let i = 0; i < 3; i++) {
      const count = cubbyState.pigeonsInCubbies[i].length;
      const cap = document.getElementById(`cubby-cap-${i}`);
      cap.textContent = `${count} / ${max}`;
      if (count > max) {
        cap.classList.add('overlimit');
      } else {
        cap.classList.remove('overlimit');
      }
    }
  }

  // ==========================================
  // DAY 2: BLIND MAILBAG MECHANICS
  // ==========================================
  function setupMailbag() {
    mailbagState.drawnItems = [];
    mailbagState.isDrawing = false;
    document.getElementById('sorting-tray').innerHTML = '';
    document.getElementById('mailbag-progress').textContent = "Ready to draw.";

    const mCanvas = document.getElementById('mailbag-canvas');
    const aCanvas = document.getElementById('apprentice-canvas');

    function drawLoop() {
      if (activeDay !== 2) return;
      const mCtx = mCanvas.getContext('2d');
      const aCtx = aCanvas.getContext('2d');

      mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
      aCtx.clearRect(0, 0, aCanvas.width, aCanvas.height);

      const shake = mailbagState.isDrawing ? Math.sin(Date.now() * 0.05) * 4 : 0;

      mCtx.save();
      mCtx.translate(mCanvas.width / 2 + shake, mCanvas.height / 2);
      mCtx.fillStyle = '#b38b6d';
      mCtx.strokeStyle = '#2b211c';
      mCtx.lineWidth = 3;
      mCtx.beginPath();
      mCtx.moveTo(-30, -50);
      mCtx.bezierCurveTo(-55, -20, -65, 40, -50, 70);
      mCtx.bezierCurveTo(-30, 85, 30, 85, 50, 70);
      mCtx.bezierCurveTo(65, 40, 55, -20, 30, -50);
      mCtx.bezierCurveTo(15, -45, -15, -45, -30, -50);
      mCtx.closePath();
      mCtx.fill(); mCtx.stroke();

      mCtx.fillStyle = '#d6a347';
      mCtx.beginPath();
      mCtx.ellipse(0, -35, 22, 6, 0, 0, Math.PI * 2);
      mCtx.fill(); mCtx.stroke();

      mCtx.fillStyle = '#852e2e';
      mCtx.font = 'bold 9px "Special Elite"';
      mCtx.fillText("BUREAU", -18, 10);
      mCtx.fillText("MAIL", -12, 22);
      mCtx.restore();

      aCtx.save();
      aCtx.translate(aCanvas.width / 2, aCanvas.height / 2 + 10);
      aCtx.fillStyle = '#f5b041';
      aCtx.strokeStyle = '#2b2
