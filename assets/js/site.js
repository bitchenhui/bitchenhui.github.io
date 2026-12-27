(function () {
  "use strict";

  var printButton = document.querySelector("[data-print-button]");

  if (printButton) {
    printButton.addEventListener("click", function () {
      window.print();
    });
    printButton.hidden = false;
  }

  // Highlight plain text nodes without replacing links or other inline markup.
  var metricPattern = /(\d[\d,.]*\s*(?:[%％]|ms|fps|万|亿|w|x)(?:\+)?|\d[\d,.]*\+)(?![\d%a-z])/gi;
  document.querySelectorAll(
    ".project-card__highlights li, .project-card__content > p, " +
    ".resume__project p, .resume__project li, .resume-work > p, .resume-work__highlights li, #resume-honors-title + ul li, .profile-card__list li"
  ).forEach(function (element) {
    Array.from(element.childNodes).forEach(function (node) {
      if (node.nodeType !== Node.TEXT_NODE) return;
      var cursor = 0;
      var result = document.createDocumentFragment();
      node.data.replace(metricPattern, function (match, metric, index) {
        result.append(node.data.slice(cursor, index));
        var accent = document.createElement("span");
        accent.className = "num-accent";
        accent.textContent = metric;
        result.append(accent);
        cursor = index + match.length;
        return match;
      });
      if (cursor) {
        result.append(node.data.slice(cursor));
        node.replaceWith(result);
      }
    });
  });

  // One scroll controller for the homepage and resume reading indexes.
  var navigation = Array.from(document.querySelectorAll(".anchor-nav, .resume-index nav")).map(function (nav) {
    var links = Array.from(nav.querySelectorAll('a[href^="#"]'));
    return {
      links: links,
      sections: links.map(function (link) { return document.getElementById(link.hash.slice(1)); }),
      current: -1
    };
  });
  var header = document.querySelector(".site-header");
  var scrollFrame = 0;

  function updateNavigation() {
    scrollFrame = 0;
    var readingLine = (header ? header.offsetHeight : 0) + Math.min(window.innerHeight * 0.2, 128);
    var atEnd = Math.ceil(window.scrollY + document.documentElement.clientHeight) >= document.documentElement.scrollHeight - 1;
    navigation.forEach(function (group) {
      var next = group.sections.reduce(function (index, section, i) {
        return section && section.getBoundingClientRect().top <= readingLine ? i : index;
      }, -1);
      if (atEnd) next = group.links.length - 1;
      if (next === group.current) return;
      if (group.links[group.current]) group.links[group.current].removeAttribute("aria-current");
      if (group.links[next]) group.links[next].setAttribute("aria-current", "location");
      group.current = next;
    });
  }

  function scheduleNavigation() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateNavigation);
  }

  if (navigation.length) {
    window.addEventListener("scroll", scheduleNavigation, { passive: true });
    window.addEventListener("resize", scheduleNavigation);
    window.addEventListener("pageshow", scheduleNavigation);
    scheduleNavigation();
  }

  document.querySelectorAll("[data-copy-email], [data-copy-wechat]").forEach(function (copy) {
    var status = copy.closest(".profile-card, .contact-section, header").querySelector(".contact-status");
    var value = copy.dataset.copyEmail || copy.dataset.copyWechat;
    var label = copy.dataset.copyEmail ? "邮箱" : "微信号";
    copy.hidden = false;
    copy.addEventListener("click", async function () {
      status.textContent = "";
      try {
        await navigator.clipboard.writeText(value);
        status.textContent = label + "已复制 ✓";
      } catch (error) {
        var field = document.createElement("input");
        field.readOnly = true;
        field.value = value;
        field.setAttribute("aria-label", label);
        status.append("请手动复制", field);
        field.focus();
        field.select();
      }
    });
  });

  // Native dialog supports Escape, keyboard focus containment, and a link fallback.
  var viewer = document.getElementById("image-viewer");
  if (viewer && typeof viewer.showModal === "function") {
    var image = viewer.querySelector("[data-full-image]");
    var caption = viewer.querySelector("#image-viewer-title");
    var original = viewer.querySelector("[data-original-image]");
    var trigger;
    var links = document.querySelectorAll("[data-image-open]");
    var stage = viewer.querySelector(".image-viewer__body");
    var zoom = viewer.querySelector("[data-zoom]");
    var index, start;

    function setZoom(enabled) {
      stage.classList.toggle("is-zoomed", enabled);
      zoom.textContent = enabled ? "适应" : "放大";
      stage.scrollTo(0, 0);
      viewer.scrollTop = 0;
    }

    function show(next) {
      index = (next + links.length) % links.length;
      var link = links[index];
      image.alt = link.dataset.imageTitle || "作品图示";
      caption.textContent = (index + 1) + " / " + links.length + "　" + image.alt;
      image.src = original.href = link.href;
      setZoom(false);
    }

    zoom.addEventListener("click", function () {
      setZoom(!stage.classList.contains("is-zoomed"));
    });
    viewer.querySelectorAll("[data-step]").forEach(function (button) {
      button.addEventListener("click", function () { show(index + Number(button.dataset.step)); });
    });
    viewer.addEventListener("keydown", function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      show(index + (event.key === "ArrowLeft" ? -1 : 1));
    });
    stage.addEventListener("touchstart", function (event) {
      start = event.touches.length === 1 && !stage.classList.contains("is-zoomed") ? event.touches[0] : null;
    }, { passive: true });
    stage.addEventListener("touchcancel", function () { start = null; });
    stage.addEventListener("touchend", function (event) {
      if (!start) return;
      var dx = event.changedTouches[0].clientX - start.clientX;
      var dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) show(index + (dx < 0 ? 1 : -1));
    });
    links.forEach(function (link, ordinal) {
      link.addEventListener("click", function (event) {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        trigger = link;
        show(ordinal);
        viewer.showModal();
        event.preventDefault();
      });
    });
    viewer.querySelector("[data-close-image]").addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("click", function (event) {
      if (event.target === viewer) viewer.close();
    });
    viewer.addEventListener("close", function () {
      if (trigger) trigger.focus({ preventScroll: true });
    });
  }
}());
