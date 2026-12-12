(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;

  function store(key, value) {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) {}
  }
  function read(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  /* ---------- drawer ---------- */
  var drawer = document.getElementById('drawer');
  var scrim = document.getElementById('scrim');
  var menuBtn = document.getElementById('menu-btn');
  var closeBtn = document.getElementById('drawer-close');

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('open');
    if (scrim) scrim.classList.add('show');
    body.classList.add('drawer-open');
    if (closeBtn) closeBtn.focus();
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('open');
    if (scrim) scrim.classList.remove('show');
    body.classList.remove('drawer-open');
  }
  if (menuBtn) menuBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (scrim) scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer();
    if (e.key === '/' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) {
      var input = document.querySelector('.search-mini input, .search-big input');
      if (input) {
        e.preventDefault();
        input.focus();
      }
    }
  });

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById('theme-btn');
  function applyTheme(night) {
    root.classList.toggle('night', night);
    store('sj-theme', night ? 'night' : 'day');
  }
  if (themeBtn)
    themeBtn.addEventListener('click', function () {
      applyTheme(!root.classList.contains('night'));
    });

  /* ---------- translations ---------- */
  var transBtn = document.getElementById('trans-btn');
  function applyTrans(on) {
    root.classList.toggle('no-trans', !on);
    store('sj-trans', on ? 'on' : 'off');
  }
  if (transBtn)
    transBtn.addEventListener('click', function () {
      applyTrans(root.classList.contains('no-trans'));
    });

  /* ---------- font size ---------- */
  function setScale(v) {
    v = Math.max(0.85, Math.min(1.5, Math.round(v * 100) / 100));
    root.style.setProperty('--reader-scale', String(v));
    store('sj-font', String(v));
  }
  function currentScale() {
    var v = parseFloat(read('sj-font') || '1');
    return isNaN(v) ? 1 : v;
  }
  var dec = document.getElementById('font-dec');
  var inc = document.getElementById('font-inc');
  if (dec) dec.addEventListener('click', function () { setScale(currentScale() - 0.06); });
  if (inc) inc.addEventListener('click', function () { setScale(currentScale() + 0.06); });

  /* ---------- reading progress + resume ---------- */
  var progress = document.getElementById('progress');
  var chapter = document.querySelector('.chapter');
  if (chapter && progress) {
    var ord = chapter.getAttribute('data-ord');
    var titleEl = chapter.querySelector('h1');
    var crumb = chapter.querySelector('.chapter-kicker');
    if (ord != null) {
      store('sj-last', JSON.stringify({ ord: ord, title: titleEl ? titleEl.textContent.trim() : '', vol: crumb ? crumb.textContent.trim() : '' }));
    }
    var ticking = false;
    function updateProgress() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      progress.style.width = Math.max(0, Math.min(100, pct)) + '%';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    }, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  } else if (progress) {
    progress.style.display = 'none';
  }

  var resume = document.getElementById('resume');
  if (resume) {
    try {
      var last = JSON.parse(read('sj-last') || 'null');
      if (last && last.ord != null) {
        resume.hidden = false;
        resume.innerHTML = '上次读到：<a href="/shiji/read/' + encodeURIComponent(last.ord) + '/">' + (last.vol ? last.vol + ' · ' : '') + (last.title || '继续阅读') + '</a>';
      }
    } catch (e) {}
  }

  /* ---------- note markers in the original text ---------- */
  // A click on a [n] marker shows that note in a small card right beside
  // the sentence, instead of dropping the reader down to the notes list.
  var pop = null;
  var popMarker = null;

  function ensurePop() {
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'note-pop';
      pop.id = 'note-pop';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-label', '注释');
      pop.hidden = true;
      document.body.appendChild(pop);
    }
    return pop;
  }

  function hideNote() {
    if (pop) pop.hidden = true;
    if (popMarker) popMarker.classList.remove('active');
    popMarker = null;
  }

  function placePop(marker) {
    if (!pop || pop.hidden || !marker) return;
    var r = marker.getBoundingClientRect();
    var sx = window.pageXOffset || document.documentElement.scrollLeft || 0;
    var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var margin = 12;
    var gap = 14;

    // On a wide screen put the card in the free margin beside the sentence,
    // so it never covers the text being read.
    var orig = marker.closest('.orig') || marker.closest('.para');
    var col = orig ? orig.getBoundingClientRect() : r;
    var rightSpace = vw - col.right - margin;
    var leftSpace = col.left - margin;
    var side = rightSpace >= 224 ? 'right' : leftSpace >= 224 ? 'left' : '';

    pop.style.width = '';
    if (side) {
      var avail = side === 'right' ? rightSpace : leftSpace;
      var width = Math.min(288, avail - gap);
      pop.style.width = width + 'px';
      pop.classList.remove('above', 'below', 'side-left', 'side-right');
      pop.classList.add('side', 'side-' + side);

      var ph = pop.offsetHeight;
      var topV = Math.max(margin, Math.min(r.top - 10, vh - ph - margin));
      var leftV = side === 'right' ? col.right + gap : col.left - gap - width;
      pop.style.left = leftV + sx + 'px';
      pop.style.top = topV + sy + 'px';
      var ay = r.top + r.height / 2 - topV;
      ay = Math.max(16, Math.min(ph - 16, ay));
      pop.style.setProperty('--arrow-y', ay + 'px');
      return;
    }

    pop.classList.remove('side', 'side-left', 'side-right');
    var pw = pop.offsetWidth;
    var ph = pop.offsetHeight;
    var center = r.left + r.width / 2;
    var left = center - pw / 2;
    left = Math.max(margin, Math.min(left, vw - pw - margin));

    var above = r.top > ph + gap + margin;
    var top = above ? r.top - ph - gap : r.bottom + gap;
    if (!above && top + ph > vh - margin && r.top > ph + gap + margin) {
      above = true;
      top = r.top - ph - gap;
    }
    if (above && top < margin) {
      above = false;
      top = r.bottom + gap;
    }
    top = Math.max(margin, Math.min(top, vh - ph - margin));

    pop.classList.toggle('above', above);
    pop.classList.toggle('below', !above);
    pop.style.left = left + sx + 'px';
    pop.style.top = top + sy + 'px';
    var arrowX = center - left;
    arrowX = Math.max(16, Math.min(pw - 16, arrowX));
    pop.style.setProperty('--arrow-x', arrowX + 'px');
  }

  function showNote(marker) {
    var para = marker.closest('.para');
    if (!para) return;
    var n = marker.getAttribute('data-n');
    var box = ensurePop();
    var item = para.querySelector('li[data-n="' + n + '"]');
    if (item) {
      box.innerHTML = '<button class="note-pop-close" type="button" aria-label="关闭">✕</button>' + item.innerHTML;
    } else {
      // A few markers lost their exact note while the book was assembled;
      // show every note of the paragraph so the reader still gets the text.
      var all = para.querySelectorAll('details.notes li');
      box.innerHTML =
        '<button class="note-pop-close" type="button" aria-label="关闭">✕</button>' +
        (all.length
          ? Array.prototype.map
              .call(all, function (li) {
                return '<p class="note-pop-row">' + li.innerHTML + '</p>';
              })
              .join('')
          : '<span class="note-pop-empty">本段注释见下方「注」。</span>');
    }
    if (popMarker && popMarker !== marker) popMarker.classList.remove('active');
    popMarker = marker;
    marker.classList.add('active');
    box.hidden = false;
    placePop(marker);
  }

  document.addEventListener('click', function (e) {
    if (pop && pop.contains(e.target)) {
      if (e.target.closest && e.target.closest('.note-pop-close')) hideNote();
      return;
    }
    var marker = e.target.closest ? e.target.closest('.orig .fn[data-n]') : null;
    if (marker) {
      if (marker === popMarker && pop && !pop.hidden) hideNote();
      else showNote(marker);
    } else {
      hideNote();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') hideNote();
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var marker = e.target;
    if (marker && marker.classList && marker.classList.contains('fn') && marker.getAttribute('data-n')) {
      e.preventDefault();
      showNote(marker);
    }
  });

  window.addEventListener('resize', function () {
    if (pop && !pop.hidden && popMarker) placePop(popMarker);
  });
  window.addEventListener('scroll', function () {
    if (pop && !pop.hidden && popMarker) placePop(popMarker);
  }, { passive: true });

  /* ---------- auto-open the current volume in the drawer ---------- */
  if (drawer) {
    var current = drawer.querySelector('.toc-volume.current');
    if (current) {
      setTimeout(function () {
        var top = current.offsetTop - drawer.querySelector('.drawer-body').offsetTop - 40;
        var db = drawer.querySelector('.drawer-body');
        if (db && top > 0) db.scrollTop = top;
      }, 60);
    }
  }
})();
