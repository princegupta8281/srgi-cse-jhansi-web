/* =========================================================
   SRGI CSE Jhansi - Interactive UI, Modal & Animation Logic
   ========================================================= */

const MODAL_SESSION_KEY = "srgi_enquiry_modal_shown";
let lastFocusedElement = null;

// ---------------------------------------------------------
// Sticky Navbar Glassmorphism & Active Section Highlighting
// ---------------------------------------------------------
const navbar = document.getElementById("navbar");
const navAnchorLinks = document.querySelectorAll('.nav-links a[data-section], .drawer-nav a[data-section]');
const trackedSections = Array.from(document.querySelectorAll("section[id]"));

function updateNavbarScrollState() {
  if (!navbar) return;
  navbar.classList.toggle("scrolled", window.scrollY > 20);
}

function setActiveNavLink(sectionId) {
  navAnchorLinks.forEach((link) => {
    link.classList.toggle("active", link.dataset.section === sectionId);
  });
}

window.addEventListener("scroll", updateNavbarScrollState, { passive: true });
updateNavbarScrollState();

if ("IntersectionObserver" in window && trackedSections.length > 0) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveNavLink(entry.target.id);
        }
      });
    },
    {
      rootMargin: "-30% 0px -55% 0px",
      threshold: 0,
    }
  );

  trackedSections.forEach((sec) => sectionObserver.observe(sec));
}

// ---------------------------------------------------------
// Mobile Drawer Menu
// ---------------------------------------------------------
const menuToggle = document.getElementById("menuToggle");
const mobileDrawer = document.getElementById("mobileDrawer");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const drawerClose = document.getElementById("drawerClose");
const drawerApplyBtn = document.getElementById("drawerApplyBtn");

function openDrawer() {
  if (!mobileDrawer || !drawerBackdrop) return;
  mobileDrawer.classList.add("open");
  drawerBackdrop.classList.add("open");
  mobileDrawer.setAttribute("aria-hidden", "false");
  drawerBackdrop.setAttribute("aria-hidden", "false");
  if (menuToggle) menuToggle.setAttribute("aria-expanded", "true");
  document.body.classList.add("drawer-open");
}

function closeDrawer() {
  if (!mobileDrawer || !drawerBackdrop) return;
  mobileDrawer.classList.remove("open");
  drawerBackdrop.classList.remove("open");
  mobileDrawer.setAttribute("aria-hidden", "true");
  drawerBackdrop.setAttribute("aria-hidden", "true");
  if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
  document.body.classList.remove("drawer-open");
}

if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mobileDrawer && mobileDrawer.classList.contains("open");
    isOpen ? closeDrawer() : openDrawer();
  });
}

if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeDrawer);

if (mobileDrawer) {
  mobileDrawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeDrawer);
  });
}

if (drawerApplyBtn) {
  drawerApplyBtn.addEventListener("click", () => {
    closeDrawer();
    openModal("enquiryModal");
  });
}

// ---------------------------------------------------------
// Filterable Notices Tabs
// ---------------------------------------------------------
const tabButtons = document.querySelectorAll("#noticeTabs .tab-btn");
const noticeCards = document.querySelectorAll("#noticeList .notice-card");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const filter = btn.dataset.filter;
    noticeCards.forEach((card) => {
      const visible = filter === "all" || card.dataset.category === filter;
      card.style.display = visible ? "flex" : "none";
      if (visible) {
        card.classList.add("revealed");
      }
    });
  });
});

