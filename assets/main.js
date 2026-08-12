/* ==========================================================================
   寻星计划 · main.js —— 全站共享脚本
   移动导航 / 滚动显现 / 演示表单提示 / 寻星档案筛选 / 档案详情渲染
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 移动端导航 ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- 滚动显现 ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 演示表单提示 ---------- */
  document.querySelectorAll('.form-toast').forEach(function (toast) {
    const form = toast.closest('form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      toast.classList.add('is-visible');
      toast.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      form.reset();
      setTimeout(function () { toast.classList.remove('is-visible'); }, 9000);
    });
  });

  /* ---------- 折叠面板 ---------- */
  document.querySelectorAll('.acc-item').forEach(function (item) {
    const head = item.querySelector('.acc-head');
    if (!head) return;
    head.addEventListener('click', function () { item.classList.toggle('is-open'); });
  });

  /* ---------- 寻星档案：读取数据（共用，单一来源 profiles.js） ---------- */
  let profiles = Array.isArray(window.XUNXING_PROFILES) ? window.XUNXING_PROFILES : [];
  const dataEl = document.getElementById('profile-data');
  if (!profiles.length && dataEl) {
    try { profiles = JSON.parse(dataEl.textContent); }
    catch (e) { profiles = []; }
  }

  const FILLS = ['#8A7FB5', '#C68B6E', '#7BA08B', '#B57B9B', '#6E8AB5', '#A083C9', '#5F9E8C', '#C98AA8'];
  const PHASE_TEXT = { searching: '寻星中', found: '已团圆' };
  const PHASE_LIVE = { searching: false, found: true };

  function silhouette(fill) {
    return '<svg viewBox="0 0 64 64" class="profile-silhouette" aria-hidden="true">' +
      '<circle cx="32" cy="22" r="11" fill="' + fill + '" opacity=".85"/>' +
      '<path d="M10 60c2-15 12-22 22-22s20 7 22 22z" fill="' + fill + '" opacity=".85"/>' +
      '</svg>';
  }

  function phaseBadge(phase) {
    const live = PHASE_LIVE[phase];
    return '<span class="badge phase ' + (live ? 'badge-live' : 'badge-pri') + '">' + PHASE_TEXT[phase] + '</span>';
  }

  /* ---------- 寻星档案：列表筛选（missing.html） ---------- */
  const grid = document.getElementById('profile-grid');
  if (profiles.length && grid) {
    const state = { region: '全部', year: '全部', q: '' };

    function cardHtml(p, i) {
      const fill = FILLS[i % FILLS.length];
      const live = PHASE_LIVE[p.phase];
      return '<article class="profile-card">' +
        '<div class="profile-photo">' +
          '<span class="badge badge-demo">示例数据</span>' +
          phaseBadge(p.phase) +
          silhouette(fill) +
        '</div>' +
        '<div class="profile-body">' +
          '<h3 class="profile-name">' + p.name + '<small>' + p.gender + ' · ' + p.age + '</small></h3>' +
          '<ul class="profile-meta">' +
            '<li><b>失踪时间</b>' + p.missingDate + '</li>' +
            '<li><b>失踪地点</b>' + p.place + '</li>' +
            '<li><b>体貌特征</b>' + p.feature + '</li>' +
          '</ul>' +
          '<a class="btn ' + (live ? 'btn-outline' : 'btn-primary') + '" href="missing-detail.html?case=' + p.id + '">' +
            (live ? '查看团圆记录' : '查看详情 · 提供线索') +
          '</a>' +
        '</div>' +
      '</article>';
    }

    function render() {
      const list = profiles.filter(function (p) {
        const okRegion = state.region === '全部' || p.region === state.region;
        const okYear = state.year === '全部' || p.year === state.year;
        const okQ = !state.q ||
          (p.name + p.place + p.feature + p.missingDate + p.gender).indexOf(state.q.trim()) !== -1;
        return okRegion && okYear && okQ;
      });
      const countEl = document.getElementById('profile-count');
      if (countEl) {
        countEl.innerHTML = '当前展示 <b>' + list.length + '</b> 份档案（共 ' + profiles.length +
          ' 份 · 均为虚构示例数据）';
      }
      grid.innerHTML = list.map(cardHtml).join('');
      grid.classList.toggle('is-empty', list.length === 0);
    }

    function wireChips(selector, key) {
      const chips = document.querySelectorAll(selector);
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
          state[key] = chip.getAttribute('data-' + key);
          render();
        });
      });
    }
    wireChips('[data-region]', 'region');
    wireChips('[data-year]', 'year');
    const searchInput = document.getElementById('profile-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () { state.q = searchInput.value; render(); });
    }
    render();
  }

  /* ---------- 寻星档案：详情渲染（missing-detail.html） ---------- */
  const detailEl = document.getElementById('detail-profile');
  if (profiles.length && detailEl) {
    const params = new URLSearchParams(location.search);
    const p = profiles.find(function (x) { return x.id === params.get('case'); }) || profiles[0];
    if (p) {
      const idx = profiles.indexOf(p);
      const fill = FILLS[idx % FILLS.length];

      document.getElementById('d-name').textContent = p.name;
      document.getElementById('d-name').insertAdjacentHTML('beforeend',
        '<small>' + p.gender + ' · ' + p.age + '</small>');
      document.getElementById('d-sub').textContent = '于 ' + p.missingDate + ' 在「' + p.place + '」走失。' +
        (PHASE_LIVE[p.phase] ? '所幸已平安团圆，档案保留以供参考。' : '目前仍在寻星中，恳请每一位看到的人留意。');

      const t = function (id, v) {
        const el = document.getElementById(id);
        if (el) el.textContent = v;
      };
      t('d-born', p.born);
      t('d-missing', p.missingDate);
      t('d-place', p.place);
      t('d-feature', p.feature);
      t('d-clothes', p.clothes);
      t('d-accent', p.accent);
      t('d-detail', p.detail);
      t('d-contact', p.contact);

      const phaseEl = document.getElementById('d-phase');
      if (phaseEl) {
        phaseEl.className = 'badge phase ' + (PHASE_LIVE[p.phase] ? 'badge-live' : 'badge-pri');
        phaseEl.textContent = PHASE_TEXT[p.phase];
      }
      const silEl = document.getElementById('d-silhouette');
      if (silEl) silEl.setAttribute('fill', fill);

      document.title = p.name + ' · ' + p.missingDate + ' 失踪寻人（示例数据）| 寻星计划';
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content',
        '寻星档案示例：' + p.name + '，' + p.gender + p.age + '，' + p.missingDate + '于' + p.place + '走失。' +
        '本档案为虚构示例数据，真实求助请拨打 110。');
    }

    /* 演示转发 */
    const shareBtn = document.getElementById('btn-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        const tip = document.getElementById('share-tip');
        if (tip) tip.classList.add('is-visible');
      });
    }
  }
})();
