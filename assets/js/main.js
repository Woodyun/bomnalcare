/* 봄날케어 공통 스크립트: 글씨 크기 조절, 공유, 맨 위로 */
(function () {
  "use strict";

  var FS_KEY = "bomnalcare-font-size";
  var FS_ORDER = ["normal", "large", "xlarge"];
  var FS_LABEL = { normal: "보통", large: "크게", xlarge: "아주 크게" };

  function getStoredSize() {
    try {
      var saved = window.localStorage.getItem(FS_KEY);
      if (FS_ORDER.indexOf(saved) !== -1) return saved;
    } catch (e) { /* 저장소를 쓸 수 없으면 기본값 */ }
    return "normal";
  }

  function applySize(size) {
    document.documentElement.setAttribute("data-fs", size);
    var btn = document.getElementById("fontToggle");
    if (btn) {
      var label = btn.querySelector(".font-btn-label");
      if (label) label.textContent = "글씨 " + FS_LABEL[size];
      btn.setAttribute("aria-label", "글씨 크기 바꾸기, 지금은 " + FS_LABEL[size]);
    }
  }

  function initFontToggle() {
    applySize(getStoredSize());
    var btn = document.getElementById("fontToggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-fs") || "normal";
      var next = FS_ORDER[(FS_ORDER.indexOf(current) + 1) % FS_ORDER.length];
      applySize(next);
      try { window.localStorage.setItem(FS_KEY, next); } catch (e) { /* 무시 */ }
    });
  }

  function showToast(message) {
    var toast = document.getElementById("toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(function () {
      toast.classList.remove("show");
    }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy") ? resolve() : reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      }
      document.body.removeChild(area);
    });
  }

  function initShare() {
    var buttons = document.querySelectorAll("[data-share]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        var title = document.title;
        var url = window.location.href;
        if (navigator.share) {
          navigator.share({ title: title, text: title, url: url }).catch(function () {
            /* 사용자가 공유를 취소한 경우는 조용히 넘어간다 */
          });
          return;
        }
        copyText(url).then(function () {
          showToast("주소를 복사했어요. 카카오톡에 붙여 넣어 보내세요.");
        }).catch(function () {
          showToast("주소를 직접 복사해 주세요: " + url);
        });
      });
    }
  }

  function initCopyLink() {
    var buttons = document.querySelectorAll("[data-copy-link]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        copyText(window.location.href).then(function () {
          showToast("주소를 복사했어요.");
        }).catch(function () {
          showToast("주소를 직접 복사해 주세요.");
        });
      });
    }
  }

  function initToTop() {
    var btn = document.querySelector(".to-top");
    if (!btn) return;
    window.addEventListener("scroll", function () {
      if (window.scrollY > 600) btn.classList.add("show");
      else btn.classList.remove("show");
    }, { passive: true });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    initFontToggle();
    initShare();
    initCopyLink();
    initToTop();
  });
})();
