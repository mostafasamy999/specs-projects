/* ==========================================================================
   Sahih Azkar Prototype — Core Domain Engines (Specs 001–005)
   1. ArabicUtils & SpansTextRenderer (Spec 001 §4)
   2. ArabicNormalizer.normalizeWithMap & UnifiedSearchEngine (Spec 001 §5 + Spec 003)
   3. PrayerTimesEngine (Spec 004 — 4-layer UTC/DST/Drift architecture)
   4. HijriCalendarEngine (Spec 005 — Offline Umm al-Qura + Fiqh Occasions)
   ========================================================================== */

window.SAHIH_ENGINES = (() => {
  const EASTERN_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ================= 1. ArabicUtils & SpansTextWidget ================= */
  const ArabicUtils = {
    toArabicDigits(input) {
      return String(input).replace(/\d/g, (d) => EASTERN_DIGITS[Number(d)]);
    },

    replaceArabicNumbers(input) {
      // Fixes baseline gap G6: "مساءً" instead of legacy "مسائاً"
      return this.toArabicDigits(String(input))
        .replace(/\bAM\b/gi, 'صباحاً')
        .replace(/\bPM\b/gi, 'مساءً');
    },

    removeNumberInParentheses(input) {
      return String(input).replace(/\(\d+\)/g, '').replace(/\s{2,}/g, ' ').trim();
    },

    replaceArabicString(count) {
      const map = {
        1: 'مرة واحدة',
        2: 'مرتان',
        3: 'ثلاث مرات',
        7: 'سبع مرات',
        10: 'عشر مرات',
        33: 'ثلاث وثلاثون مرة',
        34: 'أربع وثلاثون مرة',
        100: 'مئة مرة'
      };
      return map[count] || `${this.toArabicDigits(count)} مرة`;
    },

    formatDurationAr(seconds) {
      if (seconds == null) return '';
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60);
      const pad = (n) => String(n).padStart(2, '0');
      return this.toArabicDigits(`${pad(m)}:${pad(s)}`);
    },

    // Replicates Flutter SpansTextWidget: parses (1), (2) into superscript inline badges
    renderSpansText(rawText) {
      if (!rawText) return '';
      const regex = /\((\d+)\)/g;
      let html = '';
      let lastIndex = 0;
      let match;
      while ((match = regex.exec(rawText)) !== null) {
        if (match.index > lastIndex) {
          html += escapeHtml(this.replaceArabicNumbers(rawText.slice(lastIndex, match.index)));
        }
        const numAr = this.toArabicDigits(match[1]);
        html += `<span class="ref-sup" title="حاشية رقم ${numAr}">(${numAr})</span>`;
        lastIndex = regex.lastIndex;
      }
      if (lastIndex < rawText.length) {
        html += escapeHtml(this.replaceArabicNumbers(rawText.slice(lastIndex)));
      }
      return html;
    },

    // Splits Hadith matn when hasTitle == true (Spec 001 §4.2)
    splitHadith(hadith) {
      if (!hadith.hasTitle) {
        return { title: null, content: hadith.matn };
      }
      const lines = hadith.matn.split('\n');
      return {
        title: lines[0],
        content: lines.slice(1).join('\n')
      };
    }
  };

  /* ================= 2. ArabicNormalizer & Unified Search ================= */
  function isIgnoredArabicMark(code) {
    return (
      (code >= 0x064b && code <= 0x065f) || // Harakat / tashkeel
      code === 0x0670 ||                    // Superscript alef
      code === 0x0640 ||                    // Tatweel
      (code >= 0x06d6 && code <= 0x06ed) || // Quranic annotation marks
      (code >= 0x200b && code <= 0x200f)    // Zero-width / directional marks
    );
  }

  function normalizeChar(ch) {
    if (ch === 'أ' || ch === 'إ' || ch === 'آ' || ch === 'ٱ') return 'ا';
    if (ch === 'ى' || ch === 'ئ') return 'ي';
    if (ch === 'ؤ') return 'و';
    if (ch === 'ة') return 'ه';
    return ch.toLowerCase();
  }

  const ArabicNormalizer = {
    normalizeWithMap(text) {
      const str = String(text || '');
      let normalized = '';
      const originalIndex = [];
      let prevSpace = true; // trims leading space

      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        const code = str.charCodeAt(i);
        if (isIgnoredArabicMark(code)) continue;

        if (/\s/.test(ch)) {
          if (!prevSpace) {
            normalized += ' ';
            originalIndex.push(i);
            prevSpace = true;
          }
          continue;
        }

        normalized += normalizeChar(ch);
        originalIndex.push(i);
        prevSpace = false;
      }

      // Trim trailing space
      if (normalized.endsWith(' ')) {
        normalized = normalized.slice(0, -1);
        originalIndex.pop();
      }

      return { normalized, originalIndex };
    },

    extendForTrailingMarks(original, endIdxExclusive) {
      let idx = endIdxExclusive;
      while (idx < original.length && isIgnoredArabicMark(original.charCodeAt(idx))) {
        idx++;
      }
      return idx;
    },

    findMatch(originalText, normalizedQuery) {
      const { normalized, originalIndex } = this.normalizeWithMap(originalText);
      const pos = normalized.indexOf(normalizedQuery);
      if (pos === -1) return null;

      const matchStart = originalIndex[pos];
      const lastNormIdx = pos + normalizedQuery.length - 1;
      const rawEnd = originalIndex[lastNormIdx] + 1;
      const matchEnd = this.extendForTrailingMarks(originalText, rawEnd);
      return { matchStart, matchEnd, normalized };
    },

    buildHighlightedHtml(original, matchStart, matchEnd, windowSnippet = false) {
      let start = 0;
      let end = original.length;
      let prefix = '';
      let suffix = '';

      if (windowSnippet && original.length > 140) {
        start = Math.max(0, matchStart - 40);
        if (start > 0) {
          const nextSpace = original.indexOf(' ', start);
          if (nextSpace !== -1 && nextSpace < matchStart) start = nextSpace + 1;
          prefix = '…';
        }
        end = Math.min(original.length, matchEnd + 100);
        if (end < original.length) {
          const prevSpace = original.lastIndexOf(' ', end);
          if (prevSpace > matchEnd) end = prevSpace;
          suffix = '…';
        }
      }

      const before = escapeHtml(original.slice(start, matchStart));
      const matched = escapeHtml(original.slice(matchStart, matchEnd));
      const after = escapeHtml(original.slice(matchEnd, end));

      return `${prefix}${before}<mark class="search-hl">${matched}</mark>${after}${suffix}`;
    }
  };

  const SEARCH_FIELD_META = {
    zikerTitle: { priority: 1, label: 'عنوان الذكر', badgeClass: 'badge-teal', domain: 'azkar' },
    bookTitle: { priority: 2, label: 'عنوان الكتاب', badgeClass: 'badge-purple', domain: 'books' },
    volumeTitle: { priority: 3, label: 'عنوان المجلد', badgeClass: 'badge-blue', domain: 'books' },
    sessionTitle: { priority: 4, label: 'عنوان الدرس', badgeClass: 'badge-amber', domain: 'books' },
    hadithTitle: { priority: 5, label: 'عنوان الحديث', badgeClass: 'badge-teal', domain: 'azkar' },
    hadithContent: { priority: 6, label: 'نص الحديث', badgeClass: 'badge-gray', domain: 'azkar' },
    sessionContent: { priority: 7, label: 'محتوى الدرس', badgeClass: 'badge-gray', domain: 'books' }
  };

  const UnifiedSearchEngine = {
    buildIndex(data, booksAvailable = true) {
      const entries = [];
      const seenZikerIds = new Set();

      // Index Azkar across types 1..4 (first type wins, deduplicated by ziker.id)
      [1, 2, 3, 4].forEach((type) => {
        const part = data.MODULE_PARTITIONS[type];
        part.ids.forEach((zId) => {
          if (seenZikerIds.has(zId)) return;
          seenZikerIds.add(zId);
          const ziker = data.MASTER_ZIKERS.find((z) => z.id === zId);
          if (!ziker) return;

          const cleanName = ArabicUtils.removeNumberInParentheses(ziker.name);
          entries.push({
            kind: 'ziker',
            field: 'zikerTitle',
            text: cleanName,
            norm: ArabicNormalizer.normalizeWithMap(cleanName),
            ziker,
            type,
            categoryTitle: part.title,
            hadithIndex: 0
          });

          ziker.arr.forEach((hadith, hIdx) => {
            const parts = ArabicUtils.splitHadith(hadith);
            if (parts.title) {
              const cleanTitle = ArabicUtils.removeNumberInParentheses(parts.title);
              entries.push({
                kind: 'ziker',
                field: 'hadithTitle',
                text: cleanTitle,
                norm: ArabicNormalizer.normalizeWithMap(cleanTitle),
                ziker,
                type,
                categoryTitle: part.title,
                hadithIndex: hIdx,
                dedupKey: `z-${ziker.id}-${hIdx}`
              });
            }
            const cleanBody = ArabicUtils.removeNumberInParentheses(parts.content);
            entries.push({
              kind: 'ziker',
              field: 'hadithContent',
              text: cleanBody,
              norm: ArabicNormalizer.normalizeWithMap(cleanBody),
              ziker,
              type,
              categoryTitle: part.title,
              hadithIndex: hIdx,
              dedupKey: `z-${ziker.id}-${hIdx}`
            });
          });
        });
      });

      // Index Books (Spec 003 §2)
      if (booksAvailable) {
        data.BOOKS_CATALOG.forEach((book) => {
          const cleanBookTitle = ArabicUtils.removeNumberInParentheses(book.title);
          entries.push({
            kind: 'book',
            field: 'bookTitle',
            text: cleanBookTitle,
            norm: ArabicNormalizer.normalizeWithMap(cleanBookTitle),
            book,
            volume: null,
            session: null
          });

          const indexSession = (session, volume) => {
            const cleanSTitle = ArabicUtils.removeNumberInParentheses(session.title);
            entries.push({
              kind: 'book',
              field: 'sessionTitle',
              text: cleanSTitle,
              norm: ArabicNormalizer.normalizeWithMap(cleanSTitle),
              book,
              volume,
              session,
              dedupKey: `s-${session.id}`
            });
            if (session.summaryOrContent) {
              const cleanContent = ArabicUtils.removeNumberInParentheses(session.summaryOrContent);
              entries.push({
                kind: 'book',
                field: 'sessionContent',
                text: cleanContent,
                norm: ArabicNormalizer.normalizeWithMap(cleanContent),
                book,
                volume,
                session,
                dedupKey: `s-${session.id}`
              });
            }
          };

          if (book.volumes && book.volumes.length > 0) {
            book.volumes.forEach((vol) => {
              const cleanVolTitle = ArabicUtils.removeNumberInParentheses(vol.title);
              entries.push({
                kind: 'book',
                field: 'volumeTitle',
                text: cleanVolTitle,
                norm: ArabicNormalizer.normalizeWithMap(cleanVolTitle),
                book,
                volume: vol,
                session: null
              });
              vol.sessions.forEach((s) => indexSession(s, vol));
            });
          } else {
            (book.sessions || []).forEach((s) => indexSession(s, null));
          }
        });
      }

      // Sort index entries by strict 7-level field priority
      entries.sort((a, b) => SEARCH_FIELD_META[a.field].priority - SEARCH_FIELD_META[b.field].priority);
      return entries;
    },

    search(index, rawQuery, scope = 'all') {
      const { normalized: q } = ArabicNormalizer.normalizeWithMap(rawQuery);
      if (q.length === 0) return { status: 'idle', query: q, groups: [], total: 0 };
      if (q.length < 2) return { status: 'too_short', query: q, groups: [], total: 0 };

      const matchedDedupKeys = new Set();
      const grouped = new Map();

      for (const entry of index) {
        const meta = SEARCH_FIELD_META[entry.field];
        if (scope === 'azkar' && meta.domain !== 'azkar') continue;
        if (scope === 'books' && meta.domain !== 'books') continue;

        if (entry.dedupKey && matchedDedupKeys.has(entry.dedupKey)) continue;

        const pos = entry.norm.normalized.indexOf(q);
        if (pos === -1) continue;

        if (entry.dedupKey) matchedDedupKeys.add(entry.dedupKey);

        const matchStart = entry.norm.originalIndex[pos];
        const lastNormIdx = pos + q.length - 1;
        const rawEnd = entry.norm.originalIndex[lastNormIdx] + 1;
        const matchEnd = ArabicNormalizer.extendForTrailingMarks(entry.text, rawEnd);

        const result = {
          ...entry,
          meta,
          matchStart,
          matchEnd,
          snippetHtml: ArabicNormalizer.buildHighlightedHtml(
            entry.text,
            matchStart,
            matchEnd,
            entry.field === 'hadithContent' || entry.field === 'sessionContent'
          )
        };

        if (!grouped.has(entry.field)) {
          grouped.set(entry.field, { field: entry.field, meta, items: [] });
        }
        grouped.get(entry.field).items.push(result);
      }

      const groups = Array.from(grouped.values()).sort(
        (a, b) => a.meta.priority - b.meta.priority
      );
      const total = groups.reduce((acc, g) => acc + g.items.length, 0);
      return { status: total > 0 ? 'results' : 'empty', query: q, groups, total };
    }
  };

  /* ================= 3. Prayer Times Reliability Engine (Spec 004) ================= */
  const CALC_METHODS = {
    egypt: { nameAr: 'الهيئة المصرية العامة للمساحة', fajrDelta: 0, ishaDelta: 0 },
    umm_al_qura: { nameAr: 'أم القرى (مكة المكرمة)', fajrDelta: -4, ishaDelta: 12 },
    mwl: { nameAr: 'رابطة العالم الإسلامي', fajrDelta: 3, ishaDelta: -2 },
    isna: { nameAr: 'الجمعية الإسلامية بأمريكا الشمالية (ISNA)', fajrDelta: 14, ishaDelta: -10 }
  };

  const PrayerTimesEngine = {
    CALC_METHODS,

    // Computes today's & tomorrow's PrayerSlots strictly in UTC + explicit locationOffset
    computeSchedule(config) {
      const {
        realNowMs,
        deviceDriftMin = 0,       // Simulated wrong device clock
        simulateDstNight = false, // Egypt last Friday of April (UTC+2 -> UTC+3 at midnight!)
        simulateAfterIsha = false,
        deviceTzMismatch = false, // e.g., device set to UTC+0 London while GPS is Cairo
        dstMode = 'auto',         // 'auto' | 'summerPlus1' | 'winterMinus1'
        calcMethod = 'egypt',
        asrMadhab = 'shafi',      // 'shafi' | 'hanafi'
        tuneMinutes = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
        offlineMode = false
      } = config;

      // Layer 2: TimeSyncService (serverUtc + monotonic elapsed)
      // Device clock is shifted by deviceDriftMin, while trustedNowUtc remains accurate!
      let trustedNowMs = realNowMs;
      const baseDayUtc = new Date(trustedNowMs);
      baseDayUtc.setUTCHours(0, 0, 0, 0);

      // If simulating post-Isha, pin trustedNowUtc to 21:30 Cairo time (19:30 UTC in winter)
      if (simulateAfterIsha) {
        trustedNowMs = baseDayUtc.getTime() + (19 * 60 + 30) * 60000 + (Math.floor(realNowMs / 1000) % 60) * 1000;
      }

      const deviceNowMs = trustedNowMs + deviceDriftMin * 60000;
      const clockOffsetMin = -deviceDriftMin; // serverUtc - deviceUtc
      const isClockDrifted = Math.abs(clockOffsetMin) >= 2;

      // Base Cairo UTC offset: +120 min (winter), and if DST transition night, tomorrow becomes +180 min!
      const todayLocationOffsetMin = 120;
      const tomorrowLocationOffsetMin = simulateDstNight ? 180 : 120;

      // Manual DST override affects wall-clock display offset (Spec 004 plan.md §2.1!)
      const dstOverrideMin = dstMode === 'summerPlus1' ? 60 : dstMode === 'winterMinus1' ? -60 : 0;

      const method = CALC_METHODS[calcMethod] || CALC_METHODS.egypt;
      const asrMadhabDelta = asrMadhab === 'hanafi' ? 48 : 0;

      // Realistic Cairo UTC prayer times (hours, minutes in UTC)
      const buildDaySlots = (dayStartUtcMs, locOffsetMin, isTomorrow) => {
        const dayShift = isTomorrow ? 1 : 0; // Solar time shifts ~1 min daily
        const raw = [
          { key: 'fajr', nameAr: 'الفجر', isPrayer: true, utcH: 3, utcM: 12 + method.fajrDelta - dayShift },
          { key: 'sunrise', nameAr: 'الشروق', isPrayer: false, utcH: 4, utcM: 43 - dayShift },
          { key: 'dhuhr', nameAr: 'الظهر', isPrayer: true, utcH: 9, utcM: 54 },
          { key: 'asr', nameAr: 'العصر', isPrayer: true, utcH: 12, utcM: 48 + asrMadhabDelta },
          { key: 'maghrib', nameAr: 'المغرب', isPrayer: true, utcH: 15, utcM: 6 + dayShift },
          { key: 'isha', nameAr: 'العشاء', isPrayer: true, utcH: 16, utcM: 29 + method.ishaDelta + dayShift }
        ];

        const effectiveOffsetMin = locOffsetMin + dstOverrideMin;

        return raw.map((slot) => {
          const tune = Number(tuneMinutes[slot.key] || 0);
          const utcMs = dayStartUtcMs + (slot.utcH * 60 + slot.utcM + tune) * 60000;
          return {
            ...slot,
            tune,
            utcMs,
            locationOffsetMin: locOffsetMin,
            effectiveOffsetMin,
            wallClockStr: this.formatWallClockAr(utcMs, effectiveOffsetMin),
            isoSample: this.formatIso(utcMs, effectiveOffsetMin)
          };
        });
      };

      const todaySlots = buildDaySlots(baseDayUtc.getTime(), todayLocationOffsetMin, false);
      const tomorrowSlots = buildDaySlots(baseDayUtc.getTime() + 86400000, tomorrowLocationOffsetMin, true);

      // Layer 1: Pure UTC comparison (immune to timezone / DST jumps!)
      let nextSlot = todaySlots.find((s) => s.isPrayer && s.utcMs > trustedNowMs);
      let isTomorrowFajr = false;
      if (!nextSlot) {
        nextSlot = tomorrowSlots[0]; // Actual tomorrow Fajr (NOT today.fajr + 24h!)
        isTomorrowFajr = true;
      }

      const remainingMs = Math.max(0, nextSlot.utcMs - trustedNowMs);

      // Compare what a naive buggy app would show if device clock was wrong!
      const naiveRemainingMs = nextSlot.utcMs - deviceNowMs;

      return {
        placeName: 'القاهرة، مصر',
        ianaTimezone: 'Africa/Cairo',
        deviceTimezone: deviceTzMismatch ? 'Europe/London (UTC+0)' : 'Africa/Cairo (UTC+2)',
        deviceTzMismatch,
        sourceLabel: offlineMode
          ? 'حساب فلكي محلي (بدون إنترنت — Adhan + ذاكرة الشهر)'
          : 'Aladhan ISO-8601 + ذاكرة الشهر المخزّنة',
        methodNameAr: method.nameAr,
        trustedNowMs,
        deviceNowMs,
        clockOffsetMin,
        isClockDrifted,
        dstMode,
        dstOverrideMin,
        simulateDstNight,
        todaySlots,
        tomorrowSlots,
        nextSlot,
        isTomorrowFajr,
        remainingMs,
        naiveRemainingMs,
        countdownStr: this.formatCountdown(remainingMs),
        hasAnyTune: Object.values(tuneMinutes).some((v) => Number(v) !== 0)
      };
    },

    formatWallClockAr(utcMs, offsetMin) {
      const shifted = new Date(utcMs + offsetMin * 60000);
      let h = shifted.getUTCHours();
      const m = shifted.getUTCMinutes();
      const suffix = h >= 12 ? 'م' : 'ص';
      h = h % 12;
      if (h === 0) h = 12;
      const str = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
      return ArabicUtils.toArabicDigits(str);
    },

    formatIso(utcMs, offsetMin) {
      const shifted = new Date(utcMs + offsetMin * 60000);
      const pad = (n) => String(n).padStart(2, '0');
      const sign = offsetMin >= 0 ? '+' : '-';
      const abs = Math.abs(offsetMin);
      const oh = pad(Math.floor(abs / 60));
      const om = pad(abs % 60);
      return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}T${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:00${sign}${oh}:${om}`;
    },

    formatCountdown(ms) {
      const totalSec = Math.max(0, Math.floor(ms / 1000));
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const pad = (n) => String(n).padStart(2, '0');
      return `${pad(h)}:${pad(m)}:${pad(s)}`;
    }
  };

  /* ================= 4. Hijri & Milady Calendar Engine (Spec 005) ================= */
  const HIJRI_MONTHS_AR = [
    '', 'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
  ];

  const MILADY_MONTHS_AR = [
    '', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  // Week starts Saturday (0=Sat, 1=Sun, 2=Mon, 3=Tue, 4=Wed, 5=Thu, 6=Fri)
  const WEEKDAYS_AR_SAT_FIRST = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const WEEKDAYS_SHORT_SAT_FIRST = ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];

  // Use Intl Umm al-Qura built into JS engine (100% offline!)
  let umalquraFmt = null;
  try {
    umalquraFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      timeZone: 'UTC'
    });
  } catch (_) {
    umalquraFmt = null;
  }

  function rawGregorianToHijri(gYear, gMonth, gDay) {
    const dt = new Date(Date.UTC(gYear, gMonth - 1, gDay, 12, 0, 0));
    if (umalquraFmt) {
      const parts = umalquraFmt.formatToParts(dt);
      const day = parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10);
      const month = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10);
      const year = parseInt(parts.find((p) => p.type === 'year')?.value || '1448', 10);
      return { year, month, day };
    }
    // Fallback Kuwaiti algorithm
    const jd = Math.floor(dt.getTime() / 86400000) + 2440588;
    let l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const month = Math.floor((24 * l) / 709);
    const day = l - Math.floor((709 * month) / 24);
    const year = 30 * n + j - 30;
    return { year, month, day };
  }

  const HijriCalendarEngine = {
    HIJRI_MONTHS_AR,
    MILADY_MONTHS_AR,
    WEEKDAYS_AR_SAT_FIRST,
    WEEKDAYS_SHORT_SAT_FIRST,

    // Saturday-first weekday index (JS getUTCDay: 0=Sun..6=Sat -> (d+1)%7 makes 0=Sat!)
    getSatFirstWeekday(gYear, gMonth, gDay) {
      const dt = new Date(Date.UTC(gYear, gMonth - 1, gDay, 12, 0, 0));
      return (dt.getUTCDay() + 1) % 7;
    },

    // Applies hijriOffsetDays (-2..+2) before Umm al-Qura conversion (Spec 005 plan.md §2)
    gregorianToHijri(gYear, gMonth, gDay, offsetDays = 0) {
      const shifted = new Date(Date.UTC(gYear, gMonth - 1, gDay + offsetDays, 12, 0, 0));
      const h = rawGregorianToHijri(
        shifted.getUTCFullYear(),
        shifted.getUTCMonth() + 1,
        shifted.getUTCDate()
      );
      return {
        ...h,
        monthNameAr: HIJRI_MONTHS_AR[h.month] || '',
        formattedAr: `${ArabicUtils.toArabicDigits(h.day)} ${HIJRI_MONTHS_AR[h.month]} ${ArabicUtils.toArabicDigits(h.year)} هـ`
      };
    },

    formatMiladyAr(gYear, gMonth, gDay) {
      return `${ArabicUtils.toArabicDigits(gDay)} ${MILADY_MONTHS_AR[gMonth]} ${ArabicUtils.toArabicDigits(gYear)} م`;
    },

    // Exact inverse search around estimated date (fast, exact with Umm al-Qura & offset!)
    hijriToGregorian(hYear, hMonth, hDay, offsetDays = 0) {
      if (hMonth < 1 || hMonth > 12 || hDay < 1 || hDay > 30) {
        return { error: 'تاريخ هجري غير صالح' };
      }
      // Approximate Gregorian date
      const approxDays = Math.round((hYear - 1) * 354.36667 + (hMonth - 1) * 29.530588 + hDay);
      const epochMs = Date.UTC(622, 6, 16, 12, 0, 0);
      const estDate = new Date(epochMs + approxDays * 86400000);

      for (let delta = -45; delta <= 45; delta++) {
        const probe = new Date(estDate.getTime() + delta * 86400000);
        const gy = probe.getUTCFullYear();
        const gm = probe.getUTCMonth() + 1;
        const gd = probe.getUTCDate();
        const h = this.gregorianToHijri(gy, gm, gd, offsetDays);
        if (h.year === hYear && h.month === hMonth && h.day === hDay) {
          return {
            year: gy,
            month: gm,
            day: gd,
            weekdayAr: WEEKDAYS_AR_SAT_FIRST[this.getSatFirstWeekday(gy, gm, gd)],
            formattedAr: this.formatMiladyAr(gy, gm, gd)
          };
        }
      }
      return { error: `اليوم ${ArabicUtils.toArabicDigits(hDay)} غير موجود في شهر ${HIJRI_MONTHS_AR[hMonth]} ${ArabicUtils.toArabicDigits(hYear)} هـ (الشهر ٢٩ يوماً)` };
    },

    // Authentic Fiqh Islamic Occasions & Sunnah Fasting Days (Spec 005 §3)
    getOccasions(hijri, satFirstWeekday) {
      const list = [];
      const { month: m, day: d } = hijri;

      const isEidOrTashreeq =
        (m === 10 && d === 1) ||
        (m === 12 && d >= 10 && d <= 13);

      if (m === 1 && d === 1) list.push({ title: 'رأس السنة الهجرية', type: 'occasion' });
      if (m === 1 && d === 9) list.push({ title: 'تاسوعاء (صيام سنة)', type: 'fasting' });
      if (m === 1 && d === 10) list.push({ title: 'يوم عاشوراء (صيام سنة)', type: 'fasting' });
      if (m === 9 && d === 1) list.push({ title: 'غرة شهر رمضان المبارك', type: 'occasion' });
      if (m === 9 && [21, 23, 25, 27, 29].includes(d)) {
        list.push({ title: 'من الليالي الوترية في العشر الأواخر', type: 'occasion' });
      }
      if (m === 10 && d === 1) list.push({ title: 'عيد الفطر المبارك', type: 'eid' });
      if (m === 12 && d >= 1 && d <= 9) {
        list.push({ title: 'العشر الأوائل من ذي الحجة', type: 'occasion', linkedZikerType: 3 });
      }
      if (m === 12 && d === 8) {
        list.push({ title: 'يوم التروية', type: 'hajj', linkedZikerType: 3 });
      }
      if (m === 12 && d === 9) {
        list.push({ title: 'يوم عرفة (صيام سنة لغير الحاج)', type: 'hajj', linkedZikerType: 3 });
      }
      if (m === 12 && d === 10) {
        list.push({ title: 'عيد الأضحى المبارك — يوم النحر', type: 'eid', linkedZikerType: 3 });
      }
      if (m === 12 && d >= 11 && d <= 13) {
        list.push({ title: 'أيام التشريق (يحرم صيامها)', type: 'occasion', linkedZikerType: 3 });
      }

      // White Days: 13, 14, 15 of every month EXCEPT 13 Dhul-Hijjah!
      if ((d === 13 || d === 14 || d === 15) && !(m === 12 && d === 13)) {
        list.push({ title: 'الأيام البيض (صيام سنة)', type: 'fasting' });
      }

      // Monday (2) & Thursday (5) in Saturday-first index, EXCLUDING Eid & Tashreeq!
      if ((satFirstWeekday === 2 || satFirstWeekday === 5) && !isEidOrTashreeq) {
        list.push({
          title: satFirstWeekday === 2 ? 'صيام يوم الإثنين (سنة)' : 'صيام يوم الخميس (سنة)',
          type: 'fasting'
        });
      }

      return list;
    },

    // Generates either Hijri-primary or Milady-primary month grid
    buildMonthGrid({ mode, year, month, offsetDays, todayGregorian }) {
      const cells = [];

      if (mode === 'milady') {
        const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const firstWeekday = this.getSatFirstWeekday(year, month, 1);
        for (let i = 0; i < firstWeekday; i++) cells.push(null);

        const hijriMonthsSeen = [];
        for (let d = 1; d <= daysInMonth; d++) {
          const h = this.gregorianToHijri(year, month, d, offsetDays);
          const wd = this.getSatFirstWeekday(year, month, d);
          const key = `${HIJRI_MONTHS_AR[h.month]} ${ArabicUtils.toArabicDigits(h.year)}`;
          if (!hijriMonthsSeen.includes(key)) hijriMonthsSeen.push(key);

          cells.push({
            gYear: year,
            gMonth: month,
            gDay: d,
            hijri: h,
            weekday: wd,
            weekdayAr: WEEKDAYS_AR_SAT_FIRST[wd],
            isToday: year === todayGregorian.year && month === todayGregorian.month && d === todayGregorian.day,
            occasions: this.getOccasions(h, wd)
          });
        }

        return {
          titleAr: `${MILADY_MONTHS_AR[month]} ${ArabicUtils.toArabicDigits(year)} م`,
          subtitleAr: `${hijriMonthsSeen.join(' – ')} هـ`,
          cells
        };
      }

      // Hijri-primary month grid
      const firstDayG = this.hijriToGregorian(year, month, 1, offsetDays);
      if (firstDayG.error) {
        return { titleAr: `${HIJRI_MONTHS_AR[month]} ${ArabicUtils.toArabicDigits(year)} هـ`, subtitleAr: '', cells: [] };
      }

      const startMs = Date.UTC(firstDayG.year, firstDayG.month - 1, firstDayG.day, 12, 0, 0);
      const firstWeekday = this.getSatFirstWeekday(firstDayG.year, firstDayG.month, firstDayG.day);
      for (let i = 0; i < firstWeekday; i++) cells.push(null);

      const miladyMonthsSeen = [];
      for (let step = 0; step < 31; step++) {
        const dt = new Date(startMs + step * 86400000);
        const gy = dt.getUTCFullYear();
        const gm = dt.getUTCMonth() + 1;
        const gd = dt.getUTCDate();
        const h = this.gregorianToHijri(gy, gm, gd, offsetDays);
        if (h.year !== year || h.month !== month) break;

        const wd = this.getSatFirstWeekday(gy, gm, gd);
        const mKey = `${MILADY_MONTHS_AR[gm]} ${ArabicUtils.toArabicDigits(gy)}`;
        if (!miladyMonthsSeen.includes(mKey)) miladyMonthsSeen.push(mKey);

        cells.push({
          gYear: gy,
          gMonth: gm,
          gDay: gd,
          hijri: h,
          weekday: wd,
          weekdayAr: WEEKDAYS_AR_SAT_FIRST[wd],
          isToday: gy === todayGregorian.year && gm === todayGregorian.month && gd === todayGregorian.day,
          occasions: this.getOccasions(h, wd)
        });
      }

      return {
        titleAr: `${HIJRI_MONTHS_AR[month]} ${ArabicUtils.toArabicDigits(year)} هـ`,
        subtitleAr: `${miladyMonthsSeen.join(' – ')} م`,
        cells
      };
    }
  };

  return {
    escapeHtml,
    ArabicUtils,
    ArabicNormalizer,
    SEARCH_FIELD_META,
    UnifiedSearchEngine,
    PrayerTimesEngine,
    HijriCalendarEngine
  };
})();
