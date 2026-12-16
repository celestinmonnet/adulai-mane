/* Menu mobile, sous-menu Services, en-tête au scroll, fondu des blocs.
   Le seuil 1120px est le même que dans styles.css. */

(function () {
  var header = document.querySelector("[data-header]");
  var toggle = document.querySelector("[data-nav-toggle]");
  var panel = document.querySelector("[data-nav-panel]");
  var label = document.querySelector("[data-nav-label]");
  var subItems = document.querySelectorAll("[data-nav-sub]");
  var desktopQuery = window.matchMedia("(min-width: 1120px)");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function desktop() {
    return desktopQuery.matches;
  }

  function menuOpen() {
    return toggle && toggle.getAttribute("aria-expanded") === "true";
  }

  function syncInert() {
    if (!panel || !toggle) return;
    panel.inert = desktop() ? false : !menuOpen();
  }

  function closeSubs(except) {
    subItems.forEach(function (item) {
      if (except && item === except) return;
      setSubOpen(item, false);
    });
  }

  function setSubOpen(item, open) {
    var button = item.querySelector("[data-sub-toggle]");
    item.classList.toggle("is-open", open);
    if (button) button.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function closeNav() {
    if (!toggle || !panel) return;
    panel.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    if (label) label.textContent = "Ouvrir le menu";
    document.body.classList.remove("nav-open");
    closeSubs();
    if (!desktop()) {
      subItems.forEach(function (item) {
        var button = item.querySelector("[data-sub-toggle]");
        if (button && button.getAttribute("aria-current") === "true") {
          setSubOpen(item, true);
        }
      });
    }
    syncInert();
  }

  function openNav() {
    if (!toggle || !panel || desktop()) return;
    panel.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    if (label) label.textContent = "Fermer le menu";
    document.body.classList.add("nav-open");
    syncInert();
    var first = panel.querySelector("a, button");
    if (first) first.focus();
  }

  if (toggle && panel) {
    toggle.addEventListener("click", function () {
      if (menuOpen()) closeNav();
      else openNav();
    });

    panel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        closeNav();
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      var openSub = document.querySelector("[data-nav-sub].is-open");
      if (openSub && desktop()) {
        setSubOpen(openSub, false);
        var btn = openSub.querySelector("[data-sub-toggle]");
        if (btn) btn.focus();
        return;
      }
      if (menuOpen()) {
        closeNav();
        toggle.focus();
      }
    });
  }

  subItems.forEach(function (item) {
    var button = item.querySelector("[data-sub-toggle]");
    if (!button) return;

    // Sur une page service, le sous-menu reste ouvert dans le menu mobile.
    if (button.getAttribute("aria-current") === "true" && !desktop()) {
      setSubOpen(item, true);
    }

    button.addEventListener("click", function (event) {
      event.preventDefault();
      var open = !item.classList.contains("is-open");
      if (desktop()) closeSubs(item);
      setSubOpen(item, open);
    });
  });

  document.addEventListener("click", function (event) {
    if (!desktop()) return;
    if (event.target.closest("[data-nav-sub]")) return;
    closeSubs();
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var id = (link.getAttribute("href") || "").slice(1);
      var motion = reduceMotion.matches ? "auto" : "smooth";

      if (!id || id === "top") {
        event.preventDefault();
        closeNav();
        window.scrollTo({ top: 0, behavior: motion });
        return;
      }

      var target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      closeNav();
      window.requestAnimationFrame(function () {
        target.scrollIntoView({ behavior: motion, block: "start" });
      });
    });
  });

  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function onBreakpoint() {
    if (desktop()) {
      closeNav();
      closeSubs();
    } else {
      subItems.forEach(function (item) {
        var button = item.querySelector("[data-sub-toggle]");
        var keep = button && button.getAttribute("aria-current") === "true";
        setSubOpen(item, !!keep);
      });
      syncInert();
    }
  }

  if (desktopQuery.addEventListener) {
    desktopQuery.addEventListener("change", onBreakpoint);
  }

  syncInert();

  // Formulaire de contact : envoi AJAX, honeypot, états idle / sending / ok / error.
  var form = document.querySelector("[data-contact-form]");
  var okBox = document.querySelector("[data-form-ok]");
  var errBox = document.querySelector("[data-form-error]");
  var submitBtn = document.querySelector("[data-form-submit]");
  var CONTACT_EMAIL = "laye@bluewin.ch";
  var TIMEOUT_MS = 12000;

  function setFormStatus(kind) {
    if (okBox) okBox.hidden = kind !== "ok";
    if (errBox) errBox.hidden = kind !== "error";
  }

  function resetSujet() {
    var sujet = form.querySelector("#sujet");
    if (sujet) sujet.selectedIndex = 0;
  }

  function submitContact(fields) {
    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, TIMEOUT_MS);

    return fetch("https://formsubmit.co/ajax/" + CONTACT_EMAIL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        name: fields.nom,
        email: fields.email,
        subject: "Contact Adulai Mané : " + fields.sujet,
        message: fields.message,
        sujet: fields.sujet,
        _subject: "Contact Adulai Mané : " + fields.sujet,
        _template: "table",
        _replyto: fields.email,
      }),
      signal: controller.signal,
    })
      .then(function (response) {
        return response.json().catch(function () {
          return {};
        }).then(function (payload) {
          var success =
            response.ok &&
            (payload.success === true ||
              payload.success === "true" ||
              payload.message === "Form submitted successfully");
          return { ok: success };
        });
      })
      .catch(function () {
        return { ok: false };
      })
      .finally(function () {
        clearTimeout(timer);
      });
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);

      if (String(data.get("company") || "").trim()) {
        setFormStatus("ok");
        return;
      }

      var nom = String(data.get("nom") || "").trim();
      var email = String(data.get("email") || "").trim();
      var sujet = String(data.get("sujet") || "").trim();
      var message = String(data.get("message") || "").trim();

      if (!nom || !email || !sujet || !message) {
        setFormStatus("error");
        return;
      }

      setFormStatus("idle");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Envoi…";
      }

      submitContact({ nom: nom, email: email, sujet: sujet, message: message }).then(
        function (result) {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Envoyer";
          }

          if (result.ok) {
            form.reset();
            resetSujet();
            setFormStatus("ok");
            return;
          }

          setFormStatus("error");
        }
      );
    });
  }

  if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

  var nodes = document.querySelectorAll("[data-reveal]");
  if (!nodes.length) return;

  var view = window.innerHeight || 800;

  nodes.forEach(function (node) {
    var rect = node.getBoundingClientRect();
    if (rect.top < view * 0.92 && rect.bottom > 0) {
      node.classList.add("is-visible");
    }
  });

  document.documentElement.classList.add("reveal-on");

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );

  nodes.forEach(function (node) {
    if (!node.classList.contains("is-visible")) observer.observe(node);
  });
})();
