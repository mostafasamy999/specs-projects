/* ==========================================================================
   Sahih Azkar Prototype Studio — Interactive UI & Simulator Controller
   ========================================================================== */

(() => {
  const DATA = window.SAHIH_DATA;
  const {
    escapeHtml,
    ArabicUtils,
    ArabicNormalizer,
    UnifiedSearchEngine,
    PrayerTimesEngine,
    HijriCalendarEngine
  } = window.SAHIH_ENGINES;

  // Fixed anchor "today" matching project spec date (2026-12-08) or real system date
  const nowDate = new Date();
  const TODAY_GREGORIAN = {
    year: nowDate.getFullYear(),
    month: nowDate.getMonth() + 1,
    day: nowDate.getDate()
  };

  /* ================= Global Prototype State ================= */
  const initialTodayHijri = HijriCalendarEngine.gregorianToHijri(
    TODAY_GREGORIAN.year,
    TODAY_GREGORIAN.month,
    TODAY_GREGORIAN.day,
    0
  );

  const state = {
    // Navigation stack inside phone (starts on SplashScreen -> 3s timer -> CategoryScreen)
    stack: [{ screen: 'splash', params: {} }],
    activeSheet: null, // null | 'settings' | 'prayer_settings' | 'hijri_adjust' | 'date_converter'

    // Right inspector tab
    inspectorTab: 'overview', // 'overview' | 'data' | 'strings' | 'simulator'

    // SettingBloc state
    settings: {
      fontSize: 22, // 20=Small, 22=Median, 24=Large
      autoAdvance: true
    },

    // Immutable Hadith tap counters map (fixes baseline gap G3!)
    hadithCounts: {},

    // TasbeehCubit state
    tasbeeh: {
      count: 0,
      dhikr: 'سبحان الله'
    },

    // SearchCubit state
    search: {
      query: '',
      scope: 'all',
      booksCached: true
    },

    // Books SessionPlayerCubit state
    player: {
      sessionId: null,
      mode: 'audio', // 'audio' | 'video'
      isPlaying: false,
      currentSec: 185,
      speed: 1.0,
      muted: false,
      buffering: false,
      error: false,
      fullscreenVideo: false
    },

    // PrayerTimes (Spec 004) + Simulator Controls
    prayer: {
      deviceDriftMin: 0,
      simulateDstNight: false,
      simulateAfterIsha: false,
      deviceTzMismatch: false,
      offlineMode: false,
      dstMode: 'auto',
      calcMethod: 'egypt',
      asrMadhab: 'shafi',
      tuneMinutes: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
    },

    // CalendarCubit (Spec 005) — shares hijriOffsetDays with PrayerTimes!
    calendar: {
      mode: 'hijri', // 'hijri' | 'milady'
      hijriOffsetDays: 0,
      focusYear: initialTodayHijri.year,
      focusMonth: initialTodayHijri.month,
      selectedDay: {
        gYear: TODAY_GREGORIAN.year,
        gMonth: TODAY_GREGORIAN.month,
        gDay: TODAY_GREGORIAN.day
      },
      converterDir: 'm2h',
      convMilady: `${TODAY_GREGORIAN.year}-${String(TODAY_GREGORIAN.month).padStart(2, '0')}-${String(TODAY_GREGORIAN.day).padStart(2, '0')}`,
      convHijriY: initialTodayHijri.year,
      convHijriM: initialTodayHijri.month,
      convHijriD: initialTodayHijri.day
    },

    // Interactive String & Normalizer Lab state
    stringLab: {
      sampleText: 'قراءة آية الكرسي (1): من قالها حين يُصبح أُجير من الجن (2) — 3 مرات PM.',
      sampleQuery: 'ايه الكرسي'
    }
  };

  /* ================= Navigation & Splash Timer Helpers ================= */
  let splashTimerId = null;

  function clearSplashTimer() {
    if (splashTimerId) {
      clearTimeout(splashTimerId);
      splashTimerId = null;
    }
  }

  function startSplashFlow() {
    clearSplashTimer();
    stopMediaPlayback();
    state.activeSheet = null;
    state.stack = [{ screen: 'splash', params: {} }];
    renderAll();
    splashTimerId = setTimeout(() => {
      splashTimerId = null;
      if (currentRoute().screen === 'splash') {
        state.stack = [{ screen: 'home', params: {} }];
        renderAll();
      }
    }, 3000);
  }

  function currentRoute() {
    return state.stack[state.stack.length - 1];
  }

  function pushScreen(screen, params = {}) {
    clearSplashTimer();
    stopMediaPlayback();
    state.activeSheet = null;
    state.stack.push({ screen, params });
    renderAll();
  }

  function popScreen() {
    clearSplashTimer();
    stopMediaPlayback();
    state.activeSheet = null;
    if (state.stack.length > 1) {
      state.stack.pop();
    }
    renderAll();
  }

  function resetToScreen(screen, params = {}) {
    clearSplashTimer();
    stopMediaPlayback();
    state.activeSheet = null;
    state.stack = [{ screen: 'home', params: {} }];
    if (screen !== 'home') {
      state.stack.push({ screen, params });
    }
    renderAll();
  }

  function openBookSmart(book) {
    // Spec 002 §4.1: Optional Volumes branching rule
    if (book.volumes && book.volumes.length > 0) {
      pushScreen('book_volumes', { bookId: book.id });
    } else {
      pushScreen('book_sessions', { bookId: book.id, volumeId: null });
    }
  }

  function openSessionDetail(bookId, volumeId, sessionId) {
    const book = DATA.BOOKS_CATALOG.find((b) => b.id === bookId);
    const sessions = getBookScopeSessions(book, volumeId);
    const session = sessions.find((s) => s.id === sessionId) || sessions[0];
    if (!session) return;

    state.player.sessionId = session.id;
    state.player.isPlaying = false;
    state.player.currentSec = Math.min(125, Math.floor((session.durationSeconds || 600) * 0.12));
    state.player.buffering = false;
    state.player.error = false;
    state.player.fullscreenVideo = false;
    // Choose initial mode based on available server links
    if (session.audioUrl) state.player.mode = 'audio';
    else if (session.videoUrl) state.player.mode = 'video';

    pushScreen('session_detail', { bookId, volumeId, sessionId: session.id });
  }

  function getBookScopeSessions(book, volumeId) {
    if (!book) return [];
    if (volumeId) {
      const vol = (book.volumes || []).find((v) => v.id === volumeId);
      return vol ? vol.sessions : [];
    }
    return book.sessions || [];
  }

  function getAllBookSessionsCount(book) {
    if (book.volumes && book.volumes.length > 0) {
      return book.volumes.reduce((sum, v) => sum + v.sessions.length, 0);
    }
    return (book.sessions || []).length;
  }

  function describeRoute(route) {
    const p = route.params || {};
    switch (route.screen) {
      case 'splash': return 'SplashScreen() → 3s → CategoryScreen()';
      case 'home': return 'CategoryScreen()';
      case 'ziker_list': return `MainScreen(type: ${p.type})`;
      case 'ziker_reader': return `ZikerScreen(zikerId: ${p.zikerId}, page: ${p.pageIndex || 0})`;
      case 'moshaf': return `NewPartQuranScreen(refs: ${p.refs.length})`;
      case 'tasbeeh': return 'TasbeehScreen()';
      case 'books': return 'BooksScreen()';
      case 'book_volumes': return `BookVolumesScreen(book: "${p.bookId}")`;
      case 'book_sessions': return `BookSessionsScreen(book: "${p.bookId}", vol: ${p.volumeId ? `"${p.volumeId}"` : 'null'})`;
      case 'session_detail': return `BookSessionDetailScreen(session: "${p.sessionId}", mode: ${state.player.mode})`;
      case 'search': return `SearchScreen(scope: ${state.search.scope})`;
      case 'prayer_times': return 'PrayerTimesScreen()';
      case 'calendar': return `CalendarScreen(mode: ${state.calendar.mode}, offset: ${state.calendar.hijriOffsetDays})`;
      default: return route.screen;
    }
  }

  /* ================= Media Playback Timer & Video Canvas ================= */
  let videoAnimId = null;

  function stopMediaPlayback() {
    state.player.isPlaying = false;
    if (videoAnimId) {
      cancelAnimationFrame(videoAnimId);
      videoAnimId = null;
    }
  }

  function startVideoCanvasLoop() {
    if (videoAnimId) cancelAnimationFrame(videoAnimId);
    let t = 0;
    const draw = () => {
      const canvas = document.getElementById('simVideoCanvas');
      if (!canvas) {
        videoAnimId = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      const w = (canvas.width = canvas.clientWidth || 320);
      const h = (canvas.height = canvas.clientHeight || 180);
      t += state.player.isPlaying ? 0.04 * state.player.speed : 0.005;

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#072227');
      grad.addColorStop(1, '#0F3D3E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Animated subtle Islamic geometric wave bars
      ctx.strokeStyle = 'rgba(255, 183, 77, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const amp = state.player.isPlaying ? 18 : 4;
        const y = h * 0.72 + Math.sin(x * 0.03 + t * 2) * amp * Math.cos(x * 0.01 - t);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Subtle animated audio spectrum when playing
      const bars = 18;
      const barW = (w - 60) / bars;
      for (let i = 0; i < bars; i++) {
        const bh = state.player.isPlaying
          ? 8 + Math.abs(Math.sin(t * 2.5 + i * 0.6)) * 28
          : 5;
        ctx.fillStyle = 'rgba(94, 234, 212, 0.25)';
        ctx.fillRect(30 + i * barW, h - bh - 10, barW - 4, bh);
      }

      if (currentRoute().screen === 'session_detail' && state.player.mode === 'video') {
        videoAnimId = requestAnimationFrame(draw);
      } else {
        videoAnimId = null;
      }
    };
    draw();
  }

  // 1-second live tick for Prayer Times UTC countdown & Media player progress
  setInterval(() => {
    const r = currentRoute();
    if (r.screen === 'session_detail' && state.player.isPlaying && !state.player.buffering && !state.player.error) {
      const book = DATA.BOOKS_CATALOG.find((b) => b.id === r.params.bookId);
      const sess = getBookScopeSessions(book, r.params.volumeId).find((s) => s.id === r.params.sessionId);
      const maxDur = (sess && sess.durationSeconds) || 1200;
      state.player.currentSec = Math.min(maxDur, state.player.currentSec + state.player.speed);
      if (state.player.currentSec >= maxDur) {
        state.player.isPlaying = false;
      }
      updatePlayerTimeDom(maxDur);
    }

    if (r.screen === 'prayer_times' || r.screen === 'home') {
      updateLivePrayerCountdownDom();
    }
    updatePhoneStatusClock();
  }, 1000);

  function updatePlayerTimeDom(maxDur) {
    const curEl = document.getElementById('playerCurTime');
    const slider = document.getElementById('playerSeekSlider');
    if (curEl) curEl.textContent = ArabicUtils.formatDurationAr(state.player.currentSec);
    if (slider) {
      slider.max = maxDur;
      slider.value = Math.floor(state.player.currentSec);
    }
  }

  function updateLivePrayerCountdownDom() {
    const sched = PrayerTimesEngine.computeSchedule({
      ...state.prayer,
      realNowMs: Date.now()
    });
    const cdEl = document.getElementById('livePrayerCountdown');
    if (cdEl) cdEl.textContent = sched.countdownStr;
    const homeStripEl = document.getElementById('homeNextPrayerText');
    if (homeStripEl) {
      homeStripEl.innerHTML = `الصلاة القادمة: <strong>${sched.nextSlot.nameAr}</strong> (${sched.nextSlot.wallClockStr}) • متبقي <strong dir="ltr">${sched.countdownStr}</strong>`;
    }
  }

  function updatePhoneStatusClock() {
    const el = document.getElementById('phoneDeviceClock');
    if (!el) return;
    const sched = PrayerTimesEngine.computeSchedule({
      ...state.prayer,
      realNowMs: Date.now()
    });
    const devDt = new Date(sched.deviceNowMs);
    const pad = (n) => String(n).padStart(2, '0');
    el.textContent = `${pad(devDt.getHours())}:${pad(devDt.getMinutes())}`;
  }

  /* ================= Phone Screen Renderers ================= */
  function renderPhoneStatusBar() {
    const badges = [];
    if (Math.abs(state.prayer.deviceDriftMin) >= 2) {
      const sign = state.prayer.deviceDriftMin > 0 ? '+' : '';
      badges.push(`<span class="status-chip-mini warn">Drift ${sign}${state.prayer.deviceDriftMin}m</span>`);
    }
    if (state.prayer.offlineMode) {
      badges.push(`<span class="status-chip-mini offline">OFFLINE</span>`);
    } else {
      badges.push(`<span class="status-chip-mini">4G</span>`);
    }
    return `
      <div class="phone-statusbar">
        <span id="phoneDeviceClock">--:--</span>
        <div class="status-badges">
          ${badges.join('')}
          <span>100%</span>
        </div>
      </div>
    `;
  }

  function renderSplashScreen() {
    const dots = Array.from({ length: 12 }, (_, i) => `<span style="--i:${i}"></span>`).join('');
    return `
      <div class="splash-screen" data-action="skip-splash">
        <div class="splash-emblem-ring">
          <div class="splash-emblem-inner">
            <div class="splash-emblem-ornament">🕌</div>
            <div class="splash-app-name">صحيح الأذكار</div>
            <div class="splash-app-sub">واحة الذاكرين</div>
          </div>
        </div>

        <div class="splash-author">لفضيلة الدكتور / وليد الرفاعي</div>

        <div class="spinkit-circle" aria-label="جاري التحميل">${dots}</div>

        <div class="splash-skip-row">
          <div class="splash-progress-track">
            <div class="splash-progress-fill"></div>
          </div>
          <button class="splash-skip-btn" data-action="skip-splash">الدخول الآن (٣ ثوانٍ) ‹</button>
        </div>
      </div>
    `;
  }

  function renderHomeScreen() {
    const sched = PrayerTimesEngine.computeSchedule({
      ...state.prayer,
      realNowMs: Date.now()
    });
    const todayH = HijriCalendarEngine.gregorianToHijri(
      TODAY_GREGORIAN.year,
      TODAY_GREGORIAN.month,
      TODAY_GREGORIAN.day,
      state.calendar.hijriOffsetDays
    );
    const todayM = HijriCalendarEngine.formatMiladyAr(
      TODAY_GREGORIAN.year,
      TODAY_GREGORIAN.month,
      TODAY_GREGORIAN.day
    );
    const wdAr = HijriCalendarEngine.WEEKDAYS_AR_SAT_FIRST[
      HijriCalendarEngine.getSatFirstWeekday(TODAY_GREGORIAN.year, TODAY_GREGORIAN.month, TODAY_GREGORIAN.day)
    ];

    const cards = [
      { title: 'الأذكار اليومية', sub: 'صباح • مساء • نوم • سفر', icon: '🤲', bg: 'linear-gradient(135deg,#2E7D32,#4CAF50)', action: 'nav-type-1' },
      { title: 'القراءة في الصلوات', sub: 'السور الثابتة + المصحف', icon: '📖', bg: 'linear-gradient(135deg,#1565C0,#42A5F5)', action: 'nav-type-2' },
      { title: 'دليل الحج', sub: 'المناسك والأركان المميزة', icon: '🕋', bg: 'linear-gradient(135deg,#D84315,#FF7043)', action: 'nav-type-3' },
      { title: 'دليل العمرة', sub: 'الإحرام • الطواف • السعي', icon: '🕌', bg: 'linear-gradient(135deg,#6A1B9A,#AB47BC)', action: 'nav-type-4' },
      { title: 'المسبحة', sub: 'عدّاد إلكتروني تفاعلي', icon: '📿', bg: 'linear-gradient(135deg,#00695C,#26A69A)', action: 'nav-tasbeeh' },
      { title: 'الكتب والدروس', sub: 'مجلدات اختيارية + صوت/فيديو', icon: '📚', bg: 'linear-gradient(135deg,#004D40,#00897B)', action: 'nav-books', isNew: 'جديد' },
      { title: 'مواقيت الصلاة', sub: 'دقة UTC + الصيفي والخطأ', icon: '🕰️', bg: 'linear-gradient(135deg,#E65100,#FFA726)', action: 'nav-prayer', isNew: 'مطوّر' },
      { title: 'التقويم', sub: 'هجري وميلادي + محوّل', icon: '📅', bg: 'linear-gradient(135deg,#283593,#5C6BC0)', action: 'nav-calendar', isNew: 'جديد' }
    ];

    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="open-settings" title="الإعدادات">⚙️</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">صحيح الأذكار</div>
          <div class="app-bar-subtitle">الشيخ د. وليد بن أمين الرفاعي</div>
        </div>
        <button class="icon-btn" data-action="open-search-all" title="البحث الشامل">🔍</button>
      </div>
      <div class="screen-scroll">
        <div class="home-hero">
          <div class="home-hero-title">واحة الذاكرين</div>
          <div class="home-hero-meta">
            <span>${wdAr}، ${todayH.formattedAr}</span>
            <span>${todayM}</span>
          </div>
          <div class="home-prayer-strip" data-action="nav-prayer">
            <span id="homeNextPrayerText">الصلاة القادمة: <strong>${sched.nextSlot.nameAr}</strong> (${sched.nextSlot.wallClockStr}) • متبقي <strong dir="ltr">${sched.countdownStr}</strong></span>
            <span>‹</span>
          </div>
        </div>
        <div class="category-grid">
          ${cards.map((c) => `
            <div class="category-card" data-action="${c.action}">
              ${c.isNew ? `<span class="category-badge-new">${c.isNew}</span>` : ''}
              <div class="category-icon-circle" style="background:${c.bg}">${c.icon}</div>
              <div class="category-card-title">${c.title}</div>
              <div class="category-card-sub">${c.sub}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderZikerListScreen(type) {
    const part = DATA.MODULE_PARTITIONS[type];
    const items = part.ids
      .map((id) => DATA.MASTER_ZIKERS.find((z) => z.id === id))
      .filter(Boolean);

    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">${part.title}</div>
          <div class="app-bar-subtitle">${ArabicUtils.toArabicDigits(items.length)} أبواب • التقسيم بالمعرّفات</div>
        </div>
        <button class="icon-btn" data-action="open-search-azkar" title="بحث في الأذكار">🔍</button>
      </div>
      <div class="screen-scroll">
        <div class="list-stack">
          ${items.map((z, idx) => {
            // Spec 001 §4.1: Strip (n) in list rows!
            const cleanTitle = ArabicUtils.removeNumberInParentheses(z.name);
            return `
              <div class="ziker-list-item ${z.isEmportant ? 'important' : ''}" data-action="open-ziker" data-ziker-id="${z.id}" data-type="${type}">
                ${!z.isEmportant ? `<div class="order-badge">${ArabicUtils.toArabicDigits(idx + 1)}</div>` : ''}
                <div class="item-body">
                  <div class="item-title">${escapeHtml(cleanTitle)}</div>
                  <div class="item-meta" style="${z.isEmportant ? 'justify-content:center' : ''}">
                    <span>ID #${z.id}</span>
                    <span>• ${ArabicUtils.toArabicDigits(z.arr.length)} حديث</span>
                    ${!z.hasCounter ? `<span class="badge-chip badge-blue">وضع قراءة بدون عدّاد</span>` : ''}
                    ${z.sharedTravel ? `<span class="shared-tag">مشترك (أذكار السفر)</span>` : ''}
                    ${z.isEmportant ? `<span class="badge-chip badge-teal">ركن / يوم مهم</span>` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderZikerReaderScreen(params) {
    const ziker = DATA.MASTER_ZIKERS.find((z) => z.id === params.zikerId);
    if (!ziker) return `<div class="empty-state">لم يتم العثور على الذكر</div>`;

    const pageIndex = Math.max(0, Math.min(params.pageIndex || 0, ziker.arr.length - 1));
    const hadith = ziker.arr[pageIndex];
    const parts = ArabicUtils.splitHadith(hadith);
    const countKey = `${ziker.id}-${hadith.id}`;
    const currentCount = state.hadithCounts[countKey] || 0;
    const isDone = currentCount >= hadith.no_repeat;

    return `
      <div class="ziker-reader-wrap">
        <div class="app-bar">
          <button class="icon-btn" data-action="back">➜</button>
          <div class="app-bar-title-wrap">
            <div class="app-bar-title">${escapeHtml(ArabicUtils.removeNumberInParentheses(ziker.name))}</div>
            <div class="app-bar-subtitle">صفحة ${ArabicUtils.toArabicDigits(pageIndex + 1)} من ${ArabicUtils.toArabicDigits(ziker.arr.length)}</div>
          </div>
          <button class="icon-btn" data-action="open-settings" title="حجم الخط">أ</button>
        </div>

        <div class="ziker-banner">${ArabicUtils.renderSpansText(ziker.name)}</div>

        <div class="ziker-page-card" data-action="${ziker.hasCounter ? 'inc-hadith' : ''}" data-count-key="${countKey}" data-repeat="${hadith.no_repeat}" data-total-pages="${ziker.arr.length}" data-page-index="${pageIndex}">
          ${parts.title ? `<div class="hadith-title-block">${ArabicUtils.renderSpansText(parts.title)}</div>` : ''}
          <div class="hadith-matn">${ArabicUtils.renderSpansText(parts.content)}</div>

          ${hadith.quranReferences && hadith.quranReferences.length > 0 ? `
            <button class="quran-cta-btn" data-action="open-moshaf" data-ziker-id="${ziker.id}" data-hadith-idx="${pageIndex}">
              <span>📖</span>
              <span>قراءة الآيات في القرآن (${ArabicUtils.toArabicDigits(hadith.quranReferences.length)})</span>
            </button>
          ` : ''}

          <hr class="dashed-divider" />
          <div class="isnad-box">${ArabicUtils.renderSpansText(hadith.isnad)}</div>
        </div>

        <div class="ziker-footer">
          <button class="pager-nav-btn" data-action="ziker-prev" ${pageIndex === 0 ? 'disabled' : ''}>السابق</button>

          ${ziker.hasCounter ? `
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="repeat-label">${ArabicUtils.replaceArabicString(hadith.no_repeat)}</span>
              <button class="counter-circle-btn ${isDone ? 'done' : ''}" data-action="inc-hadith" data-count-key="${countKey}" data-repeat="${hadith.no_repeat}" data-total-pages="${ziker.arr.length}" data-page-index="${pageIndex}">
                <span>${ArabicUtils.toArabicDigits(currentCount)}</span>
                <span style="font-size:9px;opacity:0.85;">/ ${ArabicUtils.toArabicDigits(hadith.no_repeat)}</span>
              </button>
            </div>
          ` : `
            <span class="badge-chip badge-blue">وضع القراءة (بدون عدّاد)</span>
          `}

          <button class="pager-nav-btn" data-action="ziker-next" ${pageIndex >= ziker.arr.length - 1 ? 'disabled' : ''}>التالي</button>
        </div>
      </div>
    `;
  }

  function renderMoshafScreen(refs) {
    // Replicates NewPartQuranScreen (Spec 001 §4.3) — respects dynamic SettingBloc font size (fixes G2!)
    const blocks = refs.map((ref) => {
      const surah = DATA.QURAN_DB[ref.surahNumber];
      if (!surah) return '';
      const showBismillah = ref.startAyah === 1 && ref.surahNumber !== 1 && ref.surahNumber !== 9;
      let versesHtml = '';

      for (let a = ref.startAyah; a <= ref.endAyah; a++) {
        let verseText = surah.verses[a] || '';
        // Strip package:quran concatenated Basmala prefix from Ayah 1
        if (a === 1 && showBismillah && verseText.startsWith(DATA.BISMILLAH)) {
          verseText = verseText.slice(DATA.BISMILLAH.length).trim();
        }
        versesHtml += `
          <span>${escapeHtml(verseText)}</span>
          <span class="ayah-marker" title="آية ${ArabicUtils.toArabicDigits(a)}">
            <span class="ayah-marker-glyph">۝</span>
            <span class="ayah-marker-num">${ArabicUtils.toArabicDigits(a)}</span>
          </span>
        `;
      }

      const rangeLabel = ref.startAyah === ref.endAyah
        ? `آية ${ArabicUtils.toArabicDigits(ref.startAyah)}`
        : `الآيات ${ArabicUtils.toArabicDigits(ref.startAyah)} – ${ArabicUtils.toArabicDigits(ref.endAyah)}`;

      return `
        <div class="moshaf-paper">
          <div class="surah-ornate-header">سورة ${surah.nameAr} • ${rangeLabel}</div>
          ${showBismillah ? `<div class="bismillah-header">${DATA.BISMILLAH}</div>` : ''}
          <div class="moshaf-verses">${versesHtml}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">عرض المصحف الشريف</div>
          <div class="app-bar-subtitle">الآيات المحددة فقط • حجم الخط ${ArabicUtils.toArabicDigits(state.settings.fontSize)}</div>
        </div>
        <button class="icon-btn" data-action="open-settings" title="تغيير حجم الخط">أ</button>
      </div>
      <div class="screen-scroll">
        ${blocks}
      </div>
    `;
  }

  function renderTasbeehScreen() {
    const dhikrs = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله'];
    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">المسبحة الإلكترونية</div>
          <div class="app-bar-subtitle">اضغط في أي مكان للتسبيح</div>
        </div>
        <button class="icon-btn" data-action="reset-tasbeeh" title="تصفير العدّاد">↺</button>
      </div>
      <div class="tasbeeh-surface" data-action="tap-tasbeeh">
        <div class="tasbeeh-dhikr-pills">
          ${dhikrs.map((d) => `
            <button class="dhikr-pill ${state.tasbeeh.dhikr === d ? 'active' : ''}" data-action="select-dhikr" data-dhikr="${d}">${d}</button>
          `).join('')}
        </div>
        <div class="tasbeeh-orb" id="tasbeehOrb">
          <div class="tasbeeh-count">${ArabicUtils.toArabicDigits(state.tasbeeh.count)}</div>
          <div style="font-size:14px;opacity:0.92;margin-top:4px;">${state.tasbeeh.dhikr}</div>
        </div>
        <div style="font-size:12px;color:var(--text-secondary);">الهدف الشائع: ٣٣ أو ١٠٠ مرة • التصفير من الأعلى</div>
      </div>
    `;
  }

  /* ================= Books Module (Spec 002) ================= */
  function renderBooksScreen() {
    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">الكتب والدروس</div>
          <div class="app-bar-subtitle">مجلدات اختيارية • صوتي ومرئي من الخادم</div>
        </div>
        <button class="icon-btn" data-action="open-search-books" title="بحث في الكتب">🔍</button>
      </div>
      <div class="screen-scroll">
        ${state.prayer.offlineMode ? `
          <div class="alert-banner info">
            <span>📦</span>
            <span>وضع عدم الاتصال: يتم عرض فهرس الكتب من الذاكرة المحلية المخزّنة (آخر مزامنة اليوم).</span>
          </div>
        ` : ''}
        <div class="list-stack">
          ${DATA.BOOKS_CATALOG.map((book) => {
            const hasVolumes = book.volumes && book.volumes.length > 0;
            const totalSessions = getAllBookSessionsCount(book);
            return `
              <div class="book-card" data-action="open-book" data-book-id="${book.id}">
                <div class="book-cover" style="background:${book.coverGradient}">
                  <span>${escapeHtml(book.title.slice(0, 26))}</span>
                </div>
                <div class="item-body">
                  <div class="item-title">${escapeHtml(book.title)}</div>
                  <div class="item-meta">${escapeHtml(book.authorName)}</div>
                  <div class="book-badges-row">
                    ${hasVolumes
                      ? `<span class="badge-chip badge-teal">📂 ${ArabicUtils.toArabicDigits(book.volumes.length)} مجلدات</span>`
                      : `<span class="badge-chip badge-amber">⚡ بدون مجلدات (دروس مباشرة)</span>`}
                    <span class="badge-chip badge-gray">🎓 ${ArabicUtils.toArabicDigits(totalSessions)} درس</span>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderBookVolumesScreen(bookId) {
    const book = DATA.BOOKS_CATALOG.find((b) => b.id === bookId);
    if (!book) return `<div class="empty-state">الكتاب غير موجود</div>`;
    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">${escapeHtml(book.title)}</div>
          <div class="app-bar-subtitle">المجلدات (${ArabicUtils.toArabicDigits(book.volumes.length)})</div>
        </div>
      </div>
      <div class="screen-scroll">
        <div class="alert-banner info" style="margin-bottom:12px;">
          <span>📂</span>
          <span>هذا الكتاب يحتوي على مجلدات (<code>volumes.isNotEmpty</code>) — اختر مجلداً لعرض دروسه.</span>
        </div>
        <div class="list-stack">
          ${book.volumes.map((vol) => `
            <div class="ziker-list-item" data-action="open-volume" data-book-id="${book.id}" data-volume-id="${vol.id}">
              <div class="order-badge">${ArabicUtils.toArabicDigits(vol.order)}</div>
              <div class="item-body">
                <div class="item-title">${escapeHtml(vol.title)}</div>
                <div class="item-meta">
                  <span>🎓 ${ArabicUtils.toArabicDigits(vol.sessions.length)} مجالس / دروس</span>
                </div>
              </div>
              <span style="color:var(--primary);font-weight:800;">‹</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderBookSessionsScreen(bookId, volumeId) {
    const book = DATA.BOOKS_CATALOG.find((b) => b.id === bookId);
    if (!book) return `<div class="empty-state">الكتاب غير موجود</div>`;
    const volume = volumeId ? (book.volumes || []).find((v) => v.id === volumeId) : null;
    const sessions = getBookScopeSessions(book, volumeId);

    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">${escapeHtml(volume ? volume.title : book.title)}</div>
          <div class="app-bar-subtitle">${volume ? escapeHtml(book.title) : 'دروس مباشرة (تم تخطي شاشة المجلدات تلقائياً)'}</div>
        </div>
      </div>
      <div class="screen-scroll">
        <div class="list-stack">
          ${sessions.map((s) => `
            <div class="ziker-list-item" data-action="open-session" data-book-id="${book.id}" data-volume-id="${volumeId || ''}" data-session-id="${s.id}">
              <div class="order-badge">${ArabicUtils.toArabicDigits(s.order)}</div>
              <div class="item-body">
                <div class="item-title">${escapeHtml(s.title)}</div>
                <div class="item-meta">
                  ${s.audioUrl ? `<span class="badge-chip badge-teal">🎧 صوتي</span>` : ''}
                  ${s.videoUrl ? `<span class="badge-chip badge-purple">🎬 مرئي</span>` : ''}
                  ${s.summaryOrContent ? `<span class="badge-chip badge-gray">📄 نص</span>` : ''}
                  ${s.durationSeconds ? `<span>⏱ ${ArabicUtils.formatDurationAr(s.durationSeconds)}</span>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderSessionDetailScreen(params) {
    const book = DATA.BOOKS_CATALOG.find((b) => b.id === params.bookId);
    const volume = params.volumeId ? (book.volumes || []).find((v) => v.id === params.volumeId) : null;
    const playlist = getBookScopeSessions(book, params.volumeId);
    const idx = playlist.findIndex((s) => s.id === params.sessionId);
    const session = playlist[idx] || playlist[0];
    if (!session) return `<div class="empty-state">الدرس غير موجود</div>`;

    const hasAudio = Boolean(session.audioUrl);
    const hasVideo = Boolean(session.videoUrl);
    const hasBoth = hasAudio && hasVideo;
    const maxDur = session.durationSeconds || 1200;
    const activeUrl = state.player.mode === 'video' ? session.videoUrl : session.audioUrl;

    const showStreamError = state.prayer.offlineMode || state.player.error;

    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">${escapeHtml(session.title)}</div>
          <div class="app-bar-subtitle">${escapeHtml(book.title)}${volume ? ` › ${escapeHtml(volume.title)}` : ''}</div>
        </div>
        <button class="icon-btn" data-action="open-settings" title="حجم الخط">أ</button>
      </div>
      <div class="screen-scroll">
        ${hasBoth ? `
          <div class="media-segment">
            <button class="${state.player.mode === 'audio' ? 'active' : ''}" data-action="player-mode" data-mode="audio">🎧 تسجيل صوتي</button>
            <button class="${state.player.mode === 'video' ? 'active' : ''}" data-action="player-mode" data-mode="video">🎬 درس مرئي</button>
          </div>
        ` : ''}

        ${(hasAudio || hasVideo) ? `
          <div class="player-card">
            ${showStreamError ? `
              <div class="alert-banner danger" style="margin-bottom:10px;">
                <span>⚠️</span>
                <div style="flex:1;">
                  <div>تعذر تشغيل الملف من الخادم، تأكد من اتصال الإنترنت.</div>
                  <button class="pager-nav-btn" style="margin-top:6px;" data-action="player-retry">إعادة المحاولة</button>
                </div>
              </div>
            ` : ''}

            ${state.player.mode === 'video' && hasVideo ? `
              <div class="video-surface">
                <canvas id="simVideoCanvas"></canvas>
                <div class="video-overlay-info">
                  <div style="font-size:28px;">${state.player.isPlaying ? '🎬' : '▶️'}</div>
                  <div style="font-size:12px;font-weight:700;margin-top:4px;">${escapeHtml(session.title)}</div>
                  <div style="font-size:10px;opacity:0.8;">${state.player.isPlaying ? 'جاري البث من الخادم…' : 'متوقف مؤقتاً'} • ${state.player.speed}x</div>
                </div>
              </div>
            ` : `
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                <span style="font-size:13px;font-weight:700;">🎧 مشغّل الصوت داخل التطبيق</span>
                <span class="badge-chip badge-amber">${state.player.isPlaying ? 'يعمل الآن' : 'متوقف'}</span>
              </div>
            `}

            <div class="player-progress-row">
              <span id="playerCurTime">${ArabicUtils.formatDurationAr(state.player.currentSec)}</span>
              <input id="playerSeekSlider" type="range" min="0" max="${maxDur}" value="${Math.floor(state.player.currentSec)}" data-action="player-seek" />
              <span>${ArabicUtils.formatDurationAr(maxDur)}</span>
            </div>

            <div class="player-controls">
              <button class="player-btn" data-action="player-speed">${state.player.speed}x</button>
              <button class="player-btn" data-action="player-skip" data-delta="-10">-10s</button>
              <button class="player-btn play-main" data-action="player-toggle">${state.player.isPlaying ? '⏸' : '▶'}</button>
              <button class="player-btn" data-action="player-skip" data-delta="15">+15s</button>
              ${state.player.mode === 'video'
                ? `<button class="player-btn" data-action="player-mute">${state.player.muted ? '🔇' : '🔊'}</button>`
                : `<button class="player-btn" data-action="player-sim-err" title="محاكاة خطأ شبكة">⚡</button>`}
            </div>

            <div class="server-url-pill" title="${escapeHtml(activeUrl || '')}">Server: ${escapeHtml(activeUrl || '')}</div>
          </div>
        ` : `
          <div class="alert-banner info">
            <span>📄</span>
            <span>درس نصي فقط — لا يتم إظهار أزرار الصوت أو الفيديو غير المتوفرة.</span>
          </div>
        `}

        ${playlist.length > 1 ? `
          <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:12px;">
            <button class="pager-nav-btn" style="flex:1;" data-action="session-nav" data-dir="-1" ${idx <= 0 ? 'disabled' : ''}>‹ الدرس السابق</button>
            <button class="pager-nav-btn" style="flex:1;" data-action="session-nav" data-dir="1" ${idx >= playlist.length - 1 ? 'disabled' : ''}>الدرس التالي ›</button>
          </div>
        ` : ''}

        ${session.summaryOrContent ? `
          <div style="background:#FFFDF9;border:1px solid #E5E7EB;border-radius:14px;padding:14px;">
            <div style="font-size:12px;font-weight:800;color:var(--primary);margin-bottom:8px;">ملخص ومتن الدرس</div>
            <div class="hadith-matn">${ArabicUtils.renderSpansText(session.summaryOrContent)}</div>

            ${session.quranReferences && session.quranReferences.length > 0 ? `
              <button class="quran-cta-btn" data-action="open-moshaf-session" data-book-id="${book.id}" data-volume-id="${params.volumeId || ''}" data-session-id="${session.id}">
                <span>📖</span>
                <span>قراءة الآيات في القرآن</span>
              </button>
            ` : ''}

            ${session.footnotes ? `
              <hr class="dashed-divider" />
              <div class="isnad-box">${ArabicUtils.renderSpansText(session.footnotes)}</div>
            ` : ''}
          </div>
        ` : ''}

        ${book.pdfDownloadUrl ? `
          <a href="${escapeHtml(book.pdfDownloadUrl)}" target="_blank" rel="noopener" class="quran-cta-btn" style="text-decoration:none;margin-top:12px;background:#fff;">
            <span>📥</span>
            <span>رابط تحميل الكتاب PDF (خارجي)</span>
          </a>
        ` : ''}
      </div>
    `;
  }

  /* ================= Unified Search Screen (Spec 003) ================= */
  function renderSearchScreen() {
    const index = UnifiedSearchEngine.buildIndex(DATA, state.search.booksCached);
    const res = UnifiedSearchEngine.search(index, state.search.query, state.search.scope);
    const suggestions = ['الاربعون', 'الكرسي', 'عرفة', 'الوتر', 'السفر', 'مغفرة'];

    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">البحث الشامل</div>
          <div class="app-bar-subtitle">الأذكار + الكتب والمجلدات والدروس</div>
        </div>
      </div>

      <div class="search-input-wrap">
        <div class="search-box">
          <span>🔍</span>
          <input id="unifiedSearchInput" type="text" value="${escapeHtml(state.search.query)}" placeholder="ابحث بدون تشكيل أو همزات (مثل: الاربعون، عرفة)..." />
          <button id="clearSearchBtn" style="border:none;background:transparent;cursor:pointer;font-size:15px;display:${state.search.query ? 'inline' : 'none'};" data-action="clear-search">✕</button>
        </div>
        <div class="scope-chips">
          <button class="scope-chip ${state.search.scope === 'all' ? 'active' : ''}" data-action="search-scope" data-scope="all">الكل</button>
          <button class="scope-chip ${state.search.scope === 'azkar' ? 'active' : ''}" data-action="search-scope" data-scope="azkar">الأذكار</button>
          <button class="scope-chip ${state.search.scope === 'books' ? 'active' : ''}" data-action="search-scope" data-scope="books">الكتب</button>
        </div>
      </div>

      <div class="screen-scroll" id="searchResultsArea">
        ${renderSearchResultsInner(res, suggestions)}
      </div>
    `;
  }

  function renderSearchResultsInner(res, suggestions) {
    if (res.status === 'idle') {
      return `
        <div class="empty-state">
          <div style="font-size:32px;margin-bottom:6px;">🔎</div>
          <div style="font-weight:700;color:var(--text-primary);margin-bottom:8px;">جرّب البحث الموحّد بتطبيع العربية</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:10px;">
            ${suggestions.map((s) => `<button class="dhikr-pill" data-action="search-preset" data-q="${s}">${s}</button>`).join('')}
          </div>
        </div>
      `;
    }

    if (res.status === 'too_short') {
      return `<div class="empty-state">أدخل حرفين على الأقل للبحث (<code>SearchQueryTooShortState</code>)</div>`;
    }

    if (res.status === 'empty') {
      return `<div class="empty-state">لا توجد نتائج مطابقة لـ «${escapeHtml(state.search.query)}» في نطاق البحث المحدد.</div>`;
    }

    return `
      <div style="font-size:11.5px;color:var(--text-secondary);margin-bottom:6px;">
        تم العثور على <strong>${ArabicUtils.toArabicDigits(res.total)}</strong> نتيجة مرتبة حسب الأولوية
      </div>
      ${res.groups.map((g) => `
        <div class="search-group-header">
          <span>${g.meta.label}</span>
          <span class="badge-chip ${g.meta.badgeClass}">${ArabicUtils.toArabicDigits(g.items.length)}</span>
        </div>
        ${g.items.map((item) => {
          if (item.kind === 'ziker') {
            return `
              <div class="search-result-card" data-action="search-open-ziker" data-ziker-id="${item.ziker.id}" data-type="${item.type}" data-page="${item.hadithIndex}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                  <span class="badge-chip ${item.meta.badgeClass}">${item.meta.label}</span>
                  <span style="font-size:11px;color:var(--text-secondary);">${item.categoryTitle}</span>
                </div>
                <div style="font-size:13.5px;line-height:1.65;">${item.snippetHtml}</div>
              </div>
            `;
          }
          const breadcrumb = item.volume ? `${item.book.title} › ${item.volume.title}` : item.book.title;
          return `
            <div class="search-result-card" data-action="search-open-book-res" data-book-id="${item.book.id}" data-volume-id="${item.volume ? item.volume.id : ''}" data-session-id="${item.session ? item.session.id : ''}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                <span class="badge-chip ${item.meta.badgeClass}">${item.meta.label}</span>
                <div style="display:flex;gap:4px;">
                  ${item.session && item.session.audioUrl ? `<span class="badge-chip badge-teal">🎧</span>` : ''}
                  ${item.session && item.session.videoUrl ? `<span class="badge-chip badge-purple">🎬</span>` : ''}
                </div>
              </div>
              <div style="font-size:13.5px;line-height:1.65;">${item.snippetHtml}</div>
              ${item.field !== 'bookTitle' ? `<div style="font-size:11px;color:var(--text-secondary);margin-top:4px;">📚 ${escapeHtml(breadcrumb)}</div>` : ''}
            </div>
          `;
        }).join('')}
      `).join('')}
    `;
  }

  /* ================= Prayer Times Screen (Spec 004) ================= */
  function renderPrayerTimesScreen() {
    const sched = PrayerTimesEngine.computeSchedule({
      ...state.prayer,
      realNowMs: Date.now()
    });
    const todayH = HijriCalendarEngine.gregorianToHijri(
      TODAY_GREGORIAN.year,
      TODAY_GREGORIAN.month,
      TODAY_GREGORIAN.day,
      state.calendar.hijriOffsetDays
    );
    const todayM = HijriCalendarEngine.formatMiladyAr(
      TODAY_GREGORIAN.year,
      TODAY_GREGORIAN.month,
      TODAY_GREGORIAN.day
    );

    const driftAbs = Math.abs(sched.clockOffsetMin);
    const driftLabel = driftAbs >= 60
      ? `${ArabicUtils.toArabicDigits((driftAbs / 60).toFixed(1))} ساعة`
      : `${ArabicUtils.toArabicDigits(driftAbs)} دقيقة`;

    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">مواقيت الصلاة</div>
          <div class="app-bar-subtitle">${sched.placeName} • ${sched.ianaTimezone}</div>
        </div>
        <button class="icon-btn" data-action="open-prayer-settings" title="إعدادات المواقيت والتوقيت الصيفي">🎛️</button>
      </div>

      <div class="screen-scroll">
        ${sched.isClockDrifted ? `
          <div class="alert-banner warn">
            <span>⚠️</span>
            <span>توقيت جهازك غير مضبوط بفارق ${driftLabel} — تم تصحيح العدّ التنازلي تلقائياً عبر <code>TimeSyncService (UTC)</code>.</span>
          </div>
        ` : ''}

        ${sched.deviceTzMismatch ? `
          <div class="alert-banner info">
            <span>🌍</span>
            <span>المنطقة الزمنية للهاتف (${sched.deviceTimezone}) تختلف عن موقعك — تُعرض المواقيت بتوقيت الموقع (${sched.ianaTimezone}).</span>
          </div>
        ` : ''}

        ${state.prayer.offlineMode ? `
          <div class="alert-banner info">
            <span>📡</span>
            <span>وضع عدم الاتصال: ${sched.sourceLabel}</span>
          </div>
        ` : ''}

        ${(sched.dstMode !== 'auto' || sched.hasAnyTune) ? `
          <div class="alert-banner warn" style="background:#E8F5E9;border-color:#66BB6A;color:#1B5E20;">
            <span>⚙️</span>
            <span>
              تعديل يدوي نشط:
              ${sched.dstMode === 'summerPlus1' ? 'التوقيت الصيفي +١ ساعة (يدوي)' : ''}
              ${sched.dstMode === 'winterMinus1' ? 'التوقيت الشتوي -١ ساعة (يدوي)' : ''}
              ${sched.hasAnyTune ? ' • تعديل دقائق مخصص' : ''}
            </span>
          </div>
        ` : ''}

        <div class="next-prayer-hero">
          <div style="font-size:12px;opacity:0.9;">
            ${todayH.formattedAr} ${state.calendar.hijriOffsetDays !== 0 ? `(تعديل ${ArabicUtils.toArabicDigits(state.calendar.hijriOffsetDays > 0 ? '+' + state.calendar.hijriOffsetDays : state.calendar.hijriOffsetDays)})` : ''} • ${todayM}
          </div>
          <div style="font-size:14px;margin-top:6px;">
            الصلاة القادمة: <strong>${sched.nextSlot.nameAr}${sched.isTomorrowFajr ? ' (غداً)' : ''}</strong>
            — ${sched.nextSlot.wallClockStr}
          </div>
          <div class="countdown-clock" id="livePrayerCountdown">${sched.countdownStr}</div>
          <div style="font-size:11px;opacity:0.86;">
            ${sched.methodNameAr} • مذهب العصر: ${state.prayer.asrMadhab === 'hanafi' ? 'الحنفي' : 'الجمهور'}
          </div>
          ${sched.simulateDstNight && sched.isTomorrowFajr ? `
            <div style="margin-top:8px;background:rgba(255,183,77,0.22);border-radius:8px;padding:4px 8px;font-size:11px;">
              🌙 ليلة التحوّل للتوقيت الصيفي (+٣ غداً): فجر الغد الفعلي محسوب بدقة UTC!
            </div>
          ` : ''}
        </div>

        <div class="list-stack">
          ${sched.todaySlots.map((slot) => {
            const isNext = !sched.isTomorrowFajr && sched.nextSlot.key === slot.key;
            return `
              <div class="prayer-row ${isNext ? 'next' : ''}">
                <div class="prayer-row-name">
                  <span>${slot.isPrayer ? '🕌' : '🌅'}</span>
                  <span>${slot.nameAr}</span>
                  ${isNext ? `<span class="badge-chip badge-teal">القادمة</span>` : ''}
                  ${slot.tune !== 0 ? `<span class="badge-chip badge-amber">${slot.tune > 0 ? '+' : ''}${ArabicUtils.toArabicDigits(slot.tune)} د</span>` : ''}
                </div>
                <div style="text-align:left;">
                  <div class="prayer-row-time">${slot.wallClockStr}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <button class="quran-cta-btn" style="margin-top:12px;" data-action="open-prayer-settings">
          <span>🎛️</span>
          <span>ضبط التوقيت الصيفي وطريقة الحساب وتعديل الدقائق</span>
        </button>
      </div>
    `;
  }

  /* ================= Hijri & Milady Calendar Screen (Spec 005) ================= */
  function renderCalendarScreen() {
    const cal = state.calendar;
    const todayH = HijriCalendarEngine.gregorianToHijri(
      TODAY_GREGORIAN.year,
      TODAY_GREGORIAN.month,
      TODAY_GREGORIAN.day,
      cal.hijriOffsetDays
    );
    const todayM = HijriCalendarEngine.formatMiladyAr(
      TODAY_GREGORIAN.year,
      TODAY_GREGORIAN.month,
      TODAY_GREGORIAN.day
    );
    const todayWd = HijriCalendarEngine.WEEKDAYS_AR_SAT_FIRST[
      HijriCalendarEngine.getSatFirstWeekday(TODAY_GREGORIAN.year, TODAY_GREGORIAN.month, TODAY_GREGORIAN.day)
    ];

    const grid = HijriCalendarEngine.buildMonthGrid({
      mode: cal.mode,
      year: cal.focusYear,
      month: cal.focusMonth,
      offsetDays: cal.hijriOffsetDays,
      todayGregorian: TODAY_GREGORIAN
    });

    const sel = cal.selectedDay;
    const selH = HijriCalendarEngine.gregorianToHijri(sel.gYear, sel.gMonth, sel.gDay, cal.hijriOffsetDays);
    const selWdIdx = HijriCalendarEngine.getSatFirstWeekday(sel.gYear, sel.gMonth, sel.gDay);
    const selOccasions = HijriCalendarEngine.getOccasions(selH, selWdIdx);
    const hasHajjLink = selOccasions.some((o) => o.linkedZikerType === 3);

    return `
      <div class="app-bar">
        <button class="icon-btn" data-action="back">➜</button>
        <div class="app-bar-title-wrap">
          <div class="app-bar-title">التقويم الهجري والميلادي</div>
          <div class="app-bar-subtitle">يعمل ١٠٠٪ بدون إنترنت (أم القرى)</div>
        </div>
        <button class="icon-btn" data-action="open-date-converter" title="محوّل التاريخ">⇄</button>
        <button class="icon-btn" data-action="open-hijri-adjust" title="تعديل التاريخ الهجري ±٢">🌙</button>
      </div>

      <div class="screen-scroll">
        <div class="calendar-today-card">
          <div>
            <div style="font-size:13px;font-weight:800;">${todayWd}، ${todayH.formattedAr}</div>
            <div style="font-size:11.5px;opacity:0.9;">${todayM}${cal.hijriOffsetDays !== 0 ? ` • تعديل الهجري: ${cal.hijriOffsetDays > 0 ? '+' : ''}${ArabicUtils.toArabicDigits(cal.hijriOffsetDays)}` : ''}</div>
          </div>
          <button class="pager-nav-btn" data-action="cal-today">اليوم</button>
        </div>

        <div class="cal-mode-bar">
          <button class="${cal.mode === 'hijri' ? 'active' : ''}" data-action="cal-mode" data-mode="hijri">التقويم الهجري</button>
          <button class="${cal.mode === 'milady' ? 'active' : ''}" data-action="cal-mode" data-mode="milady">التقويم الميلادي</button>
        </div>

        <div class="cal-nav-header">
          <button class="pager-nav-btn" data-action="cal-prev">السابق</button>
          <div style="text-align:center;">
            <div style="font-size:14px;font-weight:800;color:var(--primary-dark);">${grid.titleAr}</div>
            <div style="font-size:11px;color:var(--text-secondary);">${grid.subtitleAr}</div>
          </div>
          <button class="pager-nav-btn" data-action="cal-next">التالي</button>
        </div>

        <div class="cal-grid-wrap">
          <div class="cal-weekdays">
            ${HijriCalendarEngine.WEEKDAYS_SHORT_SAT_FIRST.map((w) => `<div>${w}</div>`).join('')}
          </div>
          <div class="cal-days-grid">
            ${grid.cells.map((cell) => {
              if (!cell) return `<div class="cal-cell empty"></div>`;
              const isSelected = cell.gYear === sel.gYear && cell.gMonth === sel.gMonth && cell.gDay === sel.gDay;
              const mainNum = cal.mode === 'hijri' ? cell.hijri.day : cell.gDay;
              const subNum = cal.mode === 'hijri' ? cell.gDay : cell.hijri.day;
              const dotTypes = Array.from(new Set(cell.occasions.map((o) => o.type))).slice(0, 3);
              return `
                <div class="cal-cell ${cell.isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}"
                     data-action="cal-select-day" data-gy="${cell.gYear}" data-gm="${cell.gMonth}" data-gd="${cell.gDay}">
                  <div class="cal-main-num">${ArabicUtils.toArabicDigits(mainNum)}</div>
                  <div class="cal-sub-num">${ArabicUtils.toArabicDigits(subNum)}</div>
                  <div class="cal-dots">
                    ${dotTypes.map((t) => `<span class="cal-dot ${t}"></span>`).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="selected-day-card">
          <div style="font-size:13.5px;font-weight:800;color:var(--primary-dark);margin-bottom:4px;">
            ${HijriCalendarEngine.WEEKDAYS_AR_SAT_FIRST[selWdIdx]}، ${selH.formattedAr}
          </div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;">
            الموافق: ${HijriCalendarEngine.formatMiladyAr(sel.gYear, sel.gMonth, sel.gDay)}
          </div>
          ${selOccasions.length > 0 ? `
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${selOccasions.map((o) => {
                const cls = o.type === 'eid' ? 'badge-purple' : o.type === 'fasting' ? 'badge-teal' : o.type === 'hajj' ? 'badge-blue' : 'badge-amber';
                return `<span class="badge-chip ${cls}">✦ ${o.title}</span>`;
              }).join('')}
            </div>
          ` : `<div style="font-size:12px;color:var(--text-secondary);">لا توجد مناسبة إسلامية محددة في هذا اليوم.</div>`}

          ${hasHajjLink ? `
            <button class="quran-cta-btn" style="margin-top:10px;" data-action="nav-type-3">
              <span>🕋</span>
              <span>افتح دليل الحج والمناسك</span>
            </button>
          ` : ''}
        </div>

        <div style="display:flex;gap:6px;margin-top:10px;">
          <button class="pager-nav-btn" style="flex:1;" data-action="cal-jump-dhulhijjah">جرّب ذو الحجة (عرفة والعيد)</button>
          <button class="pager-nav-btn" style="flex:1;" data-action="cal-jump-ramadan">جرّب شهر رمضان</button>
        </div>
      </div>
    `;
  }

  /* ================= Phone Modal Sheets ================= */
  function renderActiveSheet() {
    if (!state.activeSheet) return '';

    if (state.activeSheet === 'settings') {
      return `
        <div class="phone-sheet-backdrop" data-action="close-sheet">
          <div class="phone-sheet" onclick="event.stopPropagation()">
            <div class="sheet-handle"></div>
            <h3 style="font-size:15px;margin-bottom:12px;color:var(--primary-dark);">⚙️ إعدادات القراءة والتطبيق</h3>
            <div class="form-field">
              <label>حجم خط الأذكار والمصحف والدروس (<code>SettingBloc</code>)</label>
              <div class="scope-chips">
                <button class="scope-chip ${state.settings.fontSize === 20 ? 'active' : ''}" data-action="set-font" data-size="20">صغير (٢٠)</button>
                <button class="scope-chip ${state.settings.fontSize === 22 ? 'active' : ''}" data-action="set-font" data-size="22">متوسط (٢٢)</button>
                <button class="scope-chip ${state.settings.fontSize === 24 ? 'active' : ''}" data-action="set-font" data-size="24">كبير (٢٤)</button>
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid #eee;">
              <span style="font-size:13px;font-weight:700;">الانتقال التلقائي بعد إتمام العدّاد</span>
              <input type="checkbox" ${state.settings.autoAdvance ? 'checked' : ''} data-action="toggle-autoadvance" />
            </div>
            <button class="primary-action-btn" style="margin-top:10px;" data-action="close-sheet">حفظ وإغلاق</button>
          </div>
        </div>
      `;
    }

    if (state.activeSheet === 'prayer_settings') {
      const p = state.prayer;
      return `
        <div class="phone-sheet-backdrop" data-action="close-sheet">
          <div class="phone-sheet" onclick="event.stopPropagation()">
            <div class="sheet-handle"></div>
            <h3 style="font-size:15px;margin-bottom:12px;color:var(--primary-dark);">🎛️ إعدادات مواقيت الصلاة (Spec 004)</h3>

            <div class="form-field">
              <label>التوقيت الصيفي (DST Override)</label>
              <div class="scope-chips">
                <button class="scope-chip ${p.dstMode === 'auto' ? 'active' : ''}" data-action="set-dst" data-dst="auto">تلقائي</button>
                <button class="scope-chip ${p.dstMode === 'summerPlus1' ? 'active' : ''}" data-action="set-dst" data-dst="summerPlus1">صيفي (+١ س)</button>
                <button class="scope-chip ${p.dstMode === 'winterMinus1' ? 'active' : ''}" data-action="set-dst" data-dst="winterMinus1">شتوي (-١ س)</button>
              </div>
            </div>

            <div class="form-field">
              <label>طريقة الحساب</label>
              <select id="prayerMethodSelect">
                ${Object.entries(PrayerTimesEngine.CALC_METHODS).map(([k, v]) => `
                  <option value="${k}" ${p.calcMethod === k ? 'selected' : ''}>${v.nameAr}</option>
                `).join('')}
              </select>
            </div>

            <div class="form-field">
              <label>مذهب صلاة العصر</label>
              <div class="scope-chips">
                <button class="scope-chip ${p.asrMadhab === 'shafi' ? 'active' : ''}" data-action="set-madhab" data-madhab="shafi">الجمهور (الشافعي/المالكي/الحنبلي)</button>
                <button class="scope-chip ${p.asrMadhab === 'hanafi' ? 'active' : ''}" data-action="set-madhab" data-madhab="hanafi">الحنفي</button>
              </div>
            </div>

            <div class="form-field">
              <label>تعديل الدقائق لكل صلاة (مطابقة المسجد المحلي ±٣٠ د)</label>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
                ${[
                  ['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'],
                  ['maghrib', 'المغرب'], ['isha', 'العشاء'], ['sunrise', 'الشروق']
                ].map(([k, lbl]) => `
                  <div style="background:#F5F5F5;padding:6px;border-radius:8px;text-align:center;">
                    <div style="font-size:11px;font-weight:700;">${lbl}</div>
                    <input type="number" min="-30" max="30" value="${p.tuneMinutes[k] || 0}" data-tune-key="${k}" style="margin-top:4px;text-align:center;padding:4px;" />
                  </div>
                `).join('')}
              </div>
            </div>

            <button class="primary-action-btn" data-action="close-sheet">تطبيق وحفظ</button>
          </div>
        </div>
      `;
    }

    if (state.activeSheet === 'hijri_adjust') {
      const off = state.calendar.hijriOffsetDays;
      return `
        <div class="phone-sheet-backdrop" data-action="close-sheet">
          <div class="phone-sheet" onclick="event.stopPropagation()">
            <div class="sheet-handle"></div>
            <h3 style="font-size:15px;margin-bottom:6px;color:var(--primary-dark);">🌙 تعديل التاريخ الهجري (رؤية الهلال)</h3>
            <p style="font-size:12px;color:var(--text-secondary);margin-bottom:12px;">
              يُحفظ هذا التعديل كمصدر موحّد ينعكس فوراً على شاشة التقويم وشاشة مواقيت الصلاة والمحوّل.
            </p>
            <div style="display:flex;gap:6px;margin-bottom:14px;">
              {offsets}
            </div>
            <button class="primary-action-btn" data-action="close-sheet">تم</button>
          </div>
        </div>
      `.replace('{offsets}', [-2, -1, 0, 1, 2].map((v) => `
        <button class="scope-chip ${off === v ? 'active' : ''}" data-action="set-hijri-offset" data-offset="${v}">
          ${v > 0 ? `+${ArabicUtils.toArabicDigits(v)}` : ArabicUtils.toArabicDigits(v)}
        </button>
      `).join(''));
    }

    if (state.activeSheet === 'date_converter') {
      const cal = state.calendar;
      let outputHtml = '';
      if (cal.converterDir === 'm2h') {
        const [y, m, d] = cal.convMilady.split('-').map(Number);
        if (y && m && d) {
          const h = HijriCalendarEngine.gregorianToHijri(y, m, d, cal.hijriOffsetDays);
          const wd = HijriCalendarEngine.WEEKDAYS_AR_SAT_FIRST[HijriCalendarEngine.getSatFirstWeekday(y, m, d)];
          outputHtml = `<div style="font-size:16px;font-weight:800;color:var(--primary-dark);">${wd}، ${h.formattedAr}</div>`;
        }
      } else {
        const res = HijriCalendarEngine.hijriToGregorian(
          Number(cal.convHijriY),
          Number(cal.convHijriM),
          Number(cal.convHijriD),
          cal.hijriOffsetDays
        );
        outputHtml = res.error
          ? `<div style="color:var(--danger);font-weight:700;font-size:13px;">⚠️ ${res.error}</div>`
          : `<div style="font-size:16px;font-weight:800;color:var(--primary-dark);">${res.weekdayAr}، ${res.formattedAr}</div>`;
      }

      return `
        <div class="phone-sheet-backdrop" data-action="close-sheet">
          <div class="phone-sheet" onclick="event.stopPropagation()">
            <div class="sheet-handle"></div>
            <h3 style="font-size:15px;margin-bottom:10px;color:var(--primary-dark);">⇄ محوّل التاريخ (هجري ↔ ميلادي)</h3>
            <div class="cal-mode-bar">
              <button class="${cal.converterDir === 'm2h' ? 'active' : ''}" data-action="conv-dir" data-dir="m2h">ميلادي ← هجري</button>
              <button class="${cal.converterDir === 'h2m' ? 'active' : ''}" data-action="conv-dir" data-dir="h2m">هجري ← ميلادي</button>
            </div>

            ${cal.converterDir === 'm2h' ? `
              <div class="form-field">
                <label>اختر التاريخ الميلادي</label>
                <input type="date" id="convMiladyInput" value="${cal.convMilady}" />
              </div>
            ` : `
              <div style="display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:6px;margin-bottom:10px;">
                <div class="form-field">
                  <label>اليوم</label>
                  <input type="number" id="convHijriD" min="1" max="30" value="${cal.convHijriD}" />
                </div>
                <div class="form-field">
                  <label>الشهر الهجري</label>
                  <select id="convHijriM">
                    ${HijriCalendarEngine.HIJRI_MONTHS_AR.slice(1).map((name, i) => `
                      <option value="${i + 1}" ${Number(cal.convHijriM) === i + 1 ? 'selected' : ''}>${name}</option>
                    `).join('')}
                  </select>
                </div>
                <div class="form-field">
                  <label>السنة</label>
                  <input type="number" id="convHijriY" min="1356" max="1500" value="${cal.convHijriY}" />
                </div>
              </div>
            `}

            <div style="background:var(--primary-soft);border:1.5px solid var(--primary);border-radius:12px;padding:12px;text-align:center;margin-bottom:12px;">
              <div style="font-size:11px;color:var(--text-secondary);margin-bottom:4px;">النتيجة (تعمل ١٠٠٪ بدون إنترنت)</div>
              ${outputHtml}
            </div>

            <button class="primary-action-btn" data-action="close-sheet">إغلاق</button>
          </div>
        </div>
      `;
    }

    return '';
  }

  /* ================= Right Companion Inspector Renderer ================= */
  function renderInspector() {
    const body = document.getElementById('inspectorBody');
    if (!body) return;

    // Update active tab buttons
    document.querySelectorAll('.inspector-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === state.inspectorTab);
    });

    if (state.inspectorTab === 'overview') {
      body.innerHTML = `
        <div class="spec-card">
          <h3>🚀 Interactive Prototype Walkthrough <span class="badge-chip badge-teal">Specs 001 → 005</span></h3>
          <p>
            هذا النموذج التفاعلي يحاكي التطبيق الكامل <strong>صحيح الأذكار (Sahih Azkar)</strong> بهوية Flutter الفعلية (<code>#00695C</code>، RTL، خط <code>Scheherazade New</code>) ويوضح عملياً كيف تتكامل الوحدات الخمس معاً. اضغط على أي سيناريو أدناه لتجربته فوراً داخل شاشة الهاتف:
          </p>
          <div class="arch-grid">
            <div class="arch-box" style="cursor:pointer;" data-scenario="moshaf">
              <div class="arch-box-title">1. الأذكار + المصحف + الحواشي</div>
              <div class="arch-box-desc">افتح أذكار الصباح وشاهد <code>SpansTextWidget</code> للحواشي العلوية <code>(١)</code> وزر <strong>قراءة الآيات في القرآن</strong> مع تجريد البسملة وعلامة <code>۝</code>.</div>
            </div>
            <div class="arch-box" style="cursor:pointer;" data-scenario="books_with_vol">
              <div class="arch-box-title">2. كتاب بمجلدات (مجلدات → دروس)</div>
              <div class="arch-box-desc">افتح سلسلة الأربعون لتجربة التفرّع <code>Book → BookVolumesScreen → BookSessionsScreen</code> ثم مشغّل الصوت والفيديو المتبادل.</div>
            </div>
            <div class="arch-box" style="cursor:pointer;" data-scenario="books_no_vol">
              <div class="arch-box-title">3. كتاب بدون مجلدات (تخطي تلقائي)</div>
              <div class="arch-box-desc">افتح كتاب «السور والآيات في الصلوات» (<code>volumes: []</code>) ليتخطى شاشة المجلدات مباشرة إلى الدروس!</div>
            </div>
            <div class="arch-box" style="cursor:pointer;" data-scenario="unified_search">
              <div class="arch-box-title">4. البحث الشامل (أذكار + كتب)</div>
              <div class="arch-box-desc">بحث موحّد بـ <code>ArabicNormalizer.normalizeWithMap</code> بدون همزات/تشكيل مع ٧ مستويات أولوية وتظليل يحافظ على الحركات.</div>
            </div>
            <div class="arch-box" style="cursor:pointer;" data-scenario="prayer_drift">
              <div class="arch-box-title">5. مواقيت الصلاة (ساعة خاطئة + صيفي)</div>
              <div class="arch-box-desc">يحاكي تقديم ساعة الهاتف <code>+3 ساعات</code> وليلة التوقيت الصيفي لتشاهد تصحيح <code>TimeSyncService</code> وتنبيه المستخدم.</div>
            </div>
            <div class="arch-box" style="cursor:pointer;" data-scenario="calendar_hajj">
              <div class="arch-box-title">6. التقويم الهجري والميلادي</div>
              <div class="arch-box-desc">يعرض شهر ذو الحجة مع القواعد الفقهية الدقيقة (استثناء ١٣ ذو الحجة من الأيام البيض والعيد/التشريق من الإثنين والخميس) وزر دليل الحج.</div>
            </div>
          </div>
        </div>

        <div class="spec-card">
          <h3>📐 Implementation Blueprint Summary</h3>
          <ul>
            <li><strong>Clean Architecture per Feature:</strong> <code>lib/features/{ziker, quran, books, prayer_times, calendar}/{data, domain, presentation}</code> + DI مركزي في <code>injection_container.dart</code>.</li>
            <li><strong>Zero Text Duplication:</strong> أذكار السفر (<code>36..46</code> و<code>65..72</code>) محفوظة مرة واحدة فقط وتُشارك عبر تقسيم المعرّفات في الأذكار اليومية والحج والعمرة، مع إزالة التكرار في البحث بـ <code>ziker.id</code>.</li>
            <li><strong>Shared Single Source of Truth:</strong> إعداد <code>hijriOffsetDays (-2..+2)</code> مشترك بين التقويم ومواقيت الصلاة، و<code>SettingBloc.fontSize</code> مشترك بين الأذكار والمصحف ودروس الكتب.</li>
            <li><strong>4-Layer Time Reliability:</strong> التخزين والمقارنة بـ UTC + عرض بتوقيت الموقع + كشف انحراف الساعة عبر HTTP <code>Date</code>/Monotonic Stopwatch + حساب محلي/كاش شهري + تعديل صيفي يدوي.</li>
          </ul>
        </div>
      `;
      return;
    }

    if (state.inspectorTab === 'data') {
      const sampleBookJson = JSON.stringify({
        id: 'b-arbaoon-series',
        title: 'سلسلة الأربعون في مناقب الخلفاء الراشدين',
        hasVolumes: true,
        volumes: [{ id: 'vol-siddiqiah', order: 1, title: 'المجلد الأول: الأربعون الصديقية', sessions: ['...'] }],
        sessions: '[] // empty when volumes present; populated directly when volumes is empty!'
      }, null, 2);

      body.innerHTML = `
        <div class="spec-card">
          <h3>🗂️ Master Ziker Catalog & Index Partitioning (Spec 001 §3.2)</h3>
          <p>جميع الأذكار تعيش في كتالوج واحد (<code>MASTER_ZIKERS</code>)، وكل وحدة تبني قائمتها عبر مصفوفة معرّفات بدون تكرار النصوص:</p>
          <div class="arch-grid">
            ${Object.entries(DATA.MODULE_PARTITIONS).map(([t, part]) => `
              <div class="arch-box">
                <div class="arch-box-title">Type ${t}: ${part.title}</div>
                <div class="partition-bar">
                  ${part.ids.map((id) => {
                    const z = DATA.MASTER_ZIKERS.find((x) => x.id === id);
                    const cls = z?.sharedTravel ? 'shared' : z?.isEmportant ? 'important' : '';
                    return `<span class="id-chip ${cls}" title="${z ? z.name : ''}">#${id}</span>`;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>
          <p style="margin-top:8px;font-size:12px;">
            <span class="id-chip shared">#36 #38 #65</span> أذكار سفر مشتركة (تظهر مرة واحدة فقط في نتائج البحث) •
            <span class="id-chip important">#47 #61 #64</span> مناسك مميزة (<code>isEmportant: true</code>)
          </p>
        </div>

        <div class="spec-card">
          <h3>📚 Books → Optional Volumes → Sessions Contract (Spec 002 §3)</h3>
          <p><code>Book.hasVolumes</code> يحدد مسار التنقل تلقائياً، و<code>Book.allSessions</code> يوحّد الفهرسة في البحث والعدادات:</p>
          <div class="code-block">${escapeHtml(sampleBookJson)}</div>
        </div>

        <div class="spec-card">
          <h3>🔎 Live State Inspector</h3>
          <div class="code-block">${escapeHtml(JSON.stringify({
            currentRoute: describeRoute(currentRoute()),
            fontSize: state.settings.fontSize,
            searchScope: state.search.scope,
            hijriOffsetDays: state.calendar.hijriOffsetDays,
            prayer: {
              deviceDriftMin: state.prayer.deviceDriftMin,
              dstMode: state.prayer.dstMode,
              offlineMode: state.prayer.offlineMode
            }
          }, null, 2))}</div>
        </div>
      `;
      return;
    }

    if (state.inspectorTab === 'strings') {
      const raw = state.stringLab.sampleText;
      const query = state.stringLab.sampleQuery;
      const stripped = ArabicUtils.removeNumberInParentheses(raw);
      const normRes = ArabicNormalizer.normalizeWithMap(stripped);
      const qNorm = ArabicNormalizer.normalizeWithMap(query).normalized;
      const match = qNorm.length >= 2 ? ArabicNormalizer.findMatch(stripped, qNorm) : null;
      const highlighted = match
        ? ArabicNormalizer.buildHighlightedHtml(stripped, match.matchStart, match.matchEnd, false)
        : escapeHtml(stripped);

      body.innerHTML = `
        <div class="spec-card">
          <h3>✍️ Live String Handling & Normalizer Lab (Spec 001 §4 & §5)</h3>
          <p style="margin-bottom:8px;">عدّل النص العربي أو كلمة البحث أدناه لتشاهد معالجة <code>SpansTextWidget</code> و<code>ArabicNormalizer.normalizeWithMap</code> لحظياً:</p>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <label style="font-size:12px;color:#94A3B8;">النص الخام (مع حواشي <code>(1)</code> وتشكيل وأرقام إنجليزية):</label>
            <input id="labRawTextInput" class="lab-input" dir="rtl" value="${escapeHtml(raw)}" />

            <label style="font-size:12px;color:#94A3B8;">كلمة البحث (جرّب بدون همزات أو تشكيل مثل <code>ايه الكرسي</code>):</label>
            <input id="labQueryInput" class="lab-input" dir="rtl" value="${escapeHtml(query)}" />
          </div>

          <div style="display:grid;grid-template-columns:1fr;gap:10px;margin-top:12px;">
            <div>
              <div style="font-size:12px;color:#5EEAD4;margin-bottom:4px;">1. مخرجات <code>SpansTextWidget</code> (حواشي علوية + أرقام عربية + إصلاح مساءً):</div>
              <div class="lab-preview-light hadith-matn" style="font-size:20px;">${ArabicUtils.renderSpansText(raw)}</div>
            </div>
            <div>
              <div style="font-size:12px;color:#5EEAD4;margin-bottom:4px;">2. بعد <code>removeNumberInParentheses()</code> (للقوائم وفهرس البحث):</div>
              <div class="lab-preview-light" style="font-size:14px;">${escapeHtml(stripped)}</div>
            </div>
            <div>
              <div style="font-size:12px;color:#5EEAD4;margin-bottom:4px;">3. نتيجة التظليل المحافظ على التشكيل (<code>normalizeWithMap</code> + trailing harakat):</div>
              <div class="lab-preview-light" style="font-size:16px;line-height:1.8;">${highlighted}</div>
              <div class="code-block" style="margin-top:6px;">normalized: "${escapeHtml(normRes.normalized)}"
queryNorm:  "${escapeHtml(qNorm)}"
matchSpan:  ${match ? `[${match.matchStart}, ${match.matchEnd}) in original vocalized string` : 'no match (min 2 chars)'}</div>
            </div>
          </div>
        </div>

        <div class="spec-card">
          <h3>📖 Moshaf Display Architecture (<code>NewPartQuranScreen</code>)</h3>
          <ul>
            <li><strong>Targeted Ranges:</strong> يعرض فقط <code>startAyah..endAyah</code> لكل <code>QuranReference</code> بدل تشتيت المستخدم بمصحف كامل.</li>
            <li><strong>Basmala Stripping:</strong> يزيل <code>_bismillahPrefix</code> من الآية ١ (في كل السور عدا الفاتحة ١ والتوبة ٩) ويعرضها في <code>_BismillahHeader</code> مستقل ومتوسط.</li>
            <li><strong>Stacked <code>_AyahEndMarker</code>:</strong> يضع الرقم العربي الشرقي متمركزاً فوق زخرفة <code>۝</code> حتى لا ينكسر التشكيل مع خط <code>scheherazade-medium</code>.</li>
          </ul>
        </div>
      `;
      return;
    }

    if (state.inspectorTab === 'simulator') {
      const p = state.prayer;
      const sched = PrayerTimesEngine.computeSchedule({ ...p, realNowMs: Date.now() });
      const naiveNeg = sched.naiveRemainingMs < 0;
      const naiveText = naiveNeg
        ? `-${PrayerTimesEngine.formatCountdown(Math.abs(sched.naiveRemainingMs))} (خطأ سالب!)`
        : PrayerTimesEngine.formatCountdown(sched.naiveRemainingMs);

      body.innerHTML = `
        <div class="spec-card">
          <h3>🕰️ Prayer Times Reliability Simulator (Spec 004)</h3>
          <p style="margin-bottom:10px;">جرّب الحالات الحرجة التي تفشل فيها تطبيقات المواقيت التقليدية وشاهد كيف يعالجها الهاتف فوراً:</p>

          <div class="sim-control-row">
            <div>
              <div style="font-size:13px;font-weight:700;">1. خطأ ساعة الهاتف المحلية (Wrong Local Time)</div>
              <div style="font-size:11.5px;color:#94A3B8;">يحاكي تقديم/تأخير ساعة الهاتف يدوياً عن توقيت الخادم UTC</div>
            </div>
            <div class="sim-btn-group">
              <button class="sim-btn ${p.deviceDriftMin === 0 ? 'active' : ''}" data-sim-drift="0">مضبوط (0)</button>
              <button class="sim-btn warn ${p.deviceDriftMin === 180 ? 'active' : ''}" data-sim-drift="180">+3 ساعات</button>
              <button class="sim-btn warn ${p.deviceDriftMin === -45 ? 'active' : ''}" data-sim-drift="-45">-45 دقيقة</button>
              <button class="sim-btn warn ${p.deviceDriftMin === 15 ? 'active' : ''}" data-sim-drift="15">+15 دقيقة</button>
            </div>
          </div>

          <div class="sim-control-row">
            <div>
              <div style="font-size:13px;font-weight:700;">2. التوقيت الصيفي اليدوي (Manual DST Override)</div>
              <div style="font-size:11.5px;color:#94A3B8;">يعدّل إزاحة العرض <code>locationOffset</code> دون إفساد حساب UTC</div>
            </div>
            <div class="sim-btn-group">
              <button class="sim-btn ${p.dstMode === 'auto' ? 'active' : ''}" data-action="set-dst" data-dst="auto">تلقائي</button>
              <button class="sim-btn warn ${p.dstMode === 'summerPlus1' ? 'active' : ''}" data-action="set-dst" data-dst="summerPlus1">صيفي +1h</button>
              <button class="sim-btn warn ${p.dstMode === 'winterMinus1' ? 'active' : ''}" data-action="set-dst" data-dst="winterMinus1">شتوي -1h</button>
            </div>
          </div>

          <div class="sim-control-row">
            <div>
              <div style="font-size:13px;font-weight:700;">3. سيناريوهات السفر وليلة التحوّل الصيفي</div>
              <div style="font-size:11.5px;color:#94A3B8;">اختبار بعد العشاء (فجر الغد الفعلي)، اختلاف المنطقة الزمنية، ووضع بدون إنترنت</div>
            </div>
            <div class="sim-btn-group">
              <button class="sim-btn warn ${p.simulateAfterIsha ? 'active' : ''}" data-sim-toggle="simulateAfterIsha">بعد العشاء (فجر الغد)</button>
              <button class="sim-btn warn ${p.simulateDstNight ? 'active' : ''}" data-sim-toggle="simulateDstNight">ليلة التحوّل الصيفي</button>
              <button class="sim-btn warn ${p.deviceTzMismatch ? 'active' : ''}" data-sim-toggle="deviceTzMismatch">هاتف بتوقيت لندن</button>
              <button class="sim-btn warn ${p.offlineMode ? 'active' : ''}" data-sim-toggle="offlineMode">وضع بدون إنترنت</button>
            </div>
          </div>

          <div class="sim-control-row">
            <div>
              <div style="font-size:13px;font-weight:700;">4. مزامنة تعديل التاريخ الهجري (Spec 005 ↔ 004)</div>
              <div style="font-size:11.5px;color:#94A3B8;">ينعكس مباشرة على التقويم ورأس شاشة المواقيت معاً</div>
            </div>
            <div class="sim-btn-group">
              ${[-2, -1, 0, 1, 2].map((v) => `
                <button class="sim-btn ${state.calendar.hijriOffsetDays === v ? 'active' : ''}" data-action="set-hijri-offset" data-offset="${v}">
                  ${v > 0 ? `+${v}` : v} يوم
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="spec-card">
          <h3>🔬 UTC Engine vs Naive App Diagnostic</h3>
          <div class="code-block">Location:         ${sched.placeName} (${sched.ianaTimezone})
Device Clock:     ${p.deviceDriftMin === 0 ? 'Synced (0m drift)' : `DRIFTED by ${p.deviceDriftMin > 0 ? '+' : ''}${p.deviceDriftMin} min`}
Next Prayer ISO:  ${sched.nextSlot.isoSample} (${sched.nextSlot.nameAr}${sched.isTomorrowFajr ? ' TOMORROW' : ''})
Trusted UTC Rem:  ${sched.countdownStr}  ✅ Immune to device clock & DST!
Naive Buggy App:  ${naiveText}  ${p.deviceDriftMin !== 0 ? '❌ Broken countdown!' : '✅ Same when clock ok'}</div>
        </div>
      `;
    }
  }

  /* ================= Main Render Cycle ================= */
  function renderPhone() {
    document.documentElement.style.setProperty('--reading-font-size', `${state.settings.fontSize}px`);

    const phoneEl = document.getElementById('phoneScreen');
    const routeEl = document.getElementById('phoneRouteLabel');
    const route = currentRoute();

    if (routeEl) routeEl.textContent = describeRoute(route);

    let inner = '';
    switch (route.screen) {
      case 'splash': inner = renderSplashScreen(); break;
      case 'home': inner = renderHomeScreen(); break;
      case 'ziker_list': inner = renderZikerListScreen(route.params.type); break;
      case 'ziker_reader': inner = renderZikerReaderScreen(route.params); break;
      case 'moshaf': inner = renderMoshafScreen(route.params.refs); break;
      case 'tasbeeh': inner = renderTasbeehScreen(); break;
      case 'books': inner = renderBooksScreen(); break;
      case 'book_volumes': inner = renderBookVolumesScreen(route.params.bookId); break;
      case 'book_sessions': inner = renderBookSessionsScreen(route.params.bookId, route.params.volumeId); break;
      case 'session_detail': inner = renderSessionDetailScreen(route.params); break;
      case 'search': inner = renderSearchScreen(); break;
      case 'prayer_times': inner = renderPrayerTimesScreen(); break;
      case 'calendar': inner = renderCalendarScreen(); break;
    }

    phoneEl.innerHTML = `
      ${renderPhoneStatusBar()}
      <div class="phone-app-container">
        ${inner}
        ${renderActiveSheet()}
      </div>
    `;

    updatePhoneStatusClock();

    // Focus search input cleanly if on search screen
    if (route.screen === 'search') {
      const inp = document.getElementById('unifiedSearchInput');
      if (inp) {
        inp.addEventListener('input', (e) => {
          state.search.query = e.target.value;
          const clearBtn = document.getElementById('clearSearchBtn');
          if (clearBtn) clearBtn.style.display = state.search.query ? 'inline' : 'none';
          const index = UnifiedSearchEngine.buildIndex(DATA, state.search.booksCached);
          const res = UnifiedSearchEngine.search(index, state.search.query, state.search.scope);
          const area = document.getElementById('searchResultsArea');
          if (area) area.innerHTML = renderSearchResultsInner(res, ['الاربعون', 'الكرسي', 'عرفة', 'الوتر', 'السفر', 'مغفرة']);
        });
      }
    }

    // Bind range seek slider & video canvas when on session detail
    if (route.screen === 'session_detail') {
      const slider = document.getElementById('playerSeekSlider');
      if (slider) {
        slider.addEventListener('input', (e) => {
          state.player.currentSec = Number(e.target.value);
          const curEl = document.getElementById('playerCurTime');
          if (curEl) curEl.textContent = ArabicUtils.formatDurationAr(state.player.currentSec);
        });
      }
      if (state.player.mode === 'video') {
        startVideoCanvasLoop();
      }
    }

    // Bind dynamic sheet inputs
    bindSheetInputs();
  }

  function bindSheetInputs() {
    const methodSel = document.getElementById('prayerMethodSelect');
    if (methodSel) {
      methodSel.addEventListener('change', (e) => {
        state.prayer.calcMethod = e.target.value;
        renderAll();
      });
    }
    document.querySelectorAll('input[data-tune-key]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const val = Math.max(-30, Math.min(30, parseInt(e.target.value || '0', 10)));
        state.prayer.tuneMinutes[inp.dataset.tuneKey] = val;
        renderAll();
      });
    });
    const convM = document.getElementById('convMiladyInput');
    if (convM) {
      convM.addEventListener('change', (e) => {
        state.calendar.convMilady = e.target.value;
        renderPhone();
      });
    }
    ['convHijriD', 'convHijriM', 'convHijriY'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', (e) => {
          state.calendar[id] = Number(e.target.value);
          renderPhone();
        });
      }
    });
  }

  function bindStringLabInputs() {
    const rawInp = document.getElementById('labRawTextInput');
    const qInp = document.getElementById('labQueryInput');
    if (rawInp) {
      rawInp.addEventListener('input', (e) => {
        state.stringLab.sampleText = e.target.value;
        const pos = e.target.selectionStart;
        renderInspector();
        const next = document.getElementById('labRawTextInput');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    if (qInp) {
      qInp.addEventListener('input', (e) => {
        state.stringLab.sampleQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderInspector();
        const next = document.getElementById('labQueryInput');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
  }

  function renderAll() {
    renderPhone();
    renderInspector();
    if (state.inspectorTab === 'strings') bindStringLabInputs();
  }

  /* ================= Quick Scenarios ================= */
  function runScenario(name) {
    if (name === 'splash') {
      startSplashFlow();
      return;
    }
    clearSplashTimer();
    if (name === 'home') {
      resetToScreen('home');
      return;
    }
    if (name === 'moshaf') {
      state.inspectorTab = 'strings';
      state.stack = [
        { screen: 'home', params: {} },
        { screen: 'ziker_list', params: { type: 1 } },
        { screen: 'ziker_reader', params: { zikerId: 1, type: 1, pageIndex: 1 } }
      ];
      renderAll();
      return;
    }
    if (name === 'books_with_vol') {
      state.inspectorTab = 'data';
      state.stack = [
        { screen: 'home', params: {} },
        { screen: 'books', params: {} },
        { screen: 'book_volumes', params: { bookId: 'b-arbaoon-series' } }
      ];
      renderAll();
      return;
    }
    if (name === 'books_no_vol') {
      state.inspectorTab = 'data';
      state.stack = [
        { screen: 'home', params: {} },
        { screen: 'books', params: {} },
        { screen: 'book_sessions', params: { bookId: 'b-salawat-book', volumeId: null } }
      ];
      renderAll();
      return;
    }
    if (name === 'unified_search') {
      state.inspectorTab = 'strings';
      state.search.scope = 'all';
      state.search.query = 'الاربعون';
      resetToScreen('search');
      return;
    }
    if (name === 'prayer_drift') {
      state.inspectorTab = 'simulator';
      state.prayer.deviceDriftMin = 180; // +3 hours wrong phone clock!
      state.prayer.simulateAfterIsha = true;
      state.prayer.simulateDstNight = true;
      resetToScreen('prayer_times');
      return;
    }
    if (name === 'calendar_hajj') {
      state.inspectorTab = 'simulator';
      state.calendar.mode = 'hijri';
      state.calendar.focusYear = 1448;
      state.calendar.focusMonth = 12; // Dhul-Hijjah!
      const arafahG = HijriCalendarEngine.hijriToGregorian(1448, 12, 9, state.calendar.hijriOffsetDays);
      if (!arafahG.error) {
        state.calendar.selectedDay = { gYear: arafahG.year, gMonth: arafahG.month, gDay: arafahG.day };
      }
      resetToScreen('calendar');
      return;
    }
  }

  /* ================= Delegated Event Handling ================= */
  document.addEventListener('click', (e) => {
    const scenarioEl = e.target.closest('[data-scenario]');
    if (scenarioEl) {
      runScenario(scenarioEl.dataset.scenario);
      return;
    }

    const tabEl = e.target.closest('.inspector-tab');
    if (tabEl) {
      state.inspectorTab = tabEl.dataset.tab;
      renderInspector();
      if (state.inspectorTab === 'strings') bindStringLabInputs();
      return;
    }

    const driftEl = e.target.closest('[data-sim-drift]');
    if (driftEl) {
      state.prayer.deviceDriftMin = Number(driftEl.dataset.simDrift);
      if (currentRoute().screen !== 'prayer_times') resetToScreen('prayer_times');
      else renderAll();
      return;
    }

    const simToggle = e.target.closest('[data-sim-toggle]');
    if (simToggle) {
      const key = simToggle.dataset.simToggle;
      state.prayer[key] = !state.prayer[key];
      renderAll();
      return;
    }

    const refSup = e.target.closest('.ref-sup');
    if (refSup) {
      e.stopPropagation();
      const card = refSup.closest('.ziker-page-card, .screen-scroll');
      const isnad = card && card.querySelector('.isnad-box');
      if (isnad) {
        isnad.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        isnad.style.transition = 'background 0.25s ease';
        isnad.style.background = '#FFF3CD';
        setTimeout(() => { isnad.style.background = '#F5F2EB'; }, 750);
      }
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    switch (action) {
      case 'skip-splash': resetToScreen('home'); break;
      case 'back': popScreen(); break;
      case 'go-home': resetToScreen('home'); break;
      case 'open-settings': state.activeSheet = 'settings'; renderPhone(); break;
      case 'open-prayer-settings': state.activeSheet = 'prayer_settings'; renderPhone(); break;
      case 'open-hijri-adjust': state.activeSheet = 'hijri_adjust'; renderPhone(); break;
      case 'open-date-converter': state.activeSheet = 'date_converter'; renderPhone(); break;
      case 'close-sheet': state.activeSheet = null; renderPhone(); break;

      case 'set-font':
        state.settings.fontSize = Number(actionEl.dataset.size);
        renderAll();
        break;
      case 'toggle-autoadvance':
        state.settings.autoAdvance = !state.settings.autoAdvance;
        break;

      case 'nav-type-1': pushScreen('ziker_list', { type: 1 }); break;
      case 'nav-type-2': pushScreen('ziker_list', { type: 2 }); break;
      case 'nav-type-3': pushScreen('ziker_list', { type: 3 }); break;
      case 'nav-type-4': pushScreen('ziker_list', { type: 4 }); break;
      case 'nav-tasbeeh': pushScreen('tasbeeh'); break;
      case 'nav-books': pushScreen('books'); break;
      case 'nav-prayer': pushScreen('prayer_times'); break;
      case 'nav-calendar': pushScreen('calendar'); break;

      case 'open-search-all':
        state.search.scope = 'all';
        pushScreen('search');
        break;
      case 'open-search-azkar':
        state.search.scope = 'azkar';
        pushScreen('search');
        break;
      case 'open-search-books':
        // Spec 003 §4: Opening Search from BooksScreen pre-selects Books scope!
        state.search.scope = 'books';
        pushScreen('search');
        break;
      case 'clear-search':
        state.search.query = '';
        renderPhone();
        break;
      case 'search-scope':
        state.search.scope = actionEl.dataset.scope;
        renderAll();
        break;
      case 'search-preset':
        state.search.query = actionEl.dataset.q;
        renderPhone();
        break;
      case 'search-open-ziker':
        pushScreen('ziker_reader', {
          zikerId: Number(actionEl.dataset.zikerId),
          type: Number(actionEl.dataset.type),
          pageIndex: Number(actionEl.dataset.page)
        });
        break;
      case 'search-open-book-res': {
        const book = DATA.BOOKS_CATALOG.find((b) => b.id === actionEl.dataset.bookId);
        const volId = actionEl.dataset.volumeId || null;
        const sessId = actionEl.dataset.sessionId || null;
        if (sessId) openSessionDetail(book.id, volId, sessId);
        else if (volId) pushScreen('book_sessions', { bookId: book.id, volumeId: volId });
        else if (book) openBookSmart(book);
        break;
      }

      case 'open-ziker':
        pushScreen('ziker_reader', {
          zikerId: Number(actionEl.dataset.zikerId),
          type: Number(actionEl.dataset.type),
          pageIndex: 0
        });
        break;
      case 'ziker-prev': {
        const r = currentRoute();
        if (r.params.pageIndex > 0) {
          r.params.pageIndex -= 1;
          renderAll();
        }
        break;
      }
      case 'ziker-next': {
        const r = currentRoute();
        const z = DATA.MASTER_ZIKERS.find((x) => x.id === r.params.zikerId);
        if (z && r.params.pageIndex < z.arr.length - 1) {
          r.params.pageIndex += 1;
          renderAll();
        }
        break;
      }
      case 'inc-hadith': {
        if (e.target.closest('.quran-cta-btn')) return;
        const key = actionEl.dataset.countKey;
        const rep = Number(actionEl.dataset.repeat);
        const totalPages = Number(actionEl.dataset.totalPages);
        const curPage = Number(actionEl.dataset.pageIndex);
        const nextVal = Math.min(rep, (state.hadithCounts[key] || 0) + 1);
        state.hadithCounts[key] = nextVal;
        if (nextVal >= rep && state.settings.autoAdvance && curPage < totalPages - 1) {
          setTimeout(() => {
            const r = currentRoute();
            if (r.screen === 'ziker_reader') {
              r.params.pageIndex = curPage + 1;
              renderAll();
            }
          }, 260);
        }
        renderPhone();
        break;
      }
      case 'open-moshaf': {
        e.stopPropagation();
        const z = DATA.MASTER_ZIKERS.find((x) => x.id === Number(actionEl.dataset.zikerId));
        const h = z && z.arr[Number(actionEl.dataset.hadithIdx)];
        if (h && h.quranReferences) pushScreen('moshaf', { refs: h.quranReferences });
        break;
      }
      case 'open-moshaf-session': {
        const book = DATA.BOOKS_CATALOG.find((b) => b.id === actionEl.dataset.bookId);
        const sess = getBookScopeSessions(book, actionEl.dataset.volumeId || null)
          .find((s) => s.id === actionEl.dataset.sessionId);
        if (sess && sess.quranReferences) pushScreen('moshaf', { refs: sess.quranReferences });
        break;
      }

      case 'tap-tasbeeh': {
        if (e.target.closest('.dhikr-pill')) return;
        state.tasbeeh.count += 1;
        renderPhone();
        const orb = document.getElementById('tasbeehOrb');
        if (orb) {
          orb.classList.add('pulse');
          setTimeout(() => orb.classList.remove('pulse'), 90);
        }
        break;
      }
      case 'select-dhikr':
        e.stopPropagation();
        state.tasbeeh.dhikr = actionEl.dataset.dhikr;
        renderPhone();
        break;
      case 'reset-tasbeeh':
        state.tasbeeh.count = 0;
        renderPhone();
        break;

      case 'open-book': {
        const book = DATA.BOOKS_CATALOG.find((b) => b.id === actionEl.dataset.bookId);
        if (book) openBookSmart(book);
        break;
      }
      case 'open-volume':
        pushScreen('book_sessions', {
          bookId: actionEl.dataset.bookId,
          volumeId: actionEl.dataset.volumeId
        });
        break;
      case 'open-session':
        openSessionDetail(
          actionEl.dataset.bookId,
          actionEl.dataset.volumeId || null,
          actionEl.dataset.sessionId
        );
        break;
      case 'player-mode':
        // Spec 002 §4.4: Mutual exclusion — switching pauses inactive player!
        stopMediaPlayback();
        state.player.mode = actionEl.dataset.mode;
        renderAll();
        break;
      case 'player-toggle':
        if (state.prayer.offlineMode || state.player.error) return;
        state.player.isPlaying = !state.player.isPlaying;
        renderPhone();
        break;
      case 'player-skip': {
        const r = currentRoute();
        const book = DATA.BOOKS_CATALOG.find((b) => b.id === r.params.bookId);
        const sess = getBookScopeSessions(book, r.params.volumeId).find((s) => s.id === r.params.sessionId);
        const maxDur = (sess && sess.durationSeconds) || 1200;
        state.player.currentSec = Math.max(0, Math.min(maxDur, state.player.currentSec + Number(actionEl.dataset.delta)));
        renderPhone();
        break;
      }
      case 'player-speed': {
        const speeds = [1.0, 1.25, 1.5, 2.0];
        const nextIdx = (speeds.indexOf(state.player.speed) + 1) % speeds.length;
        state.player.speed = speeds[nextIdx];
        renderPhone();
        break;
      }
      case 'player-mute':
        state.player.muted = !state.player.muted;
        renderPhone();
        break;
      case 'player-sim-err':
        state.player.isPlaying = false;
        state.player.error = !state.player.error;
        renderPhone();
        break;
      case 'player-retry':
        state.player.error = false;
        state.prayer.offlineMode = false;
        renderAll();
        break;
      case 'session-nav': {
        const r = currentRoute();
        const book = DATA.BOOKS_CATALOG.find((b) => b.id === r.params.bookId);
        const playlist = getBookScopeSessions(book, r.params.volumeId);
        const idx = playlist.findIndex((s) => s.id === r.params.sessionId);
        const nextSess = playlist[idx + Number(actionEl.dataset.dir)];
        if (nextSess) {
          stopMediaPlayback();
          r.params.sessionId = nextSess.id;
          state.player.sessionId = nextSess.id;
          state.player.currentSec = 0;
          state.player.mode = nextSess.audioUrl ? 'audio' : 'video';
          renderAll();
        }
        break;
      }

      case 'set-dst':
        state.prayer.dstMode = actionEl.dataset.dst;
        renderAll();
        break;
      case 'set-madhab':
        state.prayer.asrMadhab = actionEl.dataset.madhab;
        renderAll();
        break;

      case 'set-hijri-offset':
        state.calendar.hijriOffsetDays = Number(actionEl.dataset.offset);
        renderAll();
        break;
      case 'cal-mode': {
        const newMode = actionEl.dataset.mode;
        if (newMode !== state.calendar.mode) {
          state.calendar.mode = newMode;
          const sel = state.calendar.selectedDay;
          if (newMode === 'milady') {
            state.calendar.focusYear = sel.gYear;
            state.calendar.focusMonth = sel.gMonth;
          } else {
            const h = HijriCalendarEngine.gregorianToHijri(sel.gYear, sel.gMonth, sel.gDay, state.calendar.hijriOffsetDays);
            state.calendar.focusYear = h.year;
            state.calendar.focusMonth = h.month;
          }
          renderAll();
        }
        break;
      }
      case 'cal-prev':
        state.calendar.focusMonth -= 1;
        if (state.calendar.focusMonth < 1) {
          state.calendar.focusMonth = 12;
          state.calendar.focusYear -= 1;
        }
        renderPhone();
        break;
      case 'cal-next':
        state.calendar.focusMonth += 1;
        if (state.calendar.focusMonth > 12) {
          state.calendar.focusMonth = 1;
          state.calendar.focusYear += 1;
        }
        renderPhone();
        break;
      case 'cal-today': {
        state.calendar.selectedDay = {
          gYear: TODAY_GREGORIAN.year,
          gMonth: TODAY_GREGORIAN.month,
          gDay: TODAY_GREGORIAN.day
        };
        if (state.calendar.mode === 'milady') {
          state.calendar.focusYear = TODAY_GREGORIAN.year;
          state.calendar.focusMonth = TODAY_GREGORIAN.month;
        } else {
          const h = HijriCalendarEngine.gregorianToHijri(TODAY_GREGORIAN.year, TODAY_GREGORIAN.month, TODAY_GREGORIAN.day, state.calendar.hijriOffsetDays);
          state.calendar.focusYear = h.year;
          state.calendar.focusMonth = h.month;
        }
        renderPhone();
        break;
      }
      case 'cal-select-day':
        state.calendar.selectedDay = {
          gYear: Number(actionEl.dataset.gy),
          gMonth: Number(actionEl.dataset.gm),
          gDay: Number(actionEl.dataset.gd)
        };
        renderPhone();
        break;
      case 'cal-jump-dhulhijjah': {
        state.calendar.mode = 'hijri';
        state.calendar.focusYear = 1448;
        state.calendar.focusMonth = 12;
        const g = HijriCalendarEngine.hijriToGregorian(1448, 12, 9, state.calendar.hijriOffsetDays);
        if (!g.error) state.calendar.selectedDay = { gYear: g.year, gMonth: g.month, gDay: g.day };
        renderPhone();
        break;
      }
      case 'cal-jump-ramadan': {
        state.calendar.mode = 'hijri';
        state.calendar.focusYear = 1448;
        state.calendar.focusMonth = 9;
        const g = HijriCalendarEngine.hijriToGregorian(1448, 9, 1, state.calendar.hijriOffsetDays);
        if (!g.error) state.calendar.selectedDay = { gYear: g.year, gMonth: g.month, gDay: g.day };
        renderPhone();
        break;
      }
      case 'conv-dir':
        state.calendar.converterDir = actionEl.dataset.dir;
        renderPhone();
        break;
    }
  });

  // Boot Prototype Studio (launches on SplashScreen -> 3s -> CategoryScreen)
  startSplashFlow();
})();
