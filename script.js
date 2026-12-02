/**
 * ============================================================================
 * SENTENCE PRACTICE STUDIO — script.js (Complete: Parts A, B, C & D)
 * Core Data Engine, State, Navigation, Timer Engine, Translation Toggles,
 * Text-to-Speech (TTS), Speech-to-Text (STT) & Multi-Lingual Search Studio
 * ============================================================================
 * Languages: English, ગુજરાતી (Gujarati), हिंदी (Hindi)
 * Data: ~25,624 sentence triplets from data.js / sentences.json
 * ============================================================================
 */

;(function () {
  'use strict';

  /* ==========================================================================
     0. CONSTANTS & CONFIGURATION
     ========================================================================== */

  const STORAGE_KEY = 'sentence_studio_v3_state';

  /** Emergency fallback data if both data.js and sentences.json fail */
  const EMERGENCY_FALLBACK = [
    ['Hello', 'નમસ્તે', 'नमस्ते'],
    ['Thank you', 'આભાર', 'धन्यवाद'],
    ['Good morning', 'શુભ સવાર', 'शुभ प्रभात'],
    ['How are you?', 'તમે કેમ છો?', 'आप कैसे हैं?'],
    ['I am fine.', 'હું મજામાં છું.', 'मैं ठीक हूँ।'],
    ['What is your name?', 'તમારું નામ શું છે?', 'आपका नाम क्या है?'],
    ['Please sit down.', 'કૃપા કરીને બેસી જાઓ.', 'कृपया बैठ जाइए।'],
    ['Where are you going?', 'તમે ક્યાં જાઓ છો?', 'आप कहाँ जा रहे हैं?'],
    ['I love reading books.', 'મને પુસ્તકો વાંચવાનું ગમે છે.', 'मुझे किताबें पढ़ना पसंद है।'],
    ['See you tomorrow.', 'કાલે મળીશું.', 'कल मिलेंगे।']
  ];

  /* ==========================================================================
     1. DOM ELEMENT CACHE
     ========================================================================== */

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const DOM = {
    // --- Views ---
    setupView:           $('#setup-view'),
    displayView:         $('#display-view'),

    // --- Setup: Header Progress ---
    setupReadCount:      $('#setup-read-count'),
    setupTotalCount:     $('#setup-total-count'),
    setupBookmarkCount:  $('#setup-bookmark-count'),

    // --- Setup: Difficulty Pills ---
    difficultyPills:     $$('.difficulty-pills .pill-btn'),
    countAll:            $('#count-all'),
    countBeginner:       $('#count-beginner'),
    countIntermediate:   $('#count-intermediate'),
    countAdvanced:       $('#count-advanced'),

    // --- Setup: Timer Panel ---
    timerToggle:         $('#universal-timer-toggle'),
    timerDurationWrap:   $('#timer-duration-wrapper'),
    timerSecondsInput:   $('#timer-seconds-input'),
    timerError:          $('#timer-error'),
    presetChips:         $$('.preset-chip'),

    // --- Setup: Sequence Accordion ---
    btnSeqTrigger:       $('#btn-seq-trigger'),
    seqAccordion:        $('.sequence-accordion-container'),
    sequenceConfig:      $('#sequence-config'),
    resumeBanner:        $('#resume-seq-banner'),
    resumeSeqNum:        $('#resume-seq-num'),
    resumeBtnNum:        $('#resume-btn-num'),
    btnResumeSeq:        $('#btn-resume-seq'),
    maxSeqLabel:         $('#max-seq-label'),
    seqStartInput:       $('#seq-start-input'),
    btnStartSeq:         $('#btn-start-seq'),

    // --- Setup: Mode Buttons ---
    btnStartRand:        $('#btn-start-rand'),
    btnStartBookmarks:   $('#btn-start-bookmarks'),
    btnBookmarkCount:    $('#btn-bookmark-count'),
    btnOpenSearchSetup:  $('#btn-open-search-setup'),

    // --- Display: Top Controls ---
    btnBack:             $('#btn-back'),
    btnOpenSearch:       $('#btn-open-search'),
    btnOpenShortcuts:    $('#btn-open-shortcuts'),
    btnReset:            $('#btn-reset'),

    // --- Display: Progress & Badges ---
    progressContainer:   $('#progress-container'),
    progressBar:         $('#progress-bar'),
    currentInfoBadge:    $('#current-info-badge'),
    difficultyBadge:     $('#difficulty-badge'),
    timerCountdownBadge: $('#timer-countdown-badge'),
    timerRemainingText:  $('#timer-remaining-text'),
    readCount:           $('#read-count'),
    totalCount:          $('#total-count'),
    btnBookmarkToggle:   $('#btn-bookmark-toggle'),

    // --- Display: Translation Toggles ---
    toggleGu:            $('#toggle-gu'),
    toggleHi:            $('#toggle-hi'),
    toggleBoth:          $('#toggle-both'),

    // --- Display: Sentence Stage ---
    sentenceText:        $('#sentence-text'),
    peekIndicator:       $('#peek-indicator'),
    gujaratiCard:        $('#gujarati-card'),
    hindiCard:           $('#hindi-card'),
    gujaratiText:        $('#gujarati-text'),
    hindiText:           $('#hindi-text'),

    // --- Display: Speech Controls ---
    btnTtsSpeak:         $('#btn-tts-speak'),
    btnTtsSpeed:         $('#btn-tts-speed'),
    btnSttMic:           $('#btn-stt-mic'),
    sttFeedbackPanel:    $('#stt-feedback-panel'),
    sttStatusLabel:      $('#stt-status-label'),
    sttScoreBadge:       $('#stt-score-badge'),
    btnCloseStt:         $('#btn-close-stt'),
    sttDiffOutput:       $('#stt-diff-output'),

    // --- Display: Navigation ---
    btnPrev:             $('#btn-prev'),
    btnPauseResume:      $('#btn-pause-resume'),
    btnNext:             $('#btn-next'),

    // --- Modals ---
    searchModal:         $('#search-modal'),
    btnCloseSearch:      $('#btn-close-search'),
    searchQueryInput:    $('#search-query-input'),
    searchResultCount:   $('#search-result-count'),
    searchResultsList:   $('#search-results-list'),

    shortcutsModal:      $('#shortcuts-modal'),
    btnCloseShortcuts:   $('#btn-close-shortcuts'),

    confirmModal:        $('#confirm-modal'),
    confirmTitle:        $('#confirm-title'),
    confirmMessage:      $('#confirm-message'),
    btnConfirmCancel:    $('#btn-confirm-cancel'),
    btnConfirmOk:        $('#btn-confirm-ok'),

    // --- Toast ---
    toastContainer:      $('#toast-container')
  };

  /* ==========================================================================
     2. STORAGE MANAGER — Namespaced localStorage with safe JSON parsing
     ========================================================================== */

  const StorageManager = {
    _defaultState() {
      return {
        uniqueReadIds: [],
        bookmarkedIds: [],
        lastSequenceIndexByTier: { all: 0, beginner: 0, intermediate: 0, advanced: 0 },
        translationPrefs: { showGu: false, showHi: false },
        timerPrefs: { enabled: false, seconds: 5 },
        selectedTier: 'all',
        ttsRate: 1.0
      };
    },

    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return this._defaultState();
        const parsed = JSON.parse(raw);
        const defaults = this._defaultState();
        // Merge with defaults to guard against missing keys from older schema
        return {
          uniqueReadIds:          Array.isArray(parsed.uniqueReadIds)    ? parsed.uniqueReadIds    : defaults.uniqueReadIds,
          bookmarkedIds:          Array.isArray(parsed.bookmarkedIds)    ? parsed.bookmarkedIds    : defaults.bookmarkedIds,
          lastSequenceIndexByTier: { ...defaults.lastSequenceIndexByTier, ...(parsed.lastSequenceIndexByTier || {}) },
          translationPrefs:       { ...defaults.translationPrefs,       ...(parsed.translationPrefs || {}) },
          timerPrefs:             { ...defaults.timerPrefs,             ...(parsed.timerPrefs || {}) },
          selectedTier:           parsed.selectedTier || defaults.selectedTier,
          ttsRate:                typeof parsed.ttsRate === 'number' ? parsed.ttsRate : defaults.ttsRate
        };
      } catch (e) {
        console.warn('[StorageManager] Failed to parse localStorage, using defaults:', e);
        return this._defaultState();
      }
    },

    save(stateObj) {
      try {
        const serializable = {
          uniqueReadIds:          Array.from(stateObj.uniqueReadIds),
          bookmarkedIds:          Array.from(stateObj.bookmarkedIds),
          lastSequenceIndexByTier: stateObj.lastSequenceIndexByTier,
          translationPrefs:       stateObj.translationPrefs,
          timerPrefs:             stateObj.timerPrefs,
          selectedTier:           stateObj.selectedTier,
          ttsRate:                stateObj.ttsRate
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
      } catch (e) {
        console.warn('[StorageManager] Failed to write localStorage:', e);
      }
    },

    clear() {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) { /* silent */ }
    }
  };

  /* ==========================================================================
     3. APPLICATION STATE (Runtime, Mutable)
     ========================================================================== */

  /** The full normalized sentence array — set once by initDataEngine() */
  let allSentences = [];

  /** Pre-computed tier pools (references into allSentences) */
  const tierPools = { all: [], beginner: [], intermediate: [], advanced: [] };

  /** Active pool for current mode + filter */
  let activePool = [];

  /** Session navigation history (stores indices into activePool) */
  let sessionHistory = [];
  let historyPointer = -1;

  /** Current active mode: 'sequence' | 'random' | 'bookmarks' */
  let currentMode = null;

  /** Persistent state object (loaded from localStorage, kept in sync) */
  const state = {
    uniqueReadIds:          new Set(),
    bookmarkedIds:          new Set(),
    lastSequenceIndexByTier: { all: 0, beginner: 0, intermediate: 0, advanced: 0 },
    translationPrefs:       { showGu: false, showHi: false },
    timerPrefs:             { enabled: false, seconds: 5 },
    selectedTier:           'all',
    ttsRate:                1.0
  };

  /** Pending confirm-modal callback */
  let _confirmCallback = null;

  /** Peeking state — temporary translation reveal toggled by sentence tap */
  let _isPeeking = false;

  /* ==========================================================================
     3b. HIGH-PRECISION TIMER STATE (requestAnimationFrame-driven)
     ========================================================================== */

  const timerState = {
    isRunning:     false,
    isPaused:      false,
    totalMs:       5000,   // Total duration for one cycle (derived from timerPrefs.seconds)
    remainingMs:   5000,   // Milliseconds left in current cycle
    lastFrameTime: 0,      // performance.now() of last rAF frame
    rafId:         null    // requestAnimationFrame handle for cancellation
  };

  /* ==========================================================================
     4. UTILITY HELPERS
     ========================================================================== */

  /**
   * Count English words in a sentence string.
   * Splits on whitespace, filtering out empty tokens.
   */
  function countWords(str) {
    if (!str || typeof str !== 'string') return 0;
    return str.trim().split(/\s+/).filter(Boolean).length;
  }

  /**
   * Classify a word count into difficulty tiers.
   * beginner: 1-4 words, intermediate: 5-8 words, advanced: 9+ words.
   */
  function getDifficultyTier(wc) {
    if (wc <= 4) return 'beginner';
    if (wc <= 8) return 'intermediate';
    return 'advanced';
  }

  /**
   * Capitalize first letter of a string.
   */
  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /**
   * Clamp a number within [min, max].
   */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /* ==========================================================================
     5. TOAST NOTIFICATION SYSTEM (Non-blocking, auto-dismiss)
     ========================================================================== */

  const TOAST_ICONS = {
    info:    'ℹ️',
    success: '✅',
    warning: '⚠️',
    error:   '❌',
    bookmark:'⭐'
  };

  /**
   * Show a brief, non-blocking toast notification.
   * @param {string} message  — Toast body text
   * @param {'info'|'success'|'warning'|'error'|'bookmark'} type — Determines icon
   * @param {number} duration — Auto-dismiss after ms (default 3000)
   */
  function showToast(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = 'toast-item';
    toast.innerHTML = `<span class="toast-icon">${TOAST_ICONS[type] || TOAST_ICONS.info}</span><span class="toast-text">${message}</span>`;
    DOM.toastContainer.appendChild(toast);

    const dismissTimer = setTimeout(() => {
      toast.classList.add('toast-out');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, duration);

    // Click to dismiss early
    toast.addEventListener('click', () => {
      clearTimeout(dismissTimer);
      toast.classList.add('toast-out');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    });
  }

  /* ==========================================================================
     6. CUSTOM CONFIRMATION MODAL (Replaces native confirm/alert)
     ========================================================================== */

  /**
   * Show a custom confirmation dialog. Returns via callback.
   * @param {string} title
   * @param {string} message
   * @param {Function} onConfirm — Called when user clicks "OK"
   * @param {string} [okLabel='Confirm Reset']
   */
  function showConfirmModal(title, message, onConfirm, okLabel) {
    DOM.confirmTitle.textContent = title;
    DOM.confirmMessage.textContent = message;
    if (okLabel) DOM.btnConfirmOk.textContent = okLabel;
    _confirmCallback = onConfirm;
    DOM.confirmModal.classList.remove('hidden');
  }

  function _hideConfirmModal() {
    DOM.confirmModal.classList.add('hidden');
    _confirmCallback = null;
  }

  /* ==========================================================================
     7. DATA ENGINE — Loading, Normalization & Indexing
     ========================================================================== */

  /**
   * Attempt to load and normalize sentence data.
   * Priority: SENTENCES_DATA global > fetch('sentences.json') > emergency fallback.
   */
  async function initDataEngine() {
    let rawTuples = null;

    // 1. Try the global SENTENCES_DATA from data.js
    if (typeof SENTENCES_DATA !== 'undefined' && Array.isArray(SENTENCES_DATA) && SENTENCES_DATA.length > 0) {
      rawTuples = SENTENCES_DATA;
      console.log(`[DataEngine] Loaded ${rawTuples.length} sentences from data.js`);
    }

    // 2. Async fallback: fetch sentences.json
    if (!rawTuples) {
      try {
        const res = await fetch('sentences.json');
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json) && json.length > 0) {
            rawTuples = json;
            console.log(`[DataEngine] Loaded ${rawTuples.length} sentences from sentences.json`);
          }
        }
      } catch (e) {
        console.warn('[DataEngine] Failed to fetch sentences.json:', e);
      }
    }

    // 3. Emergency fallback
    if (!rawTuples) {
      rawTuples = EMERGENCY_FALLBACK;
      console.warn('[DataEngine] Using emergency fallback data (10 sentences)');
    }

    // --- O(N) Normalization & Indexing ---
    allSentences = rawTuples.map((tuple, idx) => {
      const en = String(tuple[0] || '').trim();
      const wc = countWords(en);
      return {
        id:        idx,
        en:        en,
        gu:        String(tuple[1] || '').trim(),
        hi:        String(tuple[2] || '').trim(),
        wordCount: wc,
        tier:      getDifficultyTier(wc)
      };
    });

    // Build tier pools
    tierPools.all = allSentences;
    tierPools.beginner = [];
    tierPools.intermediate = [];
    tierPools.advanced = [];

    for (const s of allSentences) {
      tierPools[s.tier].push(s);
    }

    // Render counts on Setup view
    DOM.countAll.textContent          = tierPools.all.length.toLocaleString();
    DOM.countBeginner.textContent     = tierPools.beginner.length.toLocaleString();
    DOM.countIntermediate.textContent = tierPools.intermediate.length.toLocaleString();
    DOM.countAdvanced.textContent     = tierPools.advanced.length.toLocaleString();

    console.log(`[DataEngine] Indexed — All: ${tierPools.all.length}, Beginner: ${tierPools.beginner.length}, Intermediate: ${tierPools.intermediate.length}, Advanced: ${tierPools.advanced.length}`);
  }

  /* ==========================================================================
     8. STATE HYDRATION — Load persisted state into runtime Sets & objects
     ========================================================================== */

  function hydrateState() {
    const saved = StorageManager.load();

    state.uniqueReadIds          = new Set(saved.uniqueReadIds);
    state.bookmarkedIds          = new Set(saved.bookmarkedIds);
    state.lastSequenceIndexByTier = { ...saved.lastSequenceIndexByTier };
    state.translationPrefs       = { ...saved.translationPrefs };
    state.timerPrefs             = { ...saved.timerPrefs };
    state.selectedTier           = saved.selectedTier;
    state.ttsRate                = saved.ttsRate;
  }

  function persistState() {
    StorageManager.save(state);
  }

  /* ==========================================================================
     9. SETUP VIEW — UI Sync & Controls
     ========================================================================== */

  /**
   * Refresh all setup-view counters/badges from current state.
   */
  function refreshSetupCounters() {
    // Overall read count across the ENTIRE dataset
    DOM.setupReadCount.textContent     = state.uniqueReadIds.size.toLocaleString();
    DOM.setupTotalCount.textContent    = allSentences.length.toLocaleString();
    DOM.setupBookmarkCount.textContent = state.bookmarkedIds.size.toLocaleString();
    DOM.btnBookmarkCount.textContent   = state.bookmarkedIds.size.toLocaleString();
  }

  /**
   * Get the currently filtered pool based on state.selectedTier.
   */
  function getFilteredPool() {
    return tierPools[state.selectedTier] || tierPools.all;
  }

  /**
   * Update the sequence config panel labels and resume banner
   * for the current selectedTier.
   */
  function refreshSequencePanel() {
    const pool = getFilteredPool();
    const poolLen = pool.length;

    DOM.maxSeqLabel.textContent = poolLen.toLocaleString();
    DOM.seqStartInput.max = poolLen;
    DOM.seqStartInput.value = 1;

    // Resume banner
    const savedIdx = state.lastSequenceIndexByTier[state.selectedTier] || 0;
    if (savedIdx > 0 && savedIdx < poolLen) {
      DOM.resumeBanner.classList.remove('hidden');
      const displayNum = savedIdx + 1;
      DOM.resumeSeqNum.textContent = displayNum.toLocaleString();
      DOM.resumeBtnNum.textContent = displayNum.toLocaleString();
    } else {
      DOM.resumeBanner.classList.add('hidden');
    }
  }

  /**
   * Apply difficulty tier selection: update pill active states,
   * persist, and refresh sequence panel.
   */
  function selectTier(tier) {
    state.selectedTier = tier;
    persistState();

    // Update pill active states & aria
    DOM.difficultyPills.forEach(btn => {
      const isCurrent = btn.dataset.tier === tier;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-checked', isCurrent ? 'true' : 'false');
    });

    refreshSequencePanel();
  }

  /**
   * Sync timer panel UI from state on page load.
   */
  function syncTimerPanelUI() {
    DOM.timerToggle.checked = state.timerPrefs.enabled;
    DOM.timerSecondsInput.value = state.timerPrefs.seconds;

    if (state.timerPrefs.enabled) {
      DOM.timerDurationWrap.classList.remove('hidden');
    } else {
      DOM.timerDurationWrap.classList.add('hidden');
    }

    // Highlight matching preset chip
    DOM.presetChips.forEach(chip => {
      chip.classList.toggle('active', parseInt(chip.dataset.sec, 10) === state.timerPrefs.seconds);
    });
  }

  /* ==========================================================================
     10. VIEW TRANSITIONS — Setup <-> Display
     ========================================================================== */

  function switchToView(viewId) {
    DOM.setupView.classList.remove('active');
    DOM.setupView.classList.add('hidden');
    DOM.displayView.classList.remove('active');
    DOM.displayView.classList.add('hidden');

    const target = viewId === 'setup' ? DOM.setupView : DOM.displayView;
    target.classList.remove('hidden');
    target.classList.add('active');

    // Scroll to top on view switch
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBackToSetup() {
    // Stop running timer
    stopTimer();
    // Stop any active TTS/STT
    stopTts();
    stopStt();
    DOM.sttFeedbackPanel.classList.add('hidden');

    // Reset peek state
    _isPeeking = false;

    currentMode = null;
    activePool = [];
    sessionHistory = [];
    historyPointer = -1;

    // Refresh setup counters
    refreshSetupCounters();
    refreshSequencePanel();

    switchToView('setup');
  }

  /* ==========================================================================
     11. MODE LAUNCH — Sequence, Random, Bookmarks
     ========================================================================== */

  /**
   * Start a practice session in the given mode.
   * @param {'sequence'|'random'|'bookmarks'} mode
   * @param {number} [startIndex=0] — For sequence mode: 0-based index into the filtered pool
   */
  function startSession(mode, startIndex = 0) {
    currentMode = mode;
    sessionHistory = [];
    historyPointer = -1;

    if (mode === 'bookmarks') {
      // Build pool from bookmarked IDs across all sentences
      activePool = allSentences.filter(s => state.bookmarkedIds.has(s.id));
      if (activePool.length === 0) {
        showToast('No bookmarked sentences yet! Click ☆ on any sentence to save it.', 'warning');
        currentMode = null;
        return;
      }
    } else {
      activePool = getFilteredPool();
    }

    if (activePool.length === 0) {
      showToast('No sentences available for the selected filter.', 'warning');
      currentMode = null;
      return;
    }

    // Update Display view counters
    updateDisplayReadCounter();

    switchToView('display');

    // Initialize timer UI elements based on prefs
    initTimerUIForSession();

    // Navigate to the starting sentence
    if (mode === 'sequence') {
      const clamped = clamp(startIndex, 0, activePool.length - 1);
      navigateToPoolIndex(clamped);
    } else if (mode === 'random') {
      navigateRandom();
    } else if (mode === 'bookmarks') {
      navigateToPoolIndex(0);
    }
  }

  /* ==========================================================================
     12. NAVIGATION — Pool Traversal & History
     ========================================================================== */

  /**
   * Navigate to a specific index in the activePool and push to session history.
   */
  function navigateToPoolIndex(poolIdx) {
    if (poolIdx < 0 || poolIdx >= activePool.length) return;

    // If navigating forward past current history pointer, truncate forward history
    if (historyPointer < sessionHistory.length - 1) {
      sessionHistory.splice(historyPointer + 1);
    }

    sessionHistory.push(poolIdx);
    historyPointer = sessionHistory.length - 1;

    renderCurrentSentence();
  }

  /**
   * Navigate to the next sentence (mode-aware).
   */
  function navigateNext() {
    if (!currentMode || activePool.length === 0) return;

    // If we can go forward in session history (user pressed back earlier)
    if (historyPointer < sessionHistory.length - 1) {
      historyPointer++;
      renderCurrentSentence();
      return;
    }

    if (currentMode === 'sequence') {
      const currentPoolIdx = sessionHistory[historyPointer];
      const nextIdx = currentPoolIdx + 1;
      if (nextIdx >= activePool.length) {
        showToast('🎉 You\'ve reached the end of this sequence!', 'success');
        return;
      }
      navigateToPoolIndex(nextIdx);
    } else if (currentMode === 'random') {
      navigateRandom();
    } else if (currentMode === 'bookmarks') {
      const currentPoolIdx = sessionHistory[historyPointer];
      const nextIdx = currentPoolIdx + 1;
      if (nextIdx >= activePool.length) {
        showToast('🎉 You\'ve reviewed all bookmarked sentences!', 'success');
        return;
      }
      navigateToPoolIndex(nextIdx);
    }
  }

  /**
   * Navigate to the previous sentence in session history.
   */
  function navigatePrev() {
    if (historyPointer <= 0) {
      showToast('Already at the first sentence.', 'info');
      return;
    }
    historyPointer--;
    renderCurrentSentence();
  }

  /**
   * Pick a random unread sentence from the active pool.
   * If all read, prompt user to reset.
   */
  function navigateRandom() {
    // Find unread items in the active pool
    const unreadIndices = [];
    for (let i = 0; i < activePool.length; i++) {
      if (!state.uniqueReadIds.has(activePool[i].id)) {
        unreadIndices.push(i);
      }
    }

    if (unreadIndices.length === 0) {
      // All read! Congratulate and offer reset
      showConfirmModal(
        '🎉 All Done!',
        `Amazing! You've read all ${activePool.length.toLocaleString()} sentences in this pool. Would you like to reset read progress for the "${capitalize(state.selectedTier)}" filter and keep going?`,
        () => {
          // Reset read IDs for the current pool
          for (const s of activePool) {
            state.uniqueReadIds.delete(s.id);
          }
          persistState();
          refreshSetupCounters();
          updateDisplayReadCounter();
          showToast('Read progress reset for this pool. Keep going! 🚀', 'success');
          navigateRandom(); // Recurse now that there are unread items
        },
        'Reset & Continue'
      );
      return;
    }

    // Pick uniformly at random
    const picked = unreadIndices[Math.floor(Math.random() * unreadIndices.length)];
    navigateToPoolIndex(picked);
  }

  /* ==========================================================================
     13. SENTENCE RENDERING — Display & State Sync
     ========================================================================== */

  /**
   * Render the current sentence from sessionHistory[historyPointer].
   * Updates text, badges, bookmark state, read tracking, and translations.
   */
  function renderCurrentSentence() {
    if (historyPointer < 0 || historyPointer >= sessionHistory.length) return;
    const poolIdx = sessionHistory[historyPointer];
    if (poolIdx < 0 || poolIdx >= activePool.length) return;

    const item = activePool[poolIdx];

    // --- Smooth fade transition on sentence text ---
    DOM.sentenceText.classList.add('fade-out');

    // Wait for the CSS transition to complete before swapping text
    requestAnimationFrame(() => {
      setTimeout(() => {
        // Update text content
        DOM.sentenceText.textContent = item.en;
        DOM.gujaratiText.textContent = item.gu;
        DOM.hindiText.textContent    = item.hi;

        // Remove fade class
        DOM.sentenceText.classList.remove('fade-out');

        // --- Reset Peek state ---
        _isPeeking = false;

        // --- Close any open STT panel & stop active speech ---
        stopStt();
        stopTts();
        DOM.sttFeedbackPanel.classList.add('hidden');
        DOM.sttDiffOutput.innerHTML = '';
        DOM.sttScoreBadge.classList.add('hidden');
        DOM.sttStatusLabel.textContent = 'Listening...';
        DOM.btnSttMic.classList.remove('listening');

      }, 80); // 80ms matches half the fade-out transition
    });

    // --- Mark as read ---
    state.uniqueReadIds.add(item.id);

    // --- Persist sequence position ---
    if (currentMode === 'sequence') {
      state.lastSequenceIndexByTier[state.selectedTier] = poolIdx;
    }

    persistState();

    // --- Update Display View Badges ---
    updateInfoBadge(item, poolIdx);
    updateDifficultyBadge(item.tier);
    updateDisplayReadCounter();
    updateBookmarkButton(item.id);

    // --- Sync translation card visibility from prefs ---
    updateTranslationUI();

    // --- Restart timer if enabled ---
    restartTimer();
  }

  /**
   * Update the #current-info-badge text.
   */
  function updateInfoBadge(item, poolIdx) {
    const displayNum = poolIdx + 1;

    if (currentMode === 'sequence') {
      DOM.currentInfoBadge.textContent = `Sequence #${displayNum.toLocaleString()}`;
    } else if (currentMode === 'random') {
      DOM.currentInfoBadge.textContent = `Random Q: ${displayNum} (ID #${(item.id + 1).toLocaleString()})`;
    } else if (currentMode === 'bookmarks') {
      DOM.currentInfoBadge.textContent = `Bookmark ${displayNum} / ${activePool.length}`;
    }
  }

  /**
   * Update the difficulty badge visual style.
   */
  function updateDifficultyBadge(tier) {
    DOM.difficultyBadge.textContent = capitalize(tier);
    DOM.difficultyBadge.className = `tier-badge ${tier}`;
  }

  /**
   * Update the Read counter in the Display view.
   * Counts how many items in the activePool are in uniqueReadIds.
   */
  function updateDisplayReadCounter() {
    let readInPool = 0;
    for (const s of activePool) {
      if (state.uniqueReadIds.has(s.id)) readInPool++;
    }
    DOM.readCount.textContent  = readInPool.toLocaleString();
    DOM.totalCount.textContent = activePool.length.toLocaleString();
  }

  /**
   * Update the bookmark toggle button for the given sentence ID.
   */
  function updateBookmarkButton(sentenceId) {
    const isBookmarked = state.bookmarkedIds.has(sentenceId);
    DOM.btnBookmarkToggle.textContent = isBookmarked ? '★' : '☆';
    DOM.btnBookmarkToggle.classList.toggle('active', isBookmarked);
  }

  /**
   * Toggle bookmark for the currently displayed sentence.
   */
  function toggleBookmark() {
    if (historyPointer < 0 || historyPointer >= sessionHistory.length) return;
    const poolIdx = sessionHistory[historyPointer];
    const item = activePool[poolIdx];
    if (!item) return;

    if (state.bookmarkedIds.has(item.id)) {
      state.bookmarkedIds.delete(item.id);
      showToast('Bookmark removed.', 'info');
    } else {
      state.bookmarkedIds.add(item.id);
      showToast('Sentence bookmarked! ⭐', 'bookmark');
    }

    persistState();
    updateBookmarkButton(item.id);
    refreshSetupCounters();
  }

  /* ==========================================================================
     14. TRANSLATION CARD MANAGEMENT — Individual, Combined & Peek Toggle
     ========================================================================== */

  /**
   * Master UI sync for translation cards.
   * Uses both global prefs (showGu, showHi) and temporary _isPeeking state.
   */
  function updateTranslationUI() {
    const { showGu, showHi } = state.translationPrefs;
    const bothGlobalOn = showGu && showHi;

    // Effective visibility includes peek state
    const effectiveGu = showGu || _isPeeking;
    const effectiveHi = showHi || _isPeeking;

    // --- Expand / collapse cards ---
    DOM.gujaratiCard.classList.toggle('collapsed', !effectiveGu);
    DOM.hindiCard.classList.toggle('collapsed', !effectiveHi);

    // --- Toggle button active states (based on GLOBAL prefs, not peek) ---
    DOM.toggleGu.classList.toggle('active', showGu);
    DOM.toggleGu.setAttribute('aria-pressed', showGu ? 'true' : 'false');

    DOM.toggleHi.classList.toggle('active', showHi);
    DOM.toggleHi.setAttribute('aria-pressed', showHi ? 'true' : 'false');

    DOM.toggleBoth.classList.toggle('active', bothGlobalOn);
    DOM.toggleBoth.setAttribute('aria-pressed', bothGlobalOn ? 'true' : 'false');

    // --- Peek indicator ---
    if (bothGlobalOn) {
      // Both are permanently on — hide indicator entirely
      DOM.peekIndicator.style.display = 'none';
    } else if (_isPeeking) {
      DOM.peekIndicator.style.display = '';
      DOM.peekIndicator.textContent = '👁️ Peeking translations (click sentence to hide)';
      DOM.peekIndicator.classList.add('peeking');
    } else {
      DOM.peekIndicator.style.display = '';
      DOM.peekIndicator.textContent = '👁️ Tap English sentence to peek translations';
      DOM.peekIndicator.classList.remove('peeking');
    }
  }

  /** Legacy alias for Part 2 compatibility */
  function syncTranslationCards() {
    updateTranslationUI();
  }

  /**
   * Toggle Gujarati translation visibility.
   */
  function toggleGujarati() {
    state.translationPrefs.showGu = !state.translationPrefs.showGu;
    _isPeeking = false;
    persistState();
    updateTranslationUI();
  }

  /**
   * Toggle Hindi translation visibility.
   */
  function toggleHindi() {
    state.translationPrefs.showHi = !state.translationPrefs.showHi;
    _isPeeking = false;
    persistState();
    updateTranslationUI();
  }

  /**
   * Toggle both translations simultaneously.
   * If both currently on → turn both off. Otherwise → turn both on.
   */
  function toggleBothTranslations() {
    const bothCurrentlyOn = state.translationPrefs.showGu && state.translationPrefs.showHi;
    state.translationPrefs.showGu = !bothCurrentlyOn;
    state.translationPrefs.showHi = !bothCurrentlyOn;
    _isPeeking = false;
    persistState();
    updateTranslationUI();
  }

  /* ==========================================================================
     15. UNIVERSAL HIGH-PRECISION TIMER ENGINE (requestAnimationFrame)
     ========================================================================== */

  /**
   * Initialize timer-related UI elements when a session starts.
   * Shows/hides progress bar, countdown badge, and pause button.
   */
  function initTimerUIForSession() {
    if (state.timerPrefs.enabled) {
      DOM.progressContainer.classList.remove('hidden');
      DOM.timerCountdownBadge.classList.remove('hidden');
      DOM.btnPauseResume.classList.remove('hidden');
      DOM.btnPauseResume.innerHTML = '⏸️ Pause';
      DOM.btnPauseResume.classList.remove('paused-active');
      DOM.timerCountdownBadge.classList.remove('paused-pulse');
      // Set progress bar to instant-update mode (rAF drives width)
      DOM.progressBar.style.transition = 'none';
    } else {
      DOM.progressContainer.classList.add('hidden');
      DOM.timerCountdownBadge.classList.add('hidden');
      DOM.btnPauseResume.classList.add('hidden');
    }
  }

  /**
   * Start (or restart) the timer for a new sentence.
   * Called by renderCurrentSentence() when timer is enabled.
   */
  function startTimer() {
    if (!state.timerPrefs.enabled) return;

    // Cancel any in-flight animation frame
    if (timerState.rafId) {
      cancelAnimationFrame(timerState.rafId);
      timerState.rafId = null;
    }

    timerState.totalMs       = state.timerPrefs.seconds * 1000;
    timerState.remainingMs   = timerState.totalMs;
    timerState.isRunning     = true;
    timerState.isPaused      = false;
    timerState.lastFrameTime = performance.now();

    // Reset UI
    DOM.progressBar.style.width = '0%';
    DOM.timerRemainingText.textContent = (timerState.totalMs / 1000).toFixed(1) + 's';
    DOM.btnPauseResume.innerHTML = '⏸️ Pause';
    DOM.btnPauseResume.classList.remove('paused-active');
    DOM.timerCountdownBadge.classList.remove('paused-pulse');

    // Kick off the animation loop
    timerState.rafId = requestAnimationFrame(timerLoop);
  }

  /**
   * The core 60fps animation loop.
   * Decrements remainingMs by real elapsed delta each frame.
   */
  function timerLoop(now) {
    if (!timerState.isRunning) return;

    if (!timerState.isPaused) {
      const delta = now - timerState.lastFrameTime;
      timerState.lastFrameTime = now;
      timerState.remainingMs = Math.max(0, timerState.remainingMs - delta);

      // Update progress bar
      const elapsedPct = ((timerState.totalMs - timerState.remainingMs) / timerState.totalMs) * 100;
      DOM.progressBar.style.width = elapsedPct + '%';

      // Update countdown text
      DOM.timerRemainingText.textContent = (timerState.remainingMs / 1000).toFixed(1) + 's';

      // Timer expired → auto-advance
      if (timerState.remainingMs <= 0) {
        timerState.isRunning = false;
        timerState.rafId = null;
        DOM.progressBar.style.width = '100%';
        DOM.timerRemainingText.textContent = '0.0s';
        // Auto-advance to next sentence
        navigateNext();
        return;
      }
    } else {
      // While paused, keep updating lastFrameTime so we don't get a
      // massive delta spike when we resume.
      timerState.lastFrameTime = now;
    }

    timerState.rafId = requestAnimationFrame(timerLoop);
  }

  /**
   * Pause the timer — freezes the progress bar at the exact pixel.
   */
  function pauseTimer() {
    if (!timerState.isRunning || timerState.isPaused) return;
    timerState.isPaused = true;

    DOM.btnPauseResume.innerHTML = '▶️ Play';
    DOM.btnPauseResume.classList.add('paused-active');
    DOM.timerCountdownBadge.classList.add('paused-pulse');

    // Update countdown to show paused icon
    DOM.timerRemainingText.textContent = (timerState.remainingMs / 1000).toFixed(1) + 's';
  }

  /**
   * Resume the timer from exactly where it was paused.
   */
  function resumeTimer() {
    if (!timerState.isRunning || !timerState.isPaused) return;
    timerState.isPaused = false;
    timerState.lastFrameTime = performance.now();

    DOM.btnPauseResume.innerHTML = '⏸️ Pause';
    DOM.btnPauseResume.classList.remove('paused-active');
    DOM.timerCountdownBadge.classList.remove('paused-pulse');
  }

  /**
   * Toggle between pause and resume.
   */
  function togglePauseResume() {
    if (!timerState.isRunning) return;
    if (timerState.isPaused) {
      resumeTimer();
    } else {
      pauseTimer();
    }
  }

  /**
   * Stop the timer completely (used when leaving display view or
   * when timer is disabled).
   */
  function stopTimer() {
    timerState.isRunning = false;
    timerState.isPaused  = false;
    if (timerState.rafId) {
      cancelAnimationFrame(timerState.rafId);
      timerState.rafId = null;
    }
    DOM.progressBar.style.width = '0%';
  }

  /**
   * Restart the timer for a new sentence.
   * Preserves the user's explicit pause intent: if they paused manually,
   * a new card keeps the timer paused. Otherwise, auto-resume.
   */
  function restartTimer() {
    if (!state.timerPrefs.enabled) return;

    // Capture whether user had explicitly paused
    const wasPaused = timerState.isPaused;

    startTimer();

    // If user had paused, keep it paused on the new card
    if (wasPaused) {
      pauseTimer();
    }
  }

  /* ==========================================================================
     16. RESET READ PROGRESS (with custom confirm modal)
     ========================================================================== */

  function promptResetReadProgress() {
    const pool = activePool.length > 0 ? activePool : getFilteredPool();
    const tierName = capitalize(state.selectedTier);

    // Pause timer while confirm dialog is open
    if (timerState.isRunning && !timerState.isPaused) {
      pauseTimer();
    }

    showConfirmModal(
      'Reset Read Progress?',
      `This will clear the read status for all ${pool.length.toLocaleString()} sentences in the "${tierName}" filter. Bookmarks will NOT be removed. This action cannot be undone.`,
      () => {
        for (const s of pool) {
          state.uniqueReadIds.delete(s.id);
        }
        persistState();
        updateDisplayReadCounter();
        refreshSetupCounters();
        showToast(`Read progress reset for "${tierName}" (${pool.length.toLocaleString()} sentences).`, 'success');
      },
      'Reset Progress'
    );
  }

  /* ==========================================================================
     17. TAP-TO-PEEK (Toggle-based translation peek on sentence click)
     ========================================================================== */

  /**
   * Handle clicking the English sentence text to toggle peek.
   * Only active when at least one translation is globally hidden.
   * Auto-pauses the timer while peeking so the user can read.
   */
  function handlePeek() {
    // If both translations are permanently on, peek is not needed
    if (state.translationPrefs.showGu && state.translationPrefs.showHi) return;

    // Toggle peek state
    _isPeeking = !_isPeeking;
    updateTranslationUI();

    // Timer interaction: pause while peeking, resume when unpeeling
    if (state.timerPrefs.enabled && timerState.isRunning) {
      if (_isPeeking && !timerState.isPaused) {
        pauseTimer();
      } else if (!_isPeeking && timerState.isPaused) {
        resumeTimer();
      }
    }
  }

  /* ==========================================================================
     18. CSS FADE UTILITY (for sentence transitions)
     ========================================================================== */

  // Inject the fade-out transition style if not already present
  (function injectFadeStyle() {
    const styleEl = document.createElement('style');
    styleEl.textContent = `
      .sentence-text.fade-out {
        opacity: 0;
        transform: translateY(4px);
        transition: opacity 0.12s ease, transform 0.12s ease;
      }
      .sentence-text:not(.fade-out) {
        transition: opacity 0.15s ease, transform 0.15s ease;
      }
    `;
    document.head.appendChild(styleEl);
  })();

  /* ==========================================================================
     19. EVENT BINDING — All Setup & Display interactions
     ========================================================================== */

  function bindEvents() {

    // --- Difficulty Tier Pills ---
    DOM.difficultyPills.forEach(btn => {
      btn.addEventListener('click', () => {
        selectTier(btn.dataset.tier);
      });
    });

    // --- Timer Toggle Switch ---
    DOM.timerToggle.addEventListener('change', () => {
      state.timerPrefs.enabled = DOM.timerToggle.checked;
      if (state.timerPrefs.enabled) {
        DOM.timerDurationWrap.classList.remove('hidden');
      } else {
        DOM.timerDurationWrap.classList.add('hidden');
      }
      persistState();
    });

    // --- Timer Duration Input ---
    DOM.timerSecondsInput.addEventListener('input', () => {
      const val = parseInt(DOM.timerSecondsInput.value, 10);
      if (isNaN(val) || val < 1 || val > 120) {
        DOM.timerError.classList.remove('hidden');
      } else {
        DOM.timerError.classList.add('hidden');
        state.timerPrefs.seconds = val;
        persistState();
        // Update preset chip highlights
        DOM.presetChips.forEach(chip => {
          chip.classList.toggle('active', parseInt(chip.dataset.sec, 10) === val);
        });
      }
    });

    // --- Preset Chips ---
    DOM.presetChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const sec = parseInt(chip.dataset.sec, 10);
        DOM.timerSecondsInput.value = sec;
        state.timerPrefs.seconds = sec;
        DOM.timerError.classList.add('hidden');
        persistState();
        DOM.presetChips.forEach(c => c.classList.toggle('active', c === chip));
      });
    });

    // --- Sequence Accordion Trigger ---
    DOM.btnSeqTrigger.addEventListener('click', () => {
      const isOpen = !DOM.sequenceConfig.classList.contains('hidden');
      if (isOpen) {
        DOM.sequenceConfig.classList.add('hidden');
        DOM.seqAccordion.classList.remove('open');
      } else {
        DOM.sequenceConfig.classList.remove('hidden');
        DOM.seqAccordion.classList.add('open');
        refreshSequencePanel();
      }
    });

    // --- Resume Sequence ---
    DOM.btnResumeSeq.addEventListener('click', () => {
      const savedIdx = state.lastSequenceIndexByTier[state.selectedTier] || 0;
      startSession('sequence', savedIdx);
    });

    // --- Start Sequence from Custom Index ---
    DOM.btnStartSeq.addEventListener('click', () => {
      const pool = getFilteredPool();
      const rawVal = parseInt(DOM.seqStartInput.value, 10);
      if (isNaN(rawVal) || rawVal < 1) {
        showToast('Please enter a valid starting index.', 'warning');
        return;
      }
      const clamped = clamp(rawVal, 1, pool.length);
      startSession('sequence', clamped - 1); // Convert 1-based to 0-based
    });

    // --- Random Mode ---
    DOM.btnStartRand.addEventListener('click', () => {
      startSession('random');
    });

    // --- Bookmarked Mode ---
    DOM.btnStartBookmarks.addEventListener('click', () => {
      startSession('bookmarks');
    });

    // --- Back to Menu ---
    DOM.btnBack.addEventListener('click', goBackToSetup);

    // --- Search Modal Triggers ---
    DOM.btnOpenSearchSetup.addEventListener('click', openSearchModal);
    DOM.btnOpenSearch.addEventListener('click', openSearchModal);
    DOM.btnCloseSearch.addEventListener('click', closeSearchModal);

    // --- Search Input (Debounced 150ms) ---
    DOM.searchQueryInput.addEventListener('input', (e) => {
      clearTimeout(_searchDebounceTimer);
      _searchDebounceTimer = setTimeout(() => {
        performSearch(e.target.value);
      }, 150);
    });

    // --- Search Results Card Click & Enter Key (Delegated) ---
    DOM.searchResultsList.addEventListener('click', (e) => {
      const card = e.target.closest('.search-item-card');
      if (card && card.dataset.sentenceId !== undefined) {
        jumpToSentence(parseInt(card.dataset.sentenceId, 10));
      }
    });

    DOM.searchResultsList.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const card = e.target.closest('.search-item-card');
        if (card && card.dataset.sentenceId !== undefined) {
          jumpToSentence(parseInt(card.dataset.sentenceId, 10));
        }
      }
    });

    // --- Shortcuts Button & Modal ---
    DOM.btnOpenShortcuts.addEventListener('click', () => {
      DOM.shortcutsModal.classList.remove('hidden');
    });

    DOM.btnCloseShortcuts.addEventListener('click', () => {
      DOM.shortcutsModal.classList.add('hidden');
    });

    // --- Reset Read Progress ---
    DOM.btnReset.addEventListener('click', promptResetReadProgress);

    // --- Navigation Prev / Next ---
    DOM.btnPrev.addEventListener('click', navigatePrev);
    DOM.btnNext.addEventListener('click', navigateNext);

    // --- Bookmark Toggle ---
    DOM.btnBookmarkToggle.addEventListener('click', toggleBookmark);

    // --- Translation Toggle Buttons ---
    DOM.toggleGu.addEventListener('click', toggleGujarati);
    DOM.toggleHi.addEventListener('click', toggleHindi);
    DOM.toggleBoth.addEventListener('click', toggleBothTranslations);

    // --- Tap-to-Peek on English Sentence ---
    DOM.sentenceText.addEventListener('click', handlePeek);

    // --- TTS (Text-to-Speech) Buttons ---
    DOM.btnTtsSpeak.addEventListener('click', speakCurrentSentence);
    DOM.btnTtsSpeed.addEventListener('click', cycleTtsSpeed);

    // --- STT (Speech-to-Text) Microphone Buttons ---
    DOM.btnSttMic.addEventListener('click', toggleStt);
    DOM.btnCloseStt.addEventListener('click', () => {
      stopStt();
      DOM.sttFeedbackPanel.classList.add('hidden');
    });

    // --- Confirm Modal Buttons ---
    DOM.btnConfirmCancel.addEventListener('click', _hideConfirmModal);
    DOM.btnConfirmOk.addEventListener('click', () => {
      if (typeof _confirmCallback === 'function') {
        _confirmCallback();
      }
      _hideConfirmModal();
    });

    // --- Close modals on overlay click ---
    [DOM.searchModal, DOM.shortcutsModal, DOM.confirmModal].forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          if (modal === DOM.searchModal) {
            closeSearchModal();
          } else {
            modal.classList.add('hidden');
            _confirmCallback = null;
          }
        }
      });
    });

    // --- Pause / Resume Button (true millisecond-accurate toggle) ---
    DOM.btnPauseResume.addEventListener('click', togglePauseResume);
  }

  /* ==========================================================================
     20. TEXT-TO-SPEECH (TTS) ENGINE
     ========================================================================== */

  let _availableVoices = [];
  let _isTtsSpeaking = false;
  let _ttsAutoPausedTimer = false;

  function initVoices() {
    if (typeof window.speechSynthesis === 'undefined') return;
    _availableVoices = window.speechSynthesis.getVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = () => {
        _availableVoices = window.speechSynthesis.getVoices();
      };
    }
  }

  function getBestEnglishVoice() {
    if (!_availableVoices || _availableVoices.length === 0) {
      initVoices();
    }
    const enVoices = _availableVoices.filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
    if (enVoices.length === 0) return null;

    // Prioritize high-quality natural voices (en-US, en-IN, en-GB)
    const preferred = enVoices.find(v => /google|natural|samantha|zira|david|mark|karen|daniel|rishi|veena/i.test(v.name)) ||
                      enVoices.find(v => v.lang === 'en-US') ||
                      enVoices.find(v => v.lang === 'en-IN') ||
                      enVoices.find(v => v.lang === 'en-GB') ||
                      enVoices[0];
    return preferred;
  }

  function stopTts() {
    if (typeof window.speechSynthesis !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    _isTtsSpeaking = false;
    DOM.btnTtsSpeak.classList.remove('speaking');
    DOM.btnTtsSpeak.innerHTML = '<span class="tts-icon">🔊</span> Listen';

    if (_ttsAutoPausedTimer) {
      if (timerState.isRunning && timerState.isPaused) {
        resumeTimer();
      }
      _ttsAutoPausedTimer = false;
    }
  }

  function speakCurrentSentence() {
    if (typeof window.speechSynthesis === 'undefined') {
      showToast('Text-to-Speech is not supported in this browser.', 'warning');
      return;
    }

    // Toggle off if currently speaking
    if (_isTtsSpeaking || window.speechSynthesis.speaking) {
      stopTts();
      return;
    }

    // Stop STT if listening
    stopStt();

    const curSentence = getCurrentSentence();
    const text = curSentence ? curSentence.en : (DOM.sentenceText.textContent ? DOM.sentenceText.textContent.trim() : '');
    if (!text || text === 'Loading sentence...') return;

    // Auto-Pause Timer: immediately pause so card does not advance while playing
    if (timerState.isRunning && !timerState.isPaused) {
      pauseTimer();
      _ttsAutoPausedTimer = true;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = getBestEnglishVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-US';
    }

    utterance.rate = state.ttsRate || 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      _isTtsSpeaking = true;
      DOM.btnTtsSpeak.classList.add('speaking');
      DOM.btnTtsSpeak.innerHTML = '<span class="tts-icon">🔊</span> Speaking...';
    };

    utterance.onend = () => {
      _isTtsSpeaking = false;
      DOM.btnTtsSpeak.classList.remove('speaking');
      DOM.btnTtsSpeak.innerHTML = '<span class="tts-icon">🔊</span> Listen';
      if (_ttsAutoPausedTimer) {
        if (timerState.isRunning && timerState.isPaused) {
          resumeTimer();
        }
        _ttsAutoPausedTimer = false;
      }
    };

    utterance.onerror = (e) => {
      _isTtsSpeaking = false;
      DOM.btnTtsSpeak.classList.remove('speaking');
      DOM.btnTtsSpeak.innerHTML = '<span class="tts-icon">🔊</span> Listen';
      if (_ttsAutoPausedTimer) {
        if (timerState.isRunning && timerState.isPaused) {
          resumeTimer();
        }
        _ttsAutoPausedTimer = false;
      }
      if (e.error !== 'canceled' && e.error !== 'interrupted') {
        console.warn('[TTS] Synthesis error:', e);
      }
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error('[TTS] Speak failed:', err);
      _isTtsSpeaking = false;
      DOM.btnTtsSpeak.classList.remove('speaking');
      DOM.btnTtsSpeak.innerHTML = '<span class="tts-icon">🔊</span> Listen';
    }
  }

  function cycleTtsSpeed() {
    // Toggle between 1.0 (1.0x) and 0.8 (0.8x Slow)
    state.ttsRate = state.ttsRate === 0.8 ? 1.0 : 0.8;
    const label = state.ttsRate === 0.8 ? '0.8x Slow' : '1.0x';
    DOM.btnTtsSpeed.textContent = label;
    persistState();

    showToast(`Speech rate: ${label}`, 'info', 1200);

    // If currently speaking, restart speech at the new speed
    if (_isTtsSpeaking) {
      stopTts();
      speakCurrentSentence();
    }
  }

  /* ==========================================================================
     21. SPEECH-TO-TEXT (STT) & PRONUNCIATION ASSESSMENT ENGINE
     ========================================================================== */

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  let _recognitionInstance = null;
  let _isSttListening = false;
  let _sttAutoPausedTimer = false;

  const CONTRACTIONS_MAP = {
    "i'm": ['i', 'am'],
    "don't": ['do', 'not'],
    "it's": ['it', 'is'],
    "can't": ['can', 'not'],
    "cannot": ['can', 'not'],
    "you're": ['you', 'are'],
    "let's": ['let', 'us'],
    "won't": ['will', 'not'],
    "didn't": ['did', 'not'],
    "doesn't": ['does', 'not'],
    "they're": ['they', 'are'],
    "we're": ['we', 'are'],
    "he's": ['he', 'is'],
    "she's": ['she', 'is'],
    "that's": ['that', 'is'],
    "what's": ['what', 'is'],
    "there's": ['there', 'is'],
    "who's": ['who', 'is']
  };

  function normalizeWord(w) {
    return (w || '').toLowerCase().replace(/[.,!?;:"'()\/-]/g, '').trim();
  }

  function normalizeSpokenTokens(spokenText) {
    const words = (spokenText || '').split(/\s+/).filter(Boolean);
    const tokens = [];
    words.forEach(w => {
      const rawLower = w.toLowerCase().replace(/[.,!?;:"()]/g, '');
      if (CONTRACTIONS_MAP[rawLower]) {
        tokens.push(...CONTRACTIONS_MAP[rawLower]);
      } else {
        const clean = normalizeWord(w);
        if (clean) tokens.push(clean);
      }
    });
    return tokens;
  }

  function stopStt() {
    if (_recognitionInstance) {
      try {
        _recognitionInstance.abort();
      } catch (e) {}
      _recognitionInstance = null;
    }
    _isSttListening = false;
    DOM.btnSttMic.classList.remove('listening');

    if (_sttAutoPausedTimer) {
      if (timerState.isRunning && timerState.isPaused) {
        resumeTimer();
      }
      _sttAutoPausedTimer = false;
    }
  }

  function toggleStt() {
    if (!SpeechRecognition) {
      showToast('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.', 'warning', 4500);
      return;
    }

    // If already listening, stop
    if (_isSttListening) {
      stopStt();
      DOM.sttStatusLabel.textContent = 'Listening stopped.';
      return;
    }

    // Auto-Pause Timer immediately when user clicks mic
    if (timerState.isRunning && !timerState.isPaused) {
      pauseTimer();
      _sttAutoPausedTimer = true;
    }

    // Cancel active TTS audio
    stopTts();

    try {
      _recognitionInstance = new SpeechRecognition();
      _recognitionInstance.lang = 'en-US';
      _recognitionInstance.continuous = false;
      _recognitionInstance.interimResults = true;
      _recognitionInstance.maxAlternatives = 1;

      // Unhide feedback panel, set initial status, hide score badge, pulse mic
      DOM.sttFeedbackPanel.classList.remove('hidden');
      DOM.sttScoreBadge.classList.add('hidden');
      DOM.sttStatusLabel.textContent = '🎙️ Listening... Speak the English sentence aloud';
      DOM.sttDiffOutput.innerHTML = '<span style="color: var(--text-muted); font-style: italic;">Say the English sentence aloud...</span>';
      DOM.btnSttMic.classList.add('listening');

      _recognitionInstance.onstart = () => {
        _isSttListening = true;
      };

      _recognitionInstance.onresult = (e) => {
        let interim = '';
        let final = '';

        for (let i = e.resultIndex; i < e.results.length; ++i) {
          const transcript = e.results[i][0].transcript;
          if (e.results[i].isFinal) {
            final += transcript;
          } else {
            interim += transcript;
          }
        }

        const spoken = (final || interim).trim();
        if (spoken) {
          DOM.sttStatusLabel.textContent = `🎙️ Heard: "${spoken}"`;
          DOM.sttDiffOutput.innerHTML = `<span style="color: var(--text-muted); font-style: italic;">"${escapeHtml(spoken)}"</span>`;
        }

        if (final.trim()) {
          const curSentence = getCurrentSentence();
          const targetEn = curSentence ? curSentence.en : (DOM.sentenceText.textContent ? DOM.sentenceText.textContent.trim() : '');
          gradePronunciation(targetEn, final.trim());
        }
      };

      _recognitionInstance.onerror = (e) => {
        console.warn('[STT] Recognition error:', e.error);
        _isSttListening = false;
        DOM.btnSttMic.classList.remove('listening');

        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          DOM.sttStatusLabel.textContent = 'Microphone permission blocked.';
          showToast('Microphone access was denied. Please allow microphone permissions in your browser.', 'error', 4000);
        } else if (e.error === 'no-speech') {
          DOM.sttStatusLabel.textContent = 'No speech detected. Tap mic to retry.';
          showToast('No speech detected. Tap mic to retry.', 'info', 2500);
        } else if (e.error === 'network') {
          DOM.sttStatusLabel.textContent = 'Network error during recognition.';
          showToast('Speech recognition network error.', 'warning', 3000);
        } else {
          DOM.sttStatusLabel.textContent = `Speech error: ${e.error}`;
        }

        if (_sttAutoPausedTimer) {
          if (timerState.isRunning && timerState.isPaused) {
            resumeTimer();
          }
          _sttAutoPausedTimer = false;
        }
      };

      _recognitionInstance.onend = () => {
        _isSttListening = false;
        DOM.btnSttMic.classList.remove('listening');
        if (_sttAutoPausedTimer) {
          if (timerState.isRunning && timerState.isPaused) {
            resumeTimer();
          }
          _sttAutoPausedTimer = false;
        }
      };

      _recognitionInstance.start();

    } catch (err) {
      console.error('[STT] Failed to start recognition:', err);
      _isSttListening = false;
      DOM.btnSttMic.classList.remove('listening');
      showToast('Could not access microphone.', 'error');
    }
  }

  function gradePronunciation(targetSentence, spokenTranscript) {
    const targetWords = (targetSentence || '').trim().split(/\s+/).filter(Boolean);
    if (targetWords.length === 0) return;

    const spokenTokens = normalizeSpokenTokens(spokenTranscript);
    let matchedCount = 0;
    let spokenSearchIdx = 0;
    const wordResults = [];

    targetWords.forEach(origWord => {
      const rawLower = origWord.toLowerCase().replace(/[.,!?;:"()]/g, '');
      const tokens = CONTRACTIONS_MAP[rawLower] || [normalizeWord(origWord)];

      let matchAll = true;
      let tempIdx = spokenSearchIdx;

      for (const token of tokens) {
        if (!token) continue;
        let foundAt = -1;
        for (let j = tempIdx; j < Math.min(spokenTokens.length, tempIdx + 4); j++) {
          if (spokenTokens[j] === token) {
            foundAt = j;
            break;
          }
        }
        if (foundAt === -1) {
          foundAt = spokenTokens.indexOf(token);
        }

        if (foundAt !== -1) {
          tempIdx = foundAt + 1;
        } else {
          matchAll = false;
          break;
        }
      }

      if (matchAll && tokens.length > 0) {
        matchedCount++;
        spokenSearchIdx = tempIdx;
        wordResults.push({ word: origWord, match: true });
      } else {
        wordResults.push({ word: origWord, match: false });
      }
    });

    const total = targetWords.length || 1;
    const scorePct = Math.min(100, Math.round((matchedCount / total) * 100));

    // Build word diff spans
    const diffHtml = wordResults.map(res => {
      if (res.match) {
        return `<span class="diff-word word-match">${escapeHtml(res.word)} ✓</span>`;
      } else {
        return `<span class="diff-word word-miss">${escapeHtml(res.word)}</span>`;
      }
    }).join(' ');

    const spokenHtml = `<div class="stt-spoken-review">You said: "<em>${escapeHtml(spokenTranscript)}</em>"</div>`;
    DOM.sttDiffOutput.innerHTML = diffHtml + spokenHtml;

    // Unhide and color-code score badge
    DOM.sttScoreBadge.classList.remove('hidden');

    if (scorePct >= 85) {
      DOM.sttScoreBadge.style.background = 'rgba(16, 185, 129, 0.2)';
      DOM.sttScoreBadge.style.borderColor = 'rgba(16, 185, 129, 0.4)';
      DOM.sttScoreBadge.style.color = '#34d399';
      DOM.sttScoreBadge.textContent = `🎉 ${scorePct}% Excellent!`;
      DOM.sttStatusLabel.textContent = '🌟 Pronunciation assessed: Excellent!';
    } else if (scorePct >= 50) {
      DOM.sttScoreBadge.style.background = 'rgba(245, 158, 11, 0.2)';
      DOM.sttScoreBadge.style.borderColor = 'rgba(245, 158, 11, 0.4)';
      DOM.sttScoreBadge.style.color = '#fbbf24';
      DOM.sttScoreBadge.textContent = `👍 ${scorePct}% Good Try!`;
      DOM.sttStatusLabel.textContent = '👍 Pronunciation assessed: Good Try!';
    } else {
      DOM.sttScoreBadge.style.background = 'rgba(239, 68, 68, 0.2)';
      DOM.sttScoreBadge.style.borderColor = 'rgba(239, 68, 68, 0.4)';
      DOM.sttScoreBadge.style.color = '#f87171';
      DOM.sttScoreBadge.textContent = `🔄 ${scorePct}% Try Again`;
      DOM.sttStatusLabel.textContent = '🔄 Review highlighted words and try again';
    }
  }

  /* ==========================================================================
     22. MULTI-LINGUAL SEARCH & DIRECT JUMP ENGINE
     ========================================================================== */

  let _searchDebounceTimer = null;
  let _searchAutoPausedTimer = false;

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlightSearchMatch(text, query) {
    if (!query || !text) return escapeHtml(text || '');
    try {
      const escaped = escapeRegex(query);
      const regex = new RegExp(`(${escaped})`, 'gi');
      const safe = escapeHtml(text);
      return safe.replace(regex, '<mark class="search-highlight">$1</mark>');
    } catch (e) {
      return escapeHtml(text || '');
    }
  }

  function openSearchModal() {
    if (timerState.isRunning && !timerState.isPaused) {
      pauseTimer();
      _searchAutoPausedTimer = true;
    }

    DOM.searchModal.classList.remove('hidden');
    DOM.searchQueryInput.value = '';
    DOM.searchResultCount.textContent = '0 results';

    renderSearchInitialState();

    setTimeout(() => {
      DOM.searchQueryInput.focus();
    }, 100);
  }

  function closeSearchModal() {
    DOM.searchModal.classList.add('hidden');
    if (_searchAutoPausedTimer) {
      if (timerState.isRunning && timerState.isPaused) {
        resumeTimer();
      }
      _searchAutoPausedTimer = false;
    }
  }

  function renderSearchInitialState() {
    DOM.searchResultsList.innerHTML = `
      <div class="search-empty-state">
        <p style="font-size: 1.05rem; font-weight: 600; color: #a5b4fc; margin-bottom: 6px;">🔍 Instant Multi-Lingual Search</p>
        <p>Search across all <strong>${allSentences.length.toLocaleString()}</strong> sentences in English, ગુજરાતી, or हिंदी.</p>
        <p style="margin-top: 8px; font-size: 0.82rem; color: var(--text-muted);">
          Tip: You can also search by sentence index number (e.g. <code>#42</code> or <code>1500</code>).
        </p>
      </div>
    `;
  }

  function performSearch(rawQuery) {
    const query = (rawQuery || '').trim();
    if (!query) {
      DOM.searchResultCount.textContent = '0 results';
      renderSearchInitialState();
      return;
    }

    const qLower = query.toLowerCase();
    const isNumberSearch = /^\#?\d+$/.test(query);
    const targetIndex = isNumberSearch ? parseInt(query.replace('#', ''), 10) - 1 : -1;

    let totalMatches = 0;
    const matches = [];
    const MAX_DISPLAY = 50;

    for (let i = 0; i < allSentences.length; i++) {
      const s = allSentences[i];
      const isMatch = isNumberSearch
        ? (s.index === targetIndex || s.id === targetIndex)
        : (s.en.toLowerCase().includes(qLower) || s.gu.includes(query) || s.hi.includes(query));

      if (isMatch) {
        totalMatches++;
        if (matches.length < MAX_DISPLAY) {
          matches.push(s);
        }
      }
    }

    // Update result count badge
    if (totalMatches > MAX_DISPLAY) {
      DOM.searchResultCount.textContent = `Found ${totalMatches.toLocaleString()} matches — showing top 50`;
    } else {
      DOM.searchResultCount.textContent = `Found ${totalMatches} match${totalMatches === 1 ? '' : 'es'}`;
    }

    if (matches.length === 0) {
      DOM.searchResultsList.innerHTML = `
        <div class="search-empty-state">
          <p>No sentences found matching "<strong>${escapeHtml(query)}</strong>"</p>
          <p style="margin-top: 6px; font-size: 0.84rem; color: var(--text-muted);">
            Check spelling or try a simpler English, Gujarati, or Hindi keyword.
          </p>
        </div>
      `;
      return;
    }

    // Render using DocumentFragment for 60fps performance
    const fragment = document.createDocumentFragment();
    matches.forEach(s => {
      const card = document.createElement('div');
      card.className = 'search-item-card';
      card.dataset.sentenceId = s.id;
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      card.innerHTML = `
        <div class="search-item-header">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="search-item-index">#${s.index + 1}</span>
            <span class="tier-badge ${s.tier}">${capitalize(s.tier)}</span>
          </div>
          <button type="button" class="btn btn-practice-jump" data-sentence-id="${s.id}">Practice →</button>
        </div>
        <div class="search-item-en">${highlightSearchMatch(s.en, query)}</div>
        <div class="search-item-translations">
          <div class="search-item-gu">${highlightSearchMatch(s.gu, query)}</div>
          <div class="search-item-hi">${highlightSearchMatch(s.hi, query)}</div>
        </div>
      `;
      fragment.appendChild(card);
    });

    DOM.searchResultsList.innerHTML = '';
    DOM.searchResultsList.appendChild(fragment);
  }

  function jumpToSentence(sentenceId) {
    const sentence = allSentences.find(s => s.id === sentenceId);
    if (!sentence) {
      showToast('Sentence not found.', 'error');
      return;
    }

    // If current tier does not include this sentence, switch to sentence's tier or 'all'
    if (state.selectedTier !== 'all' && sentence.tier !== state.selectedTier) {
      selectTier(sentence.tier);
    }

    currentMode = 'sequence';
    activePool = getFilteredPool();

    let poolIdx = activePool.findIndex(s => s.id === sentenceId);
    if (poolIdx === -1) {
      // Fallback: switch to 'all' tier
      selectTier('all');
      activePool = getFilteredPool();
      poolIdx = activePool.findIndex(s => s.id === sentenceId);
    }

    sessionHistory = [];
    historyPointer = -1;

    switchToView('display');
    initTimerUIForSession();
    navigateToPoolIndex(poolIdx);

    closeSearchModal();
    showToast(`Loaded sentence #${sentence.index + 1} (${capitalize(sentence.tier)})`, 'info', 1800);
  }

  function getCurrentSentence() {
    if (historyPointer >= 0 && historyPointer < sessionHistory.length) {
      const poolIdx = sessionHistory[historyPointer];
      if (poolIdx >= 0 && poolIdx < activePool.length) {
        return activePool[poolIdx];
      }
    }
    return null;
  }

  /* ==========================================================================
     23. KEYBOARD SHORTCUTS
     ========================================================================== */

  function bindKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Don't capture keys when typing in input fields (except Escape)
      const tag = e.target.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (!DOM.searchModal.classList.contains('hidden')) {
            closeSearchModal();
          } else if (!DOM.shortcutsModal.classList.contains('hidden')) {
            DOM.shortcutsModal.classList.add('hidden');
          } else if (!DOM.confirmModal.classList.contains('hidden')) {
            _hideConfirmModal();
          }
        }
        return;
      }

      const key = e.key;

      // --- Esc: Close modal, feedback panel, or go back to setup ---
      if (key === 'Escape') {
        e.preventDefault();
        if (!DOM.confirmModal.classList.contains('hidden')) {
          _hideConfirmModal();
        } else if (!DOM.searchModal.classList.contains('hidden')) {
          closeSearchModal();
        } else if (!DOM.shortcutsModal.classList.contains('hidden')) {
          DOM.shortcutsModal.classList.add('hidden');
        } else if (!DOM.sttFeedbackPanel.classList.contains('hidden')) {
          stopStt();
          DOM.sttFeedbackPanel.classList.add('hidden');
        } else if (DOM.displayView.classList.contains('active')) {
          goBackToSetup();
        }
        return;
      }

      // --- Shortcuts Reference Modal (?) ---
      if (key === '?') {
        e.preventDefault();
        DOM.shortcutsModal.classList.toggle('hidden');
        return;
      }

      // --- Global Search (f, F, or /) ---
      if (key === 'f' || key === 'F' || key === '/') {
        e.preventDefault();
        openSearchModal();
        return;
      }

      // Remaining shortcuts only work when Display view is active
      if (!DOM.displayView.classList.contains('active')) return;

      // Don't process practice shortcuts if a modal is open
      if (
        !DOM.searchModal.classList.contains('hidden') ||
        !DOM.shortcutsModal.classList.contains('hidden') ||
        !DOM.confirmModal.classList.contains('hidden')
      ) return;

      switch (key) {
        case 'ArrowRight':
          e.preventDefault();
          navigateNext();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          navigatePrev();
          break;
        case ' ':
          e.preventDefault();
          if (state.timerPrefs.enabled) {
            DOM.btnPauseResume.click();
          } else {
            handlePeek();
          }
          break;
        case 't':
        case 'T':
          e.preventDefault();
          toggleBothTranslations();
          break;
        case 'g':
        case 'G':
          e.preventDefault();
          toggleGujarati();
          break;
        case 'h':
        case 'H':
          e.preventDefault();
          toggleHindi();
          break;
        case 'b':
        case 'B':
          e.preventDefault();
          toggleBookmark();
          break;
        case 's':
        case 'S':
          e.preventDefault();
          speakCurrentSentence();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          toggleStt();
          break;
      }
    });
  }

  /* ==========================================================================
     24. TAB VISIBILITY AUTO-PAUSE & LIFECYCLE
     ========================================================================== */

  function bindVisibilityChange() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        // Tab became hidden — pause speech & timer
        stopTts();
        stopStt();

        if (timerState.isRunning && !timerState.isPaused) {
          pauseTimer();
          timerState._autoPaused = true;
        }
      } else {
        // Tab became visible again — auto-resume only if we auto-paused
        if (timerState._autoPaused && timerState.isRunning && timerState.isPaused) {
          resumeTimer();
          timerState._autoPaused = false;
        }
      }
    });
  }

  /* ==========================================================================
     25. EXPORTED HOOKS FOR SENTENCE STUDIO
     ========================================================================== */

  window.SentenceStudio = {
    // State & Data
    get state() { return state; },
    get allSentences() { return allSentences; },
    get tierPools() { return tierPools; },
    get activePool() { return activePool; },
    get currentMode() { return currentMode; },
    get sessionHistory() { return sessionHistory; },
    get historyPointer() { return historyPointer; },
    get timerState() { return timerState; },

    // Core Actions
    persistState,
    navigateNext,
    navigatePrev,
    renderCurrentSentence,
    showToast,
    showConfirmModal,
    toggleGujarati,
    toggleHindi,
    toggleBothTranslations,
    updateTranslationUI,
    syncTranslationCards,
    updateDisplayReadCounter,
    goBackToSetup,
    startTimer,
    stopTimer,
    pauseTimer,
    resumeTimer,
    restartTimer,
    togglePauseResume,

    // Audio & Speech Actions
    speakCurrentSentence,
    stopTts,
    cycleTtsSpeed,
    toggleStt,
    stopStt,
    gradePronunciation,

    // Search & Jump Actions
    openSearchModal,
    closeSearchModal,
    performSearch,
    jumpToSentence,
    getCurrentSentence,

    // DOM cache
    DOM
  };

  // Global helper hooks for legacy external triggers
  window._stopTTS = stopTts;
  window._stopSTT = stopStt;

  /* ==========================================================================
     26. BOOTSTRAP — Application Entry Point
     ========================================================================== */

  async function bootstrap() {
    console.log('[SentenceStudio] Bootstrapping...');

    // 1. Load and normalize sentence dataset
    await initDataEngine();

    // 2. Hydrate persisted state from localStorage
    hydrateState();

    // 3. Apply persisted tier selection
    selectTier(state.selectedTier);

    // 4. Sync timer panel UI from prefs
    syncTimerPanelUI();

    // 5. Sync TTS speed button UI
    if (DOM.btnTtsSpeed) {
      DOM.btnTtsSpeed.textContent = state.ttsRate === 0.8 ? '0.8x Slow' : '1.0x';
    }

    // 6. Initialize voice synthesis
    initVoices();

    // 7. Refresh setup counters
    refreshSetupCounters();

    // 8. Bind all UI & keyboard interactions
    bindEvents();
    bindKeyboardShortcuts();
    bindVisibilityChange();

    console.log(`[SentenceStudio] Ready — ${allSentences.length.toLocaleString()} sentences loaded, ${state.uniqueReadIds.size} read, ${state.bookmarkedIds.size} bookmarked.`);
  }

  // --- Run on DOM ready ---
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }

})();
