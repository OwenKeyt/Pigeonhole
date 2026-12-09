/* PIGEON, PLEASE! — Main Game State, Stamps, Citations & Progression Loop */

(() => {
  const MAX_CITATIONS = 3;
  const PATIENCE_DURATION_SEC = 90;

  const state = {
    currentDay: 1,
    currentClientIndex: 0, // 0..2 within current day
    coins: 0,
    citations: 0,
    totalCitations: 0,
    completedDays: new Set(),
    upgrades: {
      caps: false,
      cat: false,
      coffee: false,
      cushion: false
    },
    phase: 'DECISION', // 'DECISION' | 'WORKING' | 'VIOLATION' | 'PROOF' | 'TRANSITION' | 'MODAL'
    wasRefunded: false,
    selectedRuleId: null,
    selectedProofId: null,
    patience: 100, // 0..100
    patienceState: 'calm', // 'calm' | 'tapping' | 'impatient'
    catPetUntil: 0,
    draggedStampType: null
  };

  let patienceTimer = null;
  let rafId = null;

  // ==========================================
  // HELPERS
  // ==========================================
  function getDayCustomers(day) {
    return CustomersData.filter(c => c.day === day);
  }

  function getActiveCustomer() {
    const list = getDayCustomers(state.currentDay);
    return list[state.currentClientIndex] || null;
  }

  function shakeDesk() {
    const container = document.getElementById('game-container');
    if (!container) return;
    container.classList.remove('desk-shake');
    void container.offsetWidth;
    container.classList.add('desk-shake');
    setTimeout(() => container.classList.remove('desk-shake'), 280);
  }

  function updateCoinUI() {
    const txt = `${state.coins}¢`;
    document.getElementById('global-coins').textContent = txt;
    document.getElementById('tip-amount').textContent = txt;
    document.getElementById('shop-coins-display').textContent = txt;
    const jarCanvas = document.getElementById('jar-canvas');
    if (jarCanvas) Assets.drawCoinsInJar(jarCanvas, state.coins);
    refreshShopButtons();
  }

  function updateCitationRackUI() {
    for (let i = 1; i <= MAX_CITATIONS; i++) {
      const tag = document.getElementById(`cite-${i}`);
      if (tag) tag.classList.toggle('active', i <= state.citations);
    }
  }

  function updateDayButtonsUI() {
    document.querySelectorAll('.day-btn').forEach(btn => {
      const d = parseInt(btn.dataset.day, 10);
      btn.classList.toggle('active', d === state.currentDay);
      btn.classList.toggle('completed', state.completedDays.has(d));
    });
  }

  function setSpeech(text) {
    const el = document.getElementById('speech-text');
    if (el) el.textContent = text;
  }

  function setPropStatus(label, colorBg = '#b82e2e') {
    const el = document.getElementById('prop-status');
    if (!el) return;
    el.textContent = label;
    el.style.background = colorBg;
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // ==========================================
  // PATIENCE METER
  // ==========================================
  function startPatienceTimer() {
    stopPatienceTimer();
    state.patience = 100;
    renderPatience();

    patienceTimer = setInterval(() => {
      if (state.phase === 'MODAL' || state.phase === 'PROOF' || state.phase === 'TRANSITION') {
        return;
      }
      state.patience = Math.max(8, state.patience - (100 / PATIENCE_DURATION_SEC));
      renderPatience();
    }, 1000);
  }

  function stopPatienceTimer() {
    if (patienceTimer) {
      clearInterval(patienceTimer);
      patienceTimer = null;
    }
  }

  function renderPatience() {
    const meter = document.getElementById('patience-meter');
    const fill = document.getElementById('patience-fill');
    const label = meter ? meter.querySelector('.patience-label') : null;
    if (!meter || !fill || !label) return;

    fill.style.width = `${Math.round(state.patience)}%`;
    meter.classList.remove('calm', 'tapping', 'impatient');

    if (state.patience >= 60) {
      state.patienceState = 'calm';
      meter.classList.add('calm');
      fill.style.backgroundColor = '#55efc4';
      label.textContent = 'PATIENCE: CALM';
    } else if (state.patience >= 30) {
      state.patienceState = 'tapping';
      meter.classList.add('tapping');
      fill.style.backgroundColor = '#ffeaa7';
      label.textContent = 'PATIENCE: TAPPING FOOT';
    } else {
      state.patienceState = 'impatient';
      meter.classList.add('impatient');
      fill.style.backgroundColor = '#ff7675';
      label.textContent = 'PATIENCE: IMPATIENT!';
    }
  }

  function calculateTip() {
    if (state.wasRefunded) return 5;
    if (state.patienceState === 'calm') return 20;
    if (state.patienceState === 'tapping') return 15;
    return 10;
  }

  // ==========================================
  // LOADING DAYS & CUSTOMERS
  // ==========================================
  function loadDay(day) {
    state.currentDay = day;
    state.currentClientIndex = 0;
    state.citations = 0;
    document.getElementById('pneumatic-container').innerHTML = '';
    updateCitationRackUI();
    updateDayButtonsUI();
    loadCustomer();
  }

  function loadCustomer() {
    const customer = getActiveCustomer();
    if (!customer) return;

    state.phase = 'DECISION';
    state.wasRefunded = false;
    state.selectedRuleId = null;
    state.selectedProofId = null;

    // Order slip UI
    document.getElementById('slip-day-num').textContent = String(customer.day);
    document.getElementById('slip-client-num').textContent = `${customer.clientIndex}/3`;
    document.getElementById('slip-client-name').textContent = customer.name;
    document.getElementById('slip-req-text').textContent = customer.reqText;
    // Avoid spoiling solvability before decision
    document.getElementById('slip-math-hint').textContent =
      '"Deduce feasibility with the Pigeonhole Principle before stamping!"';
    document.getElementById('slip-ink-mark').innerHTML = '';

    // Dialogue
    setSpeech(`"${customer.dialogue}"`);

    // Hide drawers & overlays
    document.getElementById('violation-drawer').classList.add('hidden');
    document.getElementById('refund-pull-tab').classList.add('hidden');
    document.getElementById('chalk-proof-overlay').classList.add('hidden');

    // Lock desk prop
    document.getElementById('padlock-overlay').classList.remove('hidden');
    setPropStatus('PADLOCKED', '#b82e2e');

    // Initialize prop for this customer
    DeskProps.initProp(customer.day, customer, state.upgrades, () => {
      if (state.phase === 'WORKING') {
        const res = DeskProps.validateSolution();
        if (res.valid) {
          setPropStatus('READY TO DISPATCH!', '#246b45');
        } else {
          setPropStatus('UNLOCKED', '#a17628');
        }
      }
    });

    AudioEngine.playPaper();
    startPatienceTimer();
  }

  // ==========================================
  // STAMPING MECHANICS
  // ==========================================
  function renderInkStamp(type) {
    const markLayer = document.getElementById('slip-ink-mark');
    const target = document.getElementById('slip-stamp-target');
    const slip = document.getElementById('order-slip');
    if (!markLayer || !target || !slip) return;

    markLayer.innerHTML = '';
    const stamp = document.createElement('div');
    stamp.className = `ink-stamp-rendered ${type === 'ACCEPT' ? 'accept' : 'deny'}`;
    stamp.textContent = type === 'ACCEPT' ? 'ACCEPTED' : 'DENIED';

    // Position over the stamp target box
    const topPos = target.offsetTop + 6;
    const leftPos = target.offsetLeft + target.offsetWidth / 2 - 82;
    stamp.style.top = `${topPos}px`;
    stamp.style.left = `${leftPos}px`;
    markLayer.appendChild(stamp);

    if (state.upgrades.cushion) {
      DeskProps.spawnParticles(target.getBoundingClientRect(), 'coin', 6);
    }
  }

  function handleStamp(type) {
    if (state.phase !== 'DECISION') return;
    const customer = getActiveCustomer();
    if (!customer) return;

    AudioEngine.playStamp();
    shakeDesk();
    renderInkStamp(type);

    if (type === 'ACCEPT') {
      state.phase = 'WORKING';
      AudioEngine.playLock();
      document.getElementById('padlock-overlay').classList.add('hidden');
      document.getElementById('refund-pull-tab').classList.remove('hidden');
      DeskProps.setUnlocked(true);
      setPropStatus('UNLOCKED', '#a17628');

      if (customer.day === 2) {
        setSpeech(`"Splendid! Have your apprentice draw from the Blind Mailbag now!"`);
      } else {
        setSpeech(`"Wonderful! Arrange it on your desk and ring the Dispatch Bell when ready."`);
      }
      return;
    }

    // Stamped DENY
    if (customer.reqType === 'ACCEPT') {
      // Wrongly denied a solvable order!
      issuePneumaticCitation(
        'FALSE REFUSAL! This customer’s order IS mathematically solvable. Re-evaluate and ACCEPT it!'
      );
      setSpeech(`"Excuse me?! My order is completely possible! Check your math!"`);
      // Clear stamp shortly so they can re-stamp ACCEPT (if not demoted)
      setTimeout(() => {
        if (state.citations < MAX_CITATIONS && state.phase === 'DECISION') {
          document.getElementById('slip-ink-mark').innerHTML = '';
        }
      }, 900);
      return;
    }

    // Correctly identified an impossible order -> open Violation Ticket Drawer
    openViolationDrawer(customer);
  }

  // ==========================================
  // VIOLATION TICKET DRAWER
  // ==========================================
  function openViolationDrawer(customer) {
    state.phase = 'VIOLATION';
    state.selectedRuleId = null;
    state.selectedProofId = null;

    const rulesBox = document.getElementById('violation-rules');
    const proofsBox = document.getElementById('violation-proofs');
    rulesBox.innerHTML = '';
    proofsBox.innerHTML = '';

    shuffleArray(customer.violationOptions).forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'badge-btn';
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
        AudioEngine.playPaper();
        rulesBox.querySelectorAll('.badge-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.selectedRuleId = opt.id;
      });
      rulesBox.appendChild(btn);
    });

    shuffleArray(customer.proofOptions).forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'badge-btn';
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
        AudioEngine.playPaper();
        proofsBox.querySelectorAll('.badge-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.selectedProofId = opt.id;
      });
      proofsBox.appendChild(btn);
    });

    document.getElementById('violation-drawer').classList.remove('hidden');
    setSpeech(`"What?! On what mathematical grounds are you refusing my dispatch?!"`);
  }

  function submitViolationTicket() {
    if (state.phase !== 'VIOLATION') return;
    const customer = getActiveCustomer();
    if (!customer) return;

    if (!state.selectedRuleId || !state.selectedProofId) {
      AudioEngine.playBonk();
      shakeDesk();
      setSpeech(`"You haven't even filled out BOTH sections of the violation ticket!"`);
      return;
    }

    const ruleOk = customer.violationOptions.some(o => o.id === state.selectedRuleId && o.correct);
    const proofOk = customer.proofOptions.some(o => o.id === state.selectedProofId && o.correct);

    if (!ruleOk || !proofOk) {
      issuePneumaticCitation(
        !ruleOk && !proofOk
          ? 'FAULTY TICKET! Both the violation rule and proof reason are incorrect.'
          : !ruleOk
            ? 'WRONG VIOLATION RULE! Check which Pigeonhole principle was broken.'
            : 'WEAK PROOF REASON! Cite the exact mathematical contradiction.'
      );
      return;
    }

    // Correct refusal & proof!
    document.getElementById('violation-drawer').classList.add('hidden');
    document.getElementById('slip-math-hint').textContent = customer.mathHint;

    const tip = calculateTip();
    awardTips(tip);
    AudioEngine.playBell();
    setSpeech(`"Blast! Foiled by the Pigeonhole Principle! Fine, take this ${tip}¢ for your expertise..."`);

    state.phase = 'PROOF';
    DeskProps.showChalkProof(customer, () => {
      advanceCustomer();
    });
  }

  // ==========================================
  // DISPATCH BELL & EMERGENCY REFUND
  // ==========================================
  function handleDispatchBell() {
    AudioEngine.playBell();
    if (state.phase !== 'WORKING') return;

    const customer = getActiveCustomer();
    if (!customer) return;

    const result = DeskProps.validateSolution();

    if (customer.reqType === 'DENIED') {
      issuePneumaticCitation(
        'IMPOSSIBLE DISPATCH! You accepted an impossible order — pull the EMERGENCY REFUND tab to abort!'
      );
      setSpeech(`"Hey! You promised you could fulfill this, and it's clearly broken!"`);
      return;
    }

    if (!result.valid) {
      AudioEngine.playBonk();
      shakeDesk();
      setSpeech(`"Hold on! ${result.reason}"`);
      return;
    }

    // Valid completion of an ACCEPT order!
    state.phase = 'TRANSITION';
    document.getElementById('refund-pull-tab').classList.add('hidden');
    document.getElementById('slip-math-hint').textContent = customer.mathHint;
    setPropStatus('DISPATCHED ✓', '#246b45');

    const tip = calculateTip();
    awardTips(tip);
    setSpeech(`"Perfection! Every single requirement met! Here's a ${tip}¢ tip!"`);

    setTimeout(() => {
      advanceCustomer();
    }, 1500);
  }

  function handleEmergencyRefund() {
    if (state.phase !== 'WORKING') return;
    const customer = getActiveCustomer();
    if (!customer) return;

    if (customer.reqType === 'ACCEPT') {
      issuePneumaticCitation(
        'UNNECESSARY ABORT! This order IS solvable — don’t give up on a valid customer!'
      );
      setSpeech(`"Don't refund me! There IS a valid arrangement — keep working!"`);
      return;
    }

    // Player realized they mistakenly accepted an impossible task
    state.wasRefunded = true;
    document.getElementById('refund-pull-tab').classList.add('hidden');
    document.getElementById('padlock-overlay').classList.remove('hidden');
    DeskProps.setUnlocked(false);
    setPropStatus('REFUNDED — CITE', '#b82e2e');
    renderInkStamp('DENIED');

    issuePneumaticCitation(
      'FALSE ACCEPTANCE REFUNDED! Next time spot the impossibility before unlocking the desk.'
    );

    if (state.citations < MAX_CITATIONS) {
      openViolationDrawer(customer);
    }
  }

  // ==========================================
  // TIPS & PNEUMATIC CITATIONS
  // ==========================================
  function awardTips(amount) {
    state.coins += amount;
    AudioEngine.playCoin();
    updateCoinUI();
    const jar = document.getElementById('tip-jar');
    if (jar) DeskProps.spawnParticles(jar.getBoundingClientRect(), 'coin', 8);
  }

  function issuePneumaticCitation(reasonText) {
    state.citations++;
    state.totalCitations++;
    updateCitationRackUI();

    AudioEngine.playTube();
    setTimeout(() => AudioEngine.playCitationHiss(), 220);
    shakeDesk();

    const container = document.getElementById('pneumatic-container');
    if (container) {
      container.innerHTML = '';
      const card = document.createElement('div');
      card.className = 'pneumatic-citation';
      card.innerHTML = `
        <div class="cit-stamp">CITATION #${state.citations}</div>
        <div class="cit-reason">${reasonText}</div>
        <button class="cit-dismiss">ACKNOWLEDGE</button>
      `;
      card.addEventListener('click', () => {
        AudioEngine.playPaper();
        card.remove();
      });
      container.appendChild(card);
    }

    if (state.citations >= MAX_CITATIONS) {
      stopPatienceTimer();
      state.phase = 'MODAL';
      setTimeout(() => {
        document.getElementById('violation-drawer').classList.add('hidden');
        document.getElementById('fail-day-text').textContent = `Day ${state.currentDay}`;
        document.getElementById('game-over-modal').classList.remove('hidden');
      }, 750);
    }
  }

  // ==========================================
  // PROGRESSION, SHOP & MODALS
  // ==========================================
  function advanceCustomer() {
    const dayList = getDayCustomers(state.currentDay);
    if (state.currentClientIndex + 1 < dayList.length) {
      state.currentClientIndex++;
      loadCustomer();
      return;
    }

    // Day completed!
    stopPatienceTimer();
    state.completedDays.add(state.currentDay);
    updateDayButtonsUI();

    if (state.currentDay >= 4) {
      state.phase = 'MODAL';
      document.getElementById('victory-tips').textContent = `${state.coins}¢`;
      document.getElementById('victory-citations').textContent = `${state.totalCitations} total`;
      document.getElementById('victory-modal').classList.remove('hidden');
    } else {
      state.phase = 'MODAL';
      openShop();
    }
  }

  function openShop() {
    updateCoinUI();
    document.getElementById('shop-overlay').classList.remove('hidden');
  }

  function refreshShopButtons() {
    document.querySelectorAll('.shop-buy-btn').forEach(btn => {
      const id = btn.dataset.id;
      const cost = parseInt(btn.dataset.cost, 10);
      if (state.upgrades[id]) {
        btn.textContent = 'OWNED ✓';
        btn.classList.add('purchased');
        btn.disabled = true;
      } else {
        btn.textContent = `${cost}¢ — BUY`;
        btn.classList.remove('purchased');
        btn.disabled = state.coins < cost;
      }
    });
  }

  function applyUpgradesUI() {
    DeskProps.setHasCaps(state.upgrades.caps);
    document.getElementById('toy-cat').classList.toggle('hidden', !state.upgrades.cat);
    document.getElementById('toy-coffee').classList.toggle('hidden', !state.upgrades.coffee);
    document.getElementById('stamp-tray').classList.toggle('gilded', state.upgrades.cushion);
  }

  // ==========================================
  // RENDER LOOP (HAND-DRAWN BOIL & PROPS)
  // ==========================================
  function renderLoop() {
    const customer = getActiveCustomer();
    const custCanvas = document.getElementById('customer-canvas');
    if (custCanvas && customer) {
      Assets.drawCustomer(custCanvas.getContext('2d'), customer.id, state.patienceState);
    }

    const owlCanvas = document.getElementById('owl-canvas');
    if (owlCanvas) {
      Assets.drawOwlPostmaster(owlCanvas.getContext('2d'));
    }

    if (state.upgrades.cat) {
      const catCanvas = document.getElementById('cat-canvas');
      if (catCanvas) {
        Assets.drawCat(catCanvas, Date.now() < state.catPetUntil);
      }
    }

    DeskProps.tick();
    rafId = requestAnimationFrame(renderLoop);
  }

  // ==========================================
  // EVENT WIRING
  // ==========================================
  function bindEvents() {
    // Day selector buttons
    document.querySelectorAll('.day-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const day = parseInt(btn.dataset.day, 10);
        AudioEngine.playPaper();
        document.getElementById('shop-overlay').classList.add('hidden');
        document.getElementById('game-over-modal').classList.add('hidden');
        document.getElementById('victory-modal').classList.add('hidden');
        loadDay(day);
      });
    });

    // Mute toggle
    document.getElementById('mute-btn').addEventListener('click', () => {
      const muted = AudioEngine.toggleMute();
      document.querySelector('#mute-btn .mute-icon').textContent = muted ? '🔇' : '🔊';
    });

    // Stamps: support BOTH click and drag-and-drop onto order slip
    const stampAccept = document.getElementById('stamp-accept');
    const stampDeny = document.getElementById('stamp-deny');
    const orderSlip = document.getElementById('order-slip');

    stampAccept.addEventListener('click', () => handleStamp('ACCEPT'));
    stampDeny.addEventListener('click', () => handleStamp('DENIED'));

    stampAccept.addEventListener('dragstart', (e) => {
      state.draggedStampType = 'ACCEPT';
      if (e.dataTransfer) e.dataTransfer.setData('text/plain', 'ACCEPT');
    });
    stampDeny.addEventListener('dragstart', (e) => {
      state.draggedStampType = 'DENIED';
      if (e.dataTransfer) e.dataTransfer.setData('text/plain', 'DENIED');
    });
    stampAccept.addEventListener('dragend', () => { state.draggedStampType = null; });
    stampDeny.addEventListener('dragend', () => { state.draggedStampType = null; });

    orderSlip.addEventListener('dragover', (e) => {
      if (state.draggedStampType) {
        e.preventDefault();
        orderSlip.style.transform = 'rotate(0deg) scale(1.02)';
      }
    });
    orderSlip.addEventListener('dragleave', () => {
      orderSlip.style.transform = '';
    });
    orderSlip.addEventListener('drop', (e) => {
      e.preventDefault();
      orderSlip.style.transform = '';
      const stampType = state.draggedStampType || e.dataTransfer.getData('text/plain');
      if (stampType === 'ACCEPT' || stampType === 'DENIED') {
        handleStamp(stampType);
      }
    });

    // Violation ticket submission
    document.getElementById('btn-issue-ticket').addEventListener('click', submitViolationTicket);

    // Dispatch bell & Emergency refund
    document.getElementById('dispatch-bell').addEventListener('click', handleDispatchBell);
    document.getElementById('refund-pull-tab').addEventListener('click', handleEmergencyRefund);

    // Shop buttons
    document.querySelectorAll('.shop-buy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const cost = parseInt(btn.dataset.cost, 10);
        if (state.upgrades[id] || state.coins < cost) return;
        state.coins -= cost;
        state.upgrades[id] = true;
        AudioEngine.playCoin();
        applyUpgradesUI();
        updateCoinUI();
      });
    });

    document.getElementById('close-shop-btn').addEventListener('click', () => {
      AudioEngine.playBell();
      document.getElementById('shop-overlay').classList.add('hidden');
      loadDay(Math.min(4, state.currentDay + 1));
    });

    // Game Over retry
    document.getElementById('retry-day-btn').addEventListener('click', () => {
      AudioEngine.playPaper();
      document.getElementById('game-over-modal').classList.add('hidden');
      loadDay(state.currentDay);
    });

    // Victory replay
    document.getElementById('victory-replay-btn').addEventListener('click', () => {
      AudioEngine.playBell();
      document.getElementById('victory-modal').classList.add('hidden');
      state.completedDays.clear();
      state.totalCitations = 0;
      loadDay(1);
    });

    // Desk toy interactions
    document.getElementById('toy-cat').addEventListener('click', () => {
      state.catPetUntil = Date.now() + 2000;
      AudioEngine.playCoo();
      const catEl = document.getElementById('toy-cat');
      DeskProps.spawnParticles(catEl.getBoundingClientRect(), 'spark', 4);
    });

    document.getElementById('toy-coffee').addEventListener('click', () => {
      AudioEngine.playPaper();
      const coffeeEl = document.getElementById('toy-coffee');
      DeskProps.spawnParticles(coffeeEl.getBoundingClientRect(), 'spark', 4);
    });
  }

  // ==========================================
  // BOOTSTRAP
  // ==========================================
  window.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    applyUpgradesUI();
    updateCoinUI();
    loadDay(1);
    renderLoop();
  });
})();
