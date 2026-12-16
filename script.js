const canvas = document.querySelector("#space");
const context = canvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let stars = [];
let width = 0;
let height = 0;
let pointerX = 0;
let pointerY = 0;
let pointerActive = false;

function resizeSpace() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  const count = Math.min(190, Math.floor((width * height) / 8000));
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    z: Math.random() * 1.6 + 0.25,
    speed: Math.random() * 0.12 + 0.025,
    alpha: Math.random() * 0.65 + 0.15,
    tint: Math.random() > 0.84 ? "140, 209, 255" : "224, 234, 255",
    sparkle: Math.random() < 0.14,
    sparkleDelay: Math.random() * 9000,
    sparkleCycle: Math.random() * 6500 + 5500,
    sparkleDuration: Math.random() * 650 + 850,
    cursorAffinity: Math.random() * 0.62 + 0.06,
    cursorPhase: Math.random() * Math.PI * 2,
    cursorSpeed: Math.random() * 0.004 + 0.0045,
  }));
}

function drawSparkle(star, x, y, timestamp, cursorInfluence) {
  if (reducedMotion) return;

  const cycleTime = (timestamp + star.sparkleDelay) % star.sparkleCycle;
  const ambientProgress = cycleTime / star.sparkleDuration;
  const ambientPulse = star.sparkle && cycleTime <= star.sparkleDuration
    ? Math.sin(ambientProgress * Math.PI) ** 3
    : 0;
  const cursorWave = (Math.sin(timestamp * star.cursorSpeed + star.cursorPhase) + 1) / 2;
  const cursorPulse = cursorInfluence > star.cursorAffinity
    ? cursorInfluence * (0.32 + cursorWave ** 2 * 0.9)
    : 0;
  const pulse = Math.min(1.25, Math.max(ambientPulse, cursorPulse));

  if (pulse < 0.025) return;

  const auraRadius = (9 + star.z * 7) * pulse;
  const rayLength = (4 + star.z * 5) * pulse;
  const aura = context.createRadialGradient(x, y, 0, x, y, auraRadius);
  aura.addColorStop(0, `rgba(${star.tint}, ${0.42 * pulse})`);
  aura.addColorStop(0.35, `rgba(${star.tint}, ${0.16 * pulse})`);
  aura.addColorStop(1, `rgba(${star.tint}, 0)`);

  context.save();
  context.globalCompositeOperation = "lighter";
  context.fillStyle = aura;
  context.beginPath();
  context.arc(x, y, auraRadius, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = `rgba(${star.tint}, ${0.72 * pulse})`;
  context.lineWidth = Math.max(0.45, star.z * 0.45);
  context.beginPath();
  context.moveTo(x - rayLength, y);
  context.lineTo(x + rayLength, y);
  context.moveTo(x, y - rayLength);
  context.lineTo(x, y + rayLength);
  context.stroke();
  context.restore();
}

function drawSpace(timestamp = 0) {
  context.clearRect(0, 0, width, height);
  const cursorRadius = Math.min(230, Math.max(155, width * 0.16));
  for (const star of stars) {
    if (!reducedMotion) {
      star.y += star.speed * star.z;
      if (star.y > height + 2) { star.y = -2; star.x = Math.random() * width; }
    }
    const shiftX = (pointerX - width / 2) * 0.002 * star.z;
    const shiftY = (pointerY - height / 2) * 0.002 * star.z;
    const starX = star.x + shiftX;
    const starY = star.y + shiftY;
    const cursorDistance = pointerActive ? Math.hypot(starX - pointerX, starY - pointerY) : cursorRadius;
    const cursorInfluence = pointerActive ? Math.max(0, 1 - cursorDistance / cursorRadius) : 0;
    drawSparkle(star, starX, starY, timestamp, cursorInfluence);
    context.beginPath();
    context.arc(starX, starY, star.z, 0, Math.PI * 2);
    context.fillStyle = `rgba(${star.tint}, ${star.alpha})`;
    context.fill();
  }
  if (!reducedMotion) requestAnimationFrame(drawSpace);
}

window.addEventListener("resize", resizeSpace);
window.addEventListener("pointermove", (event) => {
  pointerX = event.clientX;
  pointerY = event.clientY;
  pointerActive = true;
});
document.documentElement.addEventListener("pointerleave", () => { pointerActive = false; });
resizeSpace();
drawSpace();

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("visible");
    observer.unobserve(entry.target);
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal:not(.visible)").forEach((element, index) => {
  element.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
  observer.observe(element);
});

const stats = document.querySelector(".stats");
const countObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  document.querySelectorAll("[data-count]").forEach((element) => {
    const target = Number(element.dataset.count);
    const decimals = Number(element.dataset.decimals || 0);
    const prefix = element.dataset.prefix || "";
    const suffix = element.dataset.suffix || "";
    const start = performance.now();
    const duration = reducedMotion ? 1 : 1200;
    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = decimals > 0
        ? (target * eased).toFixed(decimals).replace(".", ",")
        : Math.floor(target * eased);
      element.textContent = `${prefix}${current}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  countObserver.unobserve(stats);
}, { threshold: 0.45 });
countObserver.observe(stats);

const contactWidget = document.querySelector(".contact-widget");
const contactButton = document.querySelector(".ufo-button");
const contactPanel = document.querySelector("#contact-panel");

function setContactsOpen(isOpen) {
  contactWidget.classList.toggle("open", isOpen);
  contactButton.setAttribute("aria-expanded", String(isOpen));
  contactButton.setAttribute("aria-label", isOpen ? "Закрыть контакты" : "Открыть контакты");
  contactPanel.setAttribute("aria-hidden", String(!isOpen));
}

contactButton.addEventListener("click", () => {
  setContactsOpen(!contactWidget.classList.contains("open"));
});

document.addEventListener("pointerdown", (event) => {
  if (!contactWidget.contains(event.target)) setContactsOpen(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setContactsOpen(false);
    contactButton.focus();
  }
});

const qaPlanet = document.querySelector(".planet");
const planetEaster = document.querySelector("#planet-easter");
const easterCloseButton = document.querySelector(".easter-close");
const easterAudioPlayer = document.querySelector(".easter-audio-player");

function setEasterOpen(isOpen) {
  planetEaster.classList.toggle("open", isOpen);
  planetEaster.setAttribute("aria-hidden", String(!isOpen));
  document.body.classList.toggle("easter-open", isOpen);
  if (isOpen) {
    easterAudioPlayer.currentTime = 0;
    easterAudioPlayer.play().catch(() => {});
  } else {
    easterAudioPlayer.pause();
    easterAudioPlayer.currentTime = 0;
  }
  if (isOpen) easterCloseButton.focus();
  else qaPlanet.focus();
}

qaPlanet.addEventListener("click", () => setEasterOpen(true));
document.querySelectorAll("[data-easter-close]").forEach((element) => {
  element.addEventListener("click", () => setEasterOpen(false));
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && planetEaster.classList.contains("open")) {
    setEasterOpen(false);
  }
});
