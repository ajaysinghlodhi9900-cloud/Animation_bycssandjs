// -----------------------------------------
// MOTION LAB — Vanilla JavaScript effects
// -----------------------------------------

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 1) Reveal elements as they enter the viewport.
const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window && !prefersReducedMotion) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

// 2) Cursor glow follows the pointer. Disabled for touch/reduced-motion.
const cursorGlow = document.querySelector(".cursor-glow");
if (cursorGlow && !prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
  let pointerX = window.innerWidth / 2;
  let pointerY = window.innerHeight / 2;
  let glowX = pointerX;
  let glowY = pointerY;

  window.addEventListener("pointermove", (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
  }, { passive: true });

  const animateGlow = () => {
    glowX += (pointerX - glowX) * 0.09;
    glowY += (pointerY - glowY) * 0.09;
    cursorGlow.style.left = `${glowX}px`;
    cursorGlow.style.top = `${glowY}px`;
    requestAnimationFrame(animateGlow);
  };
  animateGlow();
}

// 3) Magnetic CTA: the button gently follows the pointer.
const magneticButton = document.querySelector(".magnetic");
if (magneticButton && !prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
  magneticButton.addEventListener("pointermove", (event) => {
    const rect = magneticButton.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    magneticButton.style.transform = `translate(${x * 0.13}px, ${y * 0.18}px)`;
  });
  magneticButton.addEventListener("pointerleave", () => {
    magneticButton.style.transform = "translate(0, 0)";
  });
}

// 4) Click-position ripple.
const rippleButton = document.querySelector("#rippleButton");
if (rippleButton) {
  rippleButton.addEventListener("click", (event) => {
    const rect = rippleButton.getBoundingClientRect();
    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.left = `${event.clientX - rect.left}px`;
    ripple.style.top = `${event.clientY - rect.top}px`;
    rippleButton.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  });
}

// 5) Subtle 3D card tilt. Reset smoothly when the pointer leaves.
const tiltCards = document.querySelectorAll(".card-tilt");
if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
  tiltCards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      const rotateY = (x - 0.5) * 8;
      const rotateX = (0.5 - y) * 8;
      card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "perspective(900px) rotateX(0) rotateY(0)";
    });
  });
}

// 6) Lightweight canvas particle field.
const canvas = document.querySelector("#particles");
const context = canvas?.getContext("2d");

if (canvas && context && !prefersReducedMotion) {
  let width = 0;
  let height = 0;
  let particles = [];
  const particleCount = Math.min(65, Math.floor(window.innerWidth / 20));
  const pointer = { x: -1000, y: -1000 };

  const resizeCanvas = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      radius: Math.random() * 1.5 + 0.5
    }));
  };

  window.addEventListener("resize", resizeCanvas, { passive: true });
  window.addEventListener("pointermove", (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }, { passive: true });
  resizeCanvas();

  const drawParticles = () => {
    context.clearRect(0, 0, width, height);

    particles.forEach((particle, index) => {
      particle.x += particle.vx;
      particle.y += particle.vy;

      if (particle.x < 0 || particle.x > width) particle.vx *= -1;
      if (particle.y < 0 || particle.y > height) particle.vy *= -1;

      const dx = pointer.x - particle.x;
      const dy = pointer.y - particle.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 110 && distance > 0) {
        particle.x -= (dx / distance) * 0.35;
        particle.y -= (dy / distance) * 0.35;
      }

      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = "rgba(151, 224, 226, 0.58)";
      context.fill();

      // Connect only nearby particles to keep the drawing inexpensive.
      for (let next = index + 1; next < particles.length; next++) {
        const other = particles[next];
        const lineDistance = Math.hypot(particle.x - other.x, particle.y - other.y);
        if (lineDistance < 105) {
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(129, 150, 205, ${0.12 * (1 - lineDistance / 105)})`;
          context.lineWidth = 0.7;
          context.stroke();
        }
      }
    });

    requestAnimationFrame(drawParticles);
  };
  drawParticles();
}

// 7) Keep the page usable if the browser tab is hidden.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    document.documentElement.dataset.paused = "true";
  } else {
    delete document.documentElement.dataset.paused;
  }
});