// ---------------------------------------------------------
// Modal Helpers (Focus, Backdrop, Escape, Scroll Lock)
// ---------------------------------------------------------
function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;

  // Close any other open modal cleanly first
  document.querySelectorAll(".modal.open").forEach((other) => {
    if (other !== modal) closeModal(other.id);
  });

  if (id === "enquiryModal") {
    const modalForm = document.getElementById("modalEnquiryForm");
    if (modalForm) {
      const successWrap = modalForm.querySelector(".form-success-state");
      if (successWrap && !successWrap.hidden) {
        resetFormView(modalForm);
      }
    }
  }

  lastFocusedElement = document.activeElement;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");

  const focusTarget = modal.querySelector("input, select, button.modal-close");
  if (focusTarget) {
    setTimeout(() => focusTarget.focus({ preventScroll: true }), 120);
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");

  if (!document.querySelector(".modal.open")) {
    document.body.classList.remove("modal-open");
  }

  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
    lastFocusedElement.focus({ preventScroll: true });
    lastFocusedElement = null;
  }
}

function selectCourseAndApply(courseName) {
  syncFieldValue("course", courseName);
  resetFormView(document.getElementById("modalEnquiryForm"));
  openModal("enquiryModal");
}

// Close modal on backdrop click
document.querySelectorAll(".modal").forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeModal(modal.id);
    }
  });
});

// Escape key closes open modal or mobile drawer
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const openModalEl = document.querySelector(".modal.open");
  if (openModalEl) {
    closeModal(openModalEl.id);
    return;
  }
  if (mobileDrawer && mobileDrawer.classList.contains("open")) {
    closeDrawer();
  }
});

// Auto-open Admissions Enquiry Modal once per session after 500ms
window.addEventListener("DOMContentLoaded", () => {
  let alreadyShown = false;
  try {
    alreadyShown = sessionStorage.getItem(MODAL_SESSION_KEY) === "true";
  } catch {
    alreadyShown = false;
  }

  if (!alreadyShown) {
    setTimeout(() => {
      if (!document.querySelector(".modal.open")) {
        openModal("enquiryModal");
      }
      try {
        sessionStorage.setItem(MODAL_SESSION_KEY, "true");
      } catch {
        // Ignore storage restrictions
      }
    }, 500);
  }
});

// ---------------------------------------------------------
// Synced Enquiry Forms & Instant Inline Success State
// ---------------------------------------------------------
const syncedInputs = document.querySelectorAll(".enquiry-form [data-sync]");

function syncFieldValue(key, value, sourceEl = null) {
  syncedInputs.forEach((el) => {
    if (el.dataset.sync === key && el !== sourceEl) {
      el.value = value;
      el.classList.remove("input-invalid");
    }
  });
}

syncedInputs.forEach((field) => {
  const eventName = field.tagName === "SELECT" ? "change" : "input";
  field.addEventListener(eventName, () => {
    if (field.dataset.sync === "phone") {
      field.value = field.value.replace(/\D/g, "").slice(0, 10);
    }
    field.classList.remove("input-invalid");
    const form = field.closest("form");
    const errorEl = form ? form.querySelector(".form-error") : null;
    if (errorEl) errorEl.textContent = "";
    syncFieldValue(field.dataset.sync, field.value, field);
  });
});

function validateEnquiryForm(form) {
  const nameInput = form.querySelector('[data-sync="name"]');
  const phoneInput = form.querySelector('[data-sync="phone"]');
  const emailInput = form.querySelector('[data-sync="email"]');
  const courseSelect = form.querySelector('[data-sync="course"]');
  const errorEl = form.querySelector(".form-error");

  const clearErrors = () => {
    [nameInput, phoneInput, emailInput, courseSelect].forEach((el) => {
      if (el) el.classList.remove("input-invalid");
    });
    if (errorEl) errorEl.textContent = "";
  };

  clearErrors();

  const name = nameInput ? nameInput.value.trim() : "";
  const phone = phoneInput ? phoneInput.value.trim() : "";
  const email = emailInput ? emailInput.value.trim() : "";
  const course = courseSelect ? courseSelect.value.trim() : "";

  if (name.length < 2) {
    if (nameInput) {
      nameInput.classList.add("input-invalid");
      nameInput.focus();
    }
    if (errorEl) errorEl.textContent = "Please enter your full name.";
    return null;
  }

  if (!/^[0-9]{10}$/.test(phone)) {
    if (phoneInput) {
      phoneInput.classList.add("input-invalid");
      phoneInput.focus();
    }
    if (errorEl) errorEl.textContent = "Please enter a valid 10-digit mobile number.";
    return null;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (emailInput) {
      emailInput.classList.add("input-invalid");
      emailInput.focus();
    }
    if (errorEl) errorEl.textContent = "Please enter a valid email address.";
    return null;
  }

  if (!course) {
    if (courseSelect) {
      courseSelect.classList.add("input-invalid");
      courseSelect.focus();
    }
    if (errorEl) errorEl.textContent = "Please select a course or branch of interest.";
    return null;
  }

  return { name, phone, email, course };
}

