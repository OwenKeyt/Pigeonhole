/* PIGEON, PLEASE! — Hand-Crafted Canvas Vector Illustrations & Animation Assets */

const Assets = (() => {
  let boilFrame = 0;
  setInterval(() => {
    boilFrame = (boilFrame + 1) % 2;
  }, 350);

  function getJitter(scale = 1) {
    if (boilFrame === 0) return 0;
    return (Math.sin(Date.now() * 0.05) * 0.6 + 0.2) * scale;
  }

  function drawPigeon(ctx, x, y, options = {}) {
    const r = options.radius || 18;
    const isFlapping = options.isFlapping || false;
    const isSquished = options.isSquished || false;
    const isBlinking = options.isBlinking || (Math.sin(Date.now() * 0.001) > 0.96);
    const hasHat = options.hasHat || false;
    const angle = options.angle || 0;
    const colorBody = options.color || '#a4b0be';
    const colorWing = options.wingColor || '#747d8c';

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const jit = getJitter(0.7);
    const squishY = isSquished ? 1.25 : 1.0;
    const squishX = isSquished ? 0.8 : 1.0;

    // Soft drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, r - 2 + jit, r * 0.9 * squishX, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Little orange feet
    ctx.fillStyle = '#ff7f50';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2b211c';
    for (let footX of [-6, 6]) {
      ctx.beginPath();
      ctx.moveTo(footX, r - 3);
      ctx.lineTo(footX - 2, r + 2 + jit);
      ctx.lineTo(footX + 2, r + 2 + jit);
      ctx.stroke();
    }

    // Chubby Body
    ctx.fillStyle = colorBody;
    ctx.strokeStyle = '#2b211c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * squishX, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ruffled breast feathers
    ctx.fillStyle = '#f1f2f6';
    ctx.beginPath();
    ctx.ellipse(-2, 3, r * 0.5 * squishX, r * 0.4 * squishY, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#2b211c';
    if (isBlinking) {
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(12, -3);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(8, -4, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(9, -5, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny orange beak
    ctx.fillStyle = '#ff9f43';
    ctx.strokeStyle = '#2b211c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(11, -1);
    ctx.lineTo(16, -1 + jit);
    ctx.lineTo(12, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wings (Flapping or normal)
    ctx.fillStyle = colorWing;
    ctx.strokeStyle = '#2b211c';
    ctx.lineWidth = 2;

    ctx.save();
    if (isFlapping) {
      const flapAngle = Math.sin(Date.now() * 0.04) * 0.6 - 0.3;
      ctx.rotate(flapAngle);
      ctx.beginPath();
      ctx.ellipse(-8, -2, r * 0.5, r * 0.7, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, 2); ctx.lineTo(-18, -4);
      ctx.moveTo(-10, 5); ctx.lineTo(-16, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(-6, 2, r * 0.55, r * 0.4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Tiny Mailman Cap upgrade
    if (hasHat) {
      ctx.fillStyle = '#2e86de';
      ctx.strokeStyle = '#2b211c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -r + 2);
      ctx.lineTo(10, -r + 1);
      ctx.lineTo(6, -r - 5);
      ctx.lineTo(-4, -r - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1b2a47';
      ctx.beginPath();
      ctx.moveTo(6, -r + 1);
      ctx.lineTo(13, -r + 3);
      ctx.lineTo(9, -r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.arc(2, -r - 1, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCustomer(ctx, id, patienceState) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    const jit = getJitter(0.8);

    ctx.save();
    ctx.translate(w / 2, h - 10);

    if (patienceState === 'impatient') {
      ctx.translate(0, Math.sin(Date.now() * 0.015) * 3);
    } else if (patienceState === 'tapping') {
      ctx.translate(0, Math.sin(Date.now() * 0.008) * 1.5);
    }

    ctx.strokeStyle = '#2b211c';
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(-70, 10);
    ctx.bezierCurveTo(-65, -45, -35, -55, 0, -55);
    ctx.bezierCurveTo(35, -55, 65, -45, 70, 10);
    ctx.closePath();

    if (id === 'bea') ctx.fillStyle = '#a55eea';
    else if (id === 'pompous') ctx.fillStyle = '#eb3b5a';
    else if (id === 'poet') ctx.fillStyle = '#4b6584';
    else if (id === 'tailor') ctx.fillStyle = '#20bf6b';
    else if (id === 'gambler') ctx.fillStyle = '#2d3436';
    else if (id === 'auditor') ctx.fillStyle = '#3867d6';
    else if (id === 'baker') ctx.fillStyle = '#f7b731';
    else if (id === 'architect') ctx.fillStyle = '#45aaf2';
    else if (id === 'mobboss') ctx.fillStyle = '#4b5563';
    else if (id === 'gossip') ctx.fillStyle = '#fd9644';
    else if (id === 'socialite') ctx.fillStyle = '#fa8231';
    else if (id === 'postmaster') ctx.fillStyle = '#0652dd';
    else ctx.fillStyle = '#888';

    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f3a683';
    ctx.beginPath();
    ctx.moveTo(-15, -52);
    ctx.lineTo(15, -52);
    ctx.lineTo(12, -45);
    ctx.lineTo(-12, -45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -78 + jit, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (id === 'bea') {
      ctx.fillStyle = '#dcdde1';
      ctx.beginPath();
      ctx.arc(0, -108 + jit, 12, 0, Math.PI * 2);
      ctx.arc(-16, -92 + jit, 10, 0, Math.PI * 2);
      ctx.arc(16, -92 + jit, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#d6a347';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-10, -78 + jit, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(10, -78 + jit, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -78 + jit); ctx.lineTo(4, -78 + jit); ctx.stroke();
    } else if (id === 'pompous') {
      ctx.fillStyle = '#1e272e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-25, -100 + jit);
      ctx.lineTo(25, -100 + jit);
      ctx.lineTo(18, -135 + jit);
      ctx.lineTo(-18, -135 + jit);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#d6a347';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-9, -78 + jit, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-3, -78 + jit); ctx.lineTo(-15, -60); ctx.stroke();
      ctx.fillStyle = '#2c3e50';
      ctx.beginPath();
      ctx.moveTo(-16, -68 + jit);
      ctx.quadraticCurveTo(0, -74 + jit, 16, -68 + jit);
      ctx.quadraticCurveTo(0, -60 + jit, -16, -68 + jit);
      ctx.fill();
      ctx.stroke();
    } else if (id === 'poet') {
      ctx.fillStyle = '#2c3e50';
      ctx.beginPath();
      ctx.ellipse(0, -104 + jit, 24, 10, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, -114 + jit); ctx.lineTo(2, -118 + jit); ctx.stroke();
    } else if (id === 'tailor') {
      ctx.fillStyle = '#ffeaa7';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#b7791f';
      ctx.beginPath();
      ctx.moveTo(-35, -45); ctx.bezierCurveTo(-25, 0, -15, 10, -10, 10);
      ctx.moveTo(35, -45); ctx.bezierCurveTo(25, 0, 15, 10, 10, 10);
      ctx.stroke();
    } else if (id === 'gambler') {
      ctx.fillStyle = '#2c3e50';
      ctx.beginPath();
      ctx.ellipse(0, -102 + jit, 26, 8, 0.1, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-16, -102 + jit); ctx.lineTo(16, -104 + jit);
      ctx.lineTo(12, -118 + jit); ctx.lineTo(-12, -116 + jit);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (id === 'auditor') {
      ctx.fillStyle = '#f1f2f6';
      ctx.beginPath();
      ctx.arc(-22, -85 + jit, 10, 0, Math.PI * 2);
      ctx.arc(22, -85 + jit, 10, 0, Math.PI * 2);
      ctx.arc(-20, -98 + jit, 11, 0, Math.PI * 2);
      ctx.arc(20, -98 + jit, 11, 0, Math.PI * 2);
      ctx.arc(0, -104 + jit, 14, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (id === 'baker') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-12, -112 + jit, 14, 0, Math.PI * 2);
      ctx.arc(12, -112 + jit, 14, 0, Math.PI * 2);
      ctx.arc(0, -122 + jit, 16, 0, Math.PI * 2);
      ctx.arc(0, -100 + jit, 16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (id === 'architect') {
      ctx.strokeStyle = '#d6a347';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(22, -85 + jit); ctx.lineTo(34, -92 + jit); ctx.stroke();
    } else if (id === 'mobboss') {
      ctx.fillStyle = '#1e272e';
      ctx.beginPath();
      ctx.ellipse(0, -102 + jit, 28, 8, -0.05, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-16, -102 + jit); ctx.lineTo(16, -102 + jit);
      ctx.lineTo(13, -118 + jit); ctx.lineTo(-13, -118 + jit);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2f3640';
      ctx.beginPath();
      ctx.ellipse(-8, -78 + jit, 6, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(8, -78 + jit, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'gossip') {
      ctx.fillStyle = '#485460';
      ctx.beginPath();
      ctx.ellipse(0, -102 + jit, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-15, -102 + jit); ctx.lineTo(15, -102 + jit);
      ctx.lineTo(11, -118 + jit); ctx.lineTo(-11, -118 + jit);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (id === 'socialite') {
      ctx.fillStyle = '#9b59b6';
      ctx.beginPath();
      ctx.ellipse(0, -104 + jit, 32, 9, -0.1, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff7675';
      ctx.beginPath();
      ctx.ellipse(14, -120 + jit, 6, 18, 0.4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (id === 'postmaster') {
      ctx.fillStyle = '#0652dd';
      ctx.beginPath();
      ctx.moveTo(-22, -100 + jit); ctx.lineTo(22, -100 + jit);
      ctx.lineTo(15, -116 + jit); ctx.lineTo(-15, -116 + jit);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d6a347';
      ctx.beginPath(); ctx.moveTo(-20, -100 + jit); ctx.lineTo(20, -100 + jit); ctx.stroke();
    }

    ctx.fillStyle = '#2b211c';
    if (patienceState === 'impatient') {
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-12, -81 + jit); ctx.lineTo(-4, -77 + jit); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -81 + jit); ctx.lineTo(4, -77 + jit); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -62 + jit, 6, Math.PI, 0); ctx.stroke();
    } else if (patienceState === 'tapping') {
      ctx.beginPath(); ctx.arc(-8, -78 + jit, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, -78 + jit, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-6, -66 + jit); ctx.lineTo(6, -66 + jit); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-8, -78 + jit, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, -78 + jit, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -68 + jit, 5, 0, Math.PI); ctx.stroke();
    }

    ctx.restore();
  }

  function drawOwlPostmaster(ctx) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const jit = getJitter(0.5);

    ctx.save();
    ctx.translate(35, 35);

    ctx.fillStyle = '#784212';
    ctx.strokeStyle = '#2b211c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 4, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#512e0e';
    ctx.beginPath();
    ctx.moveTo(-18, -12 + jit); ctx.lineTo(-24, -26 + jit); ctx.lineTo(-6, -18 + jit);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18, -12 + jit); ctx.lineTo(24, -26 + jit); ctx.lineTo(6, -18 + jit);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#f5e9cc';
    ctx.beginPath();
    ctx.ellipse(-10, -2 + jit, 11, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -2 + jit, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#38220f';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-18, -10 + jit); ctx.lineTo(-2, -5 + jit); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -10 + jit); ctx.lineTo(2, -5 + jit); ctx.stroke();

    ctx.fillStyle = '#f1c40f';
    ctx.beginPath(); ctx.arc(-9, -2 + jit, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(9, -2 + jit, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.arc(-9, -2 + jit, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -2 + jit, 3, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#d6a347';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(9, -2 + jit, 7.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16.5, -2 + jit); ctx.lineTo(24, 12); ctx.stroke();

    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.moveTo(0, -1 + jit);
    ctx.lineTo(4, 7 + jit);
    ctx.lineTo(-4, 7 + jit);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0652dd';
    ctx.strokeStyle = '#2b211c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -20 + jit); ctx.lineTo(10, -20 + jit);
    ctx.lineTo(8, -28 + jit); ctx.lineTo(-8, -28 + jit);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d6a347';
    ctx.beginPath(); ctx.moveTo(-10, -20 + jit); ctx.lineTo(10, -20 + jit); ctx.stroke();

    ctx.restore();
  }

  function drawCoinsInJar(canvas, amount) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const w = canvas.width;
    const h = canvas.height;

    const numCoins = Math.min(35, Math.floor(amount / 2));
    ctx.fillStyle = '#f1c40f';
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 1;

    const seed = 42;
    function rand(i) {
      let x = Math.sin(seed + i * 23.45) * 999;
      return x - Math.floor(x);
    }

    for (let i = 0; i < numCoins; i++) {
      const cx = 15 + rand(i) * (w - 30);
      const cy = h - 12 - rand(i + 1) * 35;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 6, 3, rand(i + 2) * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawCat(canvas, isPetted = false) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const jit = getJitter(0.6);
    ctx.save();
    ctx.translate(50, 50);

    const tailAngle = Math.sin(Date.now() * (isPetted ? 0.02 : 0.005)) * 0.25;
    ctx.save();
    ctx.translate(28, 10);
    ctx.rotate(tailAngle);
    ctx.fillStyle = '#d35400';
    ctx.strokeStyle = '#2b211c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.bezierCurveTo(0, 0, 15, -15, 12, -28);
    ctx.bezierCurveTo(8, -28, 8, -15, 0, 0);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#f5f6fa';
    ctx.strokeStyle = '#2b211c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 10, 32, 20, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#d35400';
    ctx.beginPath();
    ctx.ellipse(-15, 0, 12, 10, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f3640';
    ctx.beginPath();
    ctx.ellipse(10, 5, 14, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5f6fa';
    ctx.beginPath();
    ctx.arc(-22, -2 + jit, 14, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#d35400';
    ctx.beginPath();
    ctx.moveTo(-32, -10 + jit); ctx.lineTo(-34, -24 + jit); ctx.lineTo(-24, -14 + jit);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#2f3640';
    ctx.beginPath();
    ctx.moveTo(-18, -14 + jit); ctx.lineTo(-14, -25 + jit); ctx.lineTo(-10, -12 + jit);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#2b211c';
    if (isPetted) {
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-26, -3 + jit, 3, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(-18, -3 + jit, 3, Math.PI, 0); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-25, -2 + jit, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-17, -2 + jit, 2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#ff7675';
    ctx.beginPath(); ctx.arc(-21, 2 + jit, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b211c'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-28, 4 + jit); ctx.lineTo(-36, 6 + jit); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-28, 6 + jit); ctx.lineTo(-35, 9 + jit); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-15, 4 + jit); ctx.lineTo(-7, 6 + jit); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-15, 6 + jit); ctx.lineTo(-8, 9 + jit); ctx.stroke();

    ctx.restore();
  }

  return {
    drawPigeon,
    drawCustomer,
    drawOwlPostmaster,
    drawCoinsInJar,
    drawCat
  };
})();
