(() => {
  'use strict';

  const RATING_LABELS = {
    1: '1 / 5 — Needs Improvement',
    2: '2 / 5 — Fair',
    3: '3 / 5 — Good',
    4: '4 / 5 — Very Good',
    5: '5 / 5 — Excellent'
  };

  /* ========================================================================
     Accessible Form Validation Sync (:user-invalid + ARIA + Fallback)
     ======================================================================== */
  const initFormValidationSync = (form) => {
    if (!form) return;

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();
    const announcer = document.getElementById('sr-announcer') || (() => {
      const el = document.createElement('div');
      el.className = 'visually-hidden';
      el.setAttribute('aria-live', 'polite');
      document.body.append(el);
      return el;
    })();

    let announceTimer;
    let announcedField;

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
        n.replaceWith(`${n.getAttribute('aria-label')}: `);
      });
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 450);
    };

    const isFieldInvalid = (el) => {
      if (supportsUserInvalid) return el.matches(':user-invalid');
      return el.classList.contains('user-invalid-fallback');
    };

    const syncAria = (el, announce = false) => {
      if (!el.matches?.('input, select, textarea')) return;
      const invalid = isFieldInvalid(el);
      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    if (!supportsUserInvalid) {
      const updateFallback = (input) => {
        const targets = input.type === 'radio' && input.name
          ? [...form.querySelectorAll(`input[type="radio"][name="${CSS.escape(input.name)}"]`)]
          : [input];
        const isValid = input.validity.valid;
        targets.forEach((el) => {
          el.classList.toggle('user-invalid-fallback', !isValid);
          el.classList.toggle('user-valid-fallback', isValid);
        });
      };

      form.addEventListener('invalid', (e) => {
        dirtyState.set(e.target, { hasInteracted: true, hasBlurred: true });
        updateFallback(e.target);
      }, true);

      form.addEventListener('input', (e) => {
        const state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        dirtyState.set(e.target, state);
        if (state.hasBlurred) updateFallback(e.target);
      });

      form.addEventListener('change', (e) => {
        const state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        dirtyState.set(e.target, state);
        if (state.hasBlurred) updateFallback(e.target);
      });

      form.addEventListener('blur', (e) => {
        if (!e.target.checkValidity) return;
        const state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(e.target, state);
        if (state.hasInteracted) updateFallback(e.target);
      }, true);
    }

    form.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));

    form.addEventListener('blur', (e) => syncAria(e.target, true), true);
    form.addEventListener('input', (e) => {
      if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
    });
    form.addEventListener('change', (e) => syncAria(e.target, true), true);
    form.addEventListener('invalid', (e) => {
      announced.add(e.target);
      syncAria(e.target);
    }, true);
    form.addEventListener('reset', () => {
      setTimeout(() => {
        form.querySelectorAll('input, select, textarea').forEach((el) => {
          dirtyState.delete(el);
          el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncAria(el);
        });
      });
    });

    return { announcer };
  };

  /* ========================================================================
     Screen 1: Student Feedback Form (UI Preview)
     ======================================================================== */
  const initFeedbackFormScreen = () => {
    const form = document.getElementById('feedback-form');
    if (!form) return;

    const { announcer } = initFormValidationSync(form);
    const starOptions = document.getElementById('star-options');
    const starInputs = [...form.querySelectorAll('input[name="rating"]')];
    const starLabels = [...form.querySelectorAll('.star-label')];
    const ratingReadout = document.getElementById('rating-readout');
    const commentsField = document.getElementById('comments');
    const commentsCounter = document.getElementById('comments-counter');
    const statusBanner = document.getElementById('form-status-banner');
    const statusText = document.getElementById('status-banner-text');
    const toast = document.getElementById('feedback-toast');
    const toastText = document.getElementById('toast-message-text');

    let hoverValue = 0;

    const getSelectedRating = () => {
      const checked = starInputs.find((input) => input.checked);
      return checked ? Number(checked.value) : 0;
    };

    const renderStars = (activeValue) => {
      starLabels.forEach((label, idx) => {
        label.classList.toggle('is-filled', idx + 1 <= activeValue);
      });
    };

    const updateRatingUI = () => {
      const selected = getSelectedRating();
      const displayVal = hoverValue || selected;
      renderStars(displayVal);
      if (selected) {
        ratingReadout.textContent = RATING_LABELS[selected];
        ratingReadout.classList.add('has-selection');
      } else if (hoverValue) {
        ratingReadout.textContent = RATING_LABELS[hoverValue];
        ratingReadout.classList.remove('has-selection');
      } else {
        ratingReadout.textContent = 'No rating selected';
        ratingReadout.classList.remove('has-selection');
      }
    };

    starLabels.forEach((label, idx) => {
      const value = idx + 1;
      label.addEventListener('pointerenter', () => {
        hoverValue = value;
        updateRatingUI();
      });
    });

    starOptions?.addEventListener('pointerleave', () => {
      hoverValue = 0;
      updateRatingUI();
    });

    starInputs.forEach((input) => {
      input.addEventListener('change', () => {
        hoverValue = 0;
        updateRatingUI();
      });
    });

    const updateCharCounter = () => {
      if (!commentsField || !commentsCounter) return;
      commentsCounter.textContent = `${commentsField.value.length} / 1000`;
    };

    commentsField?.addEventListener('input', updateCharCounter);

    let toastTimer;
    const showToast = (message) => {
      if (!toast || !toastText) return;
      toastText.textContent = message;
      if (typeof toast.showPopover === 'function') {
        try {
          toast.showPopover();
        } catch {
          // Ignore if already open
        }
      }
      if (typeof document.ariaNotify === 'function') {
        document.ariaNotify(`Feedback submitted. ${message}`);
      } else if (announcer) {
        announcer.textContent = `Feedback submitted. ${message}`;
      }

      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        if (!toast.contains(document.activeElement) && typeof toast.hidePopover === 'function') {
          try {
            toast.hidePopover();
          } catch {
            // Ignore
          }
        }
      }, 5000);
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      statusBanner.hidden = true;

      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        firstInvalid?.focus();
        return;
      }

      const studentName = form.studentName.value.trim();
      const subject = form.subject.value;
      const rating = getSelectedRating();

      statusText.textContent = `Thank you, ${studentName}. Your ${rating}-star feedback for ${subject} is ready (UI preview — database persistence will be connected in Phase 3/4).`;
      statusBanner.hidden = false;
      showToast(`Recorded ${rating}★ evaluation for ${subject}.`);

      form.reset();
      hoverValue = 0;
      updateRatingUI();
      updateCharCounter();
    });

    form.addEventListener('reset', () => {
      setTimeout(() => {
        hoverValue = 0;
        updateRatingUI();
        updateCharCounter();
      });
    });
  };

  /* ========================================================================
     Screen 2 & Screen 3: Feedback Dashboard & Details Dialog (UI Preview)
     ======================================================================== */
  const initDashboardScreen = () => {
    const feedbackListEl = document.getElementById('feedback-list');
    if (!feedbackListEl) return;

    // UI preview fixtures for Phase 1 visual inspection only
    const PREVIEW_RECORDS = [
      {
        id: 'preview-1',
        studentName: 'Aarav Sharma',
        subject: 'Web Development',
        rating: 5,
        comments: 'The hands-on CSS Grid, responsive layout, and REST API labs made every concept clear. Weekly code reviews helped fix bad habits early.',
        createdAt: '2026-12-09T14:20:00.000Z'
      },
      {
        id: 'preview-2',
        studentName: 'Priya Nair',
        subject: 'Database Management Systems',
        rating: 5,
        comments: 'Query indexing and aggregation pipeline walkthroughs were super practical. Would love one more session on schema design trade-offs.',
        createdAt: '2026-12-08T11:05:00.000Z'
      },
      {
        id: 'preview-3',
        studentName: 'Rohan Verma',
        subject: 'Data Structures & Algorithms',
        rating: 4,
        comments: 'Great problem sets for trees and graphs. Pacing in the dynamic programming module felt slightly fast, though recorded examples helped.',
        createdAt: '2026-12-07T16:45:00.000Z'
      },
      {
        id: 'preview-4',
        studentName: 'Ananya Patel',
        subject: 'Software Engineering',
        rating: 5,
        comments: 'Sprint planning and code quality checklists mirrored real industry workflows. Team project feedback was timely and actionable.',
        createdAt: '2026-12-06T09:30:00.000Z'
      },
      {
        id: 'preview-5',
        studentName: 'Kabir Mehta',
        subject: 'Operating Systems',
        rating: 3,
        comments: 'Process scheduling and virtual memory slides were clear, but more interactive lab simulations for deadlocks and synchronization would help.',
        createdAt: '2026-12-05T18:10:00.000Z'
      },
      {
        id: 'preview-6',
        studentName: 'Meera Iyer',
        subject: 'Machine Learning',
        rating: 4,
        comments: 'Strong intuition behind regression and evaluation metrics. Adding extra starter notebooks for feature engineering would make labs smoother.',
        createdAt: '2026-12-04T13:15:00.000Z'
      }
    ];

    const stateButtons = [...document.querySelectorAll('[data-preview-state]')];
    const searchInput = document.getElementById('search-input');
    const subjectFilter = document.getElementById('subject-filter');
    const clearFiltersBtn = document.getElementById('clear-filters-btn');
    const emptyResetBtn = document.getElementById('empty-reset-btn');
    const retryLoadBtn = document.getElementById('retry-load-btn');

    const loadingEl = document.getElementById('loading-state');
    const emptyEl = document.getElementById('empty-state');
    const errorEl = document.getElementById('error-state');
    const resultsSummaryEl = document.getElementById('results-summary');

    const totalCountEl = document.getElementById('total-feedback-count');
    const totalSubtextEl = document.getElementById('total-feedback-subtext');
    const avgRatingEl = document.getElementById('average-rating-value');
    const avgStarsEl = document.getElementById('average-rating-stars');
    const fiveStarShareEl = document.getElementById('five-star-share');
    const ratingBarsEl = document.getElementById('rating-bars');

    const dialog = document.getElementById('feedback-details-dialog');
    const dialogCloseTop = document.getElementById('dialog-close-top');
    const detailStudentName = document.getElementById('detail-student-name');
    const detailSubject = document.getElementById('detail-subject');
    const detailStars = document.getElementById('detail-stars');
    const detailRatingText = document.getElementById('detail-rating-text');
    const detailDate = document.getElementById('detail-date');
    const detailComments = document.getElementById('detail-comments');

    let currentPreviewState = 'populated';

    const STAR_SVG = (filled) => `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="${filled ? '' : 'star-dim'}" aria-hidden="true">
        <path d="M12 2.5l2.93 5.94 6.56.95-4.75 4.63 1.12 6.53L12 17.46l-5.86 3.09 1.12-6.53L2.51 9.39l6.56-.95L12 2.5z" />
      </svg>
    `;

    const renderStarRow = (rating) => {
      const rounded = Math.round(rating);
      return Array.from({ length: 5 }, (_, i) => STAR_SVG(i + 1 <= rounded)).join('');
    };

    const formatDate = (iso) => {
      const date = new Date(iso);
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }).format(date);
    };

    const formatDateTime = (iso) => {
      const date = new Date(iso);
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    };

    const getInitials = (name) => name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');

    const renderStats = (records) => {
      const total = records.length;
      const subjectsCount = new Set(records.map((r) => r.subject)).size;
      const avg = total ? records.reduce((sum, r) => sum + r.rating, 0) / total : 0;
      const fiveCount = records.filter((r) => r.rating === 5).length;
      const fiveShare = total ? Math.round((fiveCount / total) * 100) : 0;

      totalCountEl.textContent = String(total);
      totalSubtextEl.textContent = total
        ? `Across ${subjectsCount} ${subjectsCount === 1 ? 'subject' : 'subjects'}`
        : 'No submissions yet';
      avgRatingEl.textContent = total ? avg.toFixed(1) : '0.0';
      avgStarsEl.innerHTML = renderStarRow(avg);
      avgStarsEl.setAttribute('aria-label', `${avg.toFixed(1)} out of 5 stars`);
      fiveStarShareEl.textContent = `${fiveShare}% 5-star`;

      const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      records.forEach((r) => {
        counts[r.rating] = (counts[r.rating] || 0) + 1;
      });

      ratingBarsEl.innerHTML = [5, 4, 3, 2, 1].map((star) => {
        const count = counts[star];
        const pct = total ? Math.round((count / total) * 100) : 0;
        return `
          <li class="rating-bar-row">
            <span class="rating-bar-label">${star} ${STAR_SVG(true)}</span>
            <div class="rating-bar-track" aria-hidden="true">
              <div class="rating-bar-fill" style="inline-size: ${pct}%"></div>
            </div>
            <span class="rating-bar-count">${count}</span>
          </li>
        `;
      }).join('');
    };

    const openDetailsDialog = (record) => {
      if (!dialog || !record) return;
      detailStudentName.textContent = record.studentName;
      detailSubject.textContent = record.subject;
      detailStars.innerHTML = renderStarRow(record.rating);
      detailRatingText.textContent = RATING_LABELS[record.rating] || `${record.rating} / 5`;
      detailDate.textContent = formatDateTime(record.createdAt);
      detailDate.setAttribute('datetime', record.createdAt);
      detailComments.textContent = record.comments;

      dialog.showModal();
    };

    if (dialog) {
      dialog.addEventListener('close', () => {
        dialog.returnValue = '';
      });

      dialogCloseTop?.addEventListener('click', () => {
        dialog.close('close');
      });

      if (!('closedBy' in HTMLDialogElement.prototype)) {
        const outside = (e) => {
          const r = dialog.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = outside(e);
        });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e)) dialog.close();
        });
      }
    }

    const createCard = (record) => {
      const article = document.createElement('article');
      article.className = 'card-surface feedback-card';

      const meta = document.createElement('div');
      meta.className = 'feedback-card-meta';

      const badge = document.createElement('span');
      badge.className = 'subject-badge';
      badge.textContent = record.subject;

      const time = document.createElement('time');
      time.className = 'feedback-date';
      time.setAttribute('datetime', record.createdAt);
      time.textContent = formatDate(record.createdAt);

      meta.append(badge, time);

      const studentRow = document.createElement('div');
      studentRow.className = 'feedback-student-row';

      const identity = document.createElement('div');
      identity.className = 'student-identity';

      const avatar = document.createElement('span');
      avatar.className = 'student-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = getInitials(record.studentName);

      const nameHeading = document.createElement('h3');
      nameHeading.className = 'student-name';
      nameHeading.textContent = record.studentName;

      identity.append(avatar, nameHeading);

      const ratingPill = document.createElement('span');
      ratingPill.className = 'card-rating-pill';
      ratingPill.setAttribute('aria-label', `Rated ${record.rating} out of 5 stars`);
      ratingPill.innerHTML = `${STAR_SVG(true)} <span>${record.rating}/5</span>`;

      studentRow.append(identity, ratingPill);

      const excerpt = document.createElement('p');
      excerpt.className = 'feedback-comment-excerpt';
      excerpt.textContent = record.comments;

      const footer = document.createElement('footer');
      footer.className = 'feedback-card-footer';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'details-btn';
      btn.innerHTML = `
        <span>View Details</span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      `;
      btn.addEventListener('click', () => openDetailsDialog(record));

      footer.append(btn);
      article.append(meta, studentRow, excerpt, footer);
      return article;
    };

    const renderDashboard = () => {
      stateButtons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.previewState === currentPreviewState));
      });

      loadingEl.hidden = currentPreviewState !== 'loading';
      errorEl.hidden = currentPreviewState !== 'error';
      emptyEl.hidden = true;
      feedbackListEl.hidden = true;

      if (currentPreviewState === 'loading') {
        resultsSummaryEl.textContent = 'Loading student feedback...';
        return;
      }

      if (currentPreviewState === 'error') {
        resultsSummaryEl.textContent = 'Error loading feedback records';
        return;
      }

      if (currentPreviewState === 'empty') {
        renderStats([]);
        emptyEl.hidden = false;
        resultsSummaryEl.textContent = 'Showing 0 of 0 feedback entries';
        return;
      }

      renderStats(PREVIEW_RECORDS);

      const query = (searchInput?.value || '').trim().toLowerCase();
      const selectedSubject = subjectFilter?.value || 'all';

      const filtered = PREVIEW_RECORDS.filter((item) => {
        const matchesSubject = selectedSubject === 'all' || item.subject === selectedSubject;
        const matchesQuery = !query ||
          item.studentName.toLowerCase().includes(query) ||
          item.comments.toLowerCase().includes(query) ||
          item.subject.toLowerCase().includes(query);
        return matchesSubject && matchesQuery;
      });

      resultsSummaryEl.textContent = `Showing ${filtered.length} of ${PREVIEW_RECORDS.length} feedback entries`;

      if (filtered.length === 0) {
        emptyEl.hidden = false;
        return;
      }

      feedbackListEl.hidden = false;
      feedbackListEl.replaceChildren(...filtered.map(createCard));
    };

    stateButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        currentPreviewState = btn.dataset.previewState;
        renderDashboard();
      });
    });

    searchInput?.addEventListener('input', renderDashboard);
    subjectFilter?.addEventListener('change', renderDashboard);

    const resetFilters = () => {
      if (searchInput) searchInput.value = '';
      if (subjectFilter) subjectFilter.value = 'all';
      currentPreviewState = 'populated';
      renderDashboard();
    };

    clearFiltersBtn?.addEventListener('click', resetFilters);
    emptyResetBtn?.addEventListener('click', resetFilters);
    retryLoadBtn?.addEventListener('click', () => {
      currentPreviewState = 'populated';
      renderDashboard();
    });

    document.getElementById('filter-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      renderDashboard();
    });

    renderDashboard();

    if (window.location.hash === '#preview-details') {
      openDetailsDialog(PREVIEW_RECORDS[0]);
    }
  };

  initFeedbackFormScreen();
  initDashboardScreen();
})();