function showSuccessState(form, data) {
  const fieldsWrap = form.querySelector(".form-fields");
  const successWrap = form.querySelector(".form-success-state");
  const detailEl = form.querySelector(".success-detail");

  if (detailEl) {
    detailEl.textContent = `Thank you, ${data.name}! Your enquiry for ${data.course} has been received. Our admissions team will reach out shortly on ${data.phone}.`;
  }

  // Re-trigger SVG checkmark draw animation cleanly
  const svg = form.querySelector(".success-checkmark");
  if (svg) {
    const clone = svg.cloneNode(true);
    svg.parentNode.replaceChild(clone, svg);
  }

  if (fieldsWrap) fieldsWrap.hidden = true;
  if (successWrap) successWrap.hidden = false;
}

function resetFormView(form) {
  if (!form) return;
  const fieldsWrap = form.querySelector(".form-fields");
  const successWrap = form.querySelector(".form-success-state");
  const errorEl = form.querySelector(".form-error");
  if (fieldsWrap) fieldsWrap.hidden = false;
  if (successWrap) successWrap.hidden = true;
  if (errorEl) errorEl.textContent = "";
}

document.querySelectorAll(".enquiry-form").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = validateEnquiryForm(form);
    if (!data) return;

    showSuccessState(form, data);
    form.reset();
    // Clear synced fields across forms after submission
    ["name", "phone", "email", "course"].forEach((key) => syncFieldValue(key, ""));
  });

  const resetBtn = form.querySelector(".reset-form-btn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => resetFormView(form));
  }
});

// ---------------------------------------------------------
// Animated Number Counters for Key Metrics Strip
// ---------------------------------------------------------
const metricsStrip = document.querySelector(".metrics-strip");
const metricCounters = document.querySelectorAll(".metric-value[data-count]");
const prefersReducedMotion =
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function animateCounter(el) {
  const target = parseInt(el.dataset.count, 10);
  const suffix = el.dataset.suffix || "";
  if (Number.isNaN(target)) return;

  if (prefersReducedMotion) {
    el.textContent = `${target}${suffix}`;
    return;
  }

  const duration = 1350;
  const startTime = performance.now();

  function frame(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(target * eased);
    el.textContent = `${current}${suffix}`;
    if (progress < 1) {
      requestAnimationFrame(frame);
    } else {
      el.textContent = `${target}${suffix}`;
    }
  }

  requestAnimationFrame(frame);
}

if (metricsStrip && metricCounters.length > 0) {
  if ("IntersectionObserver" in window) {
    let countersStarted = false;
    const metricsObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !countersStarted) {
            countersStarted = true;
            metricCounters.forEach(animateCounter);
            metricsObserver.disconnect();
          }
        });
      },
      { threshold: 0.25 }
    );
    metricsObserver.observe(metricsStrip);
  }
}

// ---------------------------------------------------------
// Scroll-Reveal Fade-Up Animations
// ---------------------------------------------------------
const revealItems = document.querySelectorAll(".reveal");

if (revealItems.length > 0) {
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("revealed"));
  }
}
