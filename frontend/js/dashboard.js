(() => {
  'use strict';

  const API_BASE = window.location.protocol === 'file:'
    ? 'http://localhost:5000/api/feedback'
    : '/api/feedback';

  const RATING_LABELS = {
    1: '1 / 5 — Needs Improvement',
    2: '2 / 5 — Fair',
    3: '3 / 5 — Good',
    4: '4 / 5 — Very Good',
    5: '5 / 5 — Excellent'
  };

  const feedbackListEl = document.getElementById('feedback-list');
  if (!feedbackListEl) return;

  const searchInput = document.getElementById('search-input');
  const subjectFilter = document.getElementById('subject-filter');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const emptyResetBtn = document.getElementById('empty-reset-btn');
  const retryLoadBtn = document.getElementById('retry-load-btn');

  const loadingEl = document.getElementById('loading-state');
  const emptyEl = document.getElementById('empty-state');
  const emptyTitleEl = document.getElementById('empty-state-title');
  const emptyMessageEl = document.getElementById('empty-state-message');
  const errorEl = document.getElementById('error-state');
  const errorMessageEl = document.getElementById('error-state-message');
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

  let searchDebounceTimer;
  let activeAbortController;

  const STAR_SVG = (filled) => `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="${filled ? '' : 'star-dim'}" aria-hidden="true">
      <path d="M12 2.5l2.93 5.94 6.56.95-4.75 4.63 1.12 6.53L12 17.46l-5.86 3.09 1.12-6.53L2.51 9.39l6.56-.95L12 2.5z" />
    </svg>
  `;

  const renderStarRow = (rating) => {
    const rounded = Math.round(Number(rating) || 0);
    return Array.from({ length: 5 }, (_, i) => STAR_SVG(i + 1 <= rounded)).join('');
  };

  const formatDate = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  const formatDateTime = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const getInitials = (name) => String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';

  const setViewState = (state) => {
    loadingEl.hidden = state !== 'loading';
    emptyEl.hidden = state !== 'empty';
    errorEl.hidden = state !== 'error';
    feedbackListEl.hidden = state !== 'populated';
  };

  const syncSubjectOptions = (availableSubjects = []) => {
    if (!subjectFilter || !availableSubjects.length) return;
    const currentValue = subjectFilter.value;
    const existing = new Set([...subjectFilter.options].map((opt) => opt.value));

    availableSubjects.forEach((subject) => {
      if (!existing.has(subject)) {
        const option = document.createElement('option');
        option.value = subject;
        option.textContent = subject;
        subjectFilter.append(option);
      }
    });

    if ([...subjectFilter.options].some((opt) => opt.value === currentValue)) {
      subjectFilter.value = currentValue;
    }
  };

  const renderStats = (stats) => {
    const total = Number(stats?.totalFeedback) || 0;
    const avg = Number(stats?.averageRating) || 0;
    const subjectsCount = Number(stats?.subjectsCount) || 0;
    const summary = stats?.ratingSummary || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    const fiveCount = Number(summary[5]) || 0;
    const fiveShare = total ? Math.round((fiveCount / total) * 100) : 0;

    totalCountEl.textContent = String(total);
    totalSubtextEl.textContent = total
      ? `Across ${subjectsCount} ${subjectsCount === 1 ? 'subject' : 'subjects'}`
      : 'No submissions yet';

    avgRatingEl.textContent = total ? avg.toFixed(1) : '0.0';
    avgStarsEl.innerHTML = renderStarRow(avg);
    avgStarsEl.setAttribute('aria-label', `${avg.toFixed(1)} out of 5 stars`);
    fiveStarShareEl.textContent = `${fiveShare}% 5-star`;

    ratingBarsEl.innerHTML = [5, 4, 3, 2, 1].map((star) => {
      const count = Number(summary[star]) || 0;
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

    syncSubjectOptions(stats?.availableSubjects);
  };

  const populateDetailsDialog = (record) => {
    detailStudentName.textContent = record.studentName;
    detailSubject.textContent = record.subject;
    detailStars.innerHTML = renderStarRow(record.rating);
    detailRatingText.textContent = RATING_LABELS[record.rating] || `${record.rating} / 5`;
    detailDate.textContent = formatDateTime(record.createdAt);
    detailDate.setAttribute('datetime', record.createdAt);
    detailComments.textContent = record.comments;
  };

  const openDetailsDialog = async (fallbackRecord) => {
    if (!dialog || !fallbackRecord) return;
    populateDetailsDialog(fallbackRecord);
    dialog.showModal();

    const id = fallbackRecord._id || fallbackRecord.id;
    if (!id) return;

    try {
      const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`);
      if (!res.ok) return;
      const payload = await res.json();
      if (payload?.data && dialog.open) {
        populateDetailsDialog(payload.data);
      }
    } catch {
      // Keep displayed record if background refresh fails
    }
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

  const loadDashboard = async () => {
    if (activeAbortController) {
      activeAbortController.abort();
    }
    activeAbortController = new AbortController();
    const { signal } = activeAbortController;

    const subject = subjectFilter?.value || 'all';
    const search = (searchInput?.value || '').trim();

    const params = new URLSearchParams();
    if (subject && subject !== 'all') params.set('subject', subject);
    if (search) params.set('search', search);
    const queryString = params.toString() ? `?${params.toString()}` : '';

    setViewState('loading');
    resultsSummaryEl.textContent = 'Loading student feedback...';

    try {
      const [listRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}${queryString}`, { signal }),
        fetch(`${API_BASE}/stats${queryString}`, { signal })
      ]);

      if (!listRes.ok || !statsRes.ok) {
        const errPayload = await (!listRes.ok ? listRes : statsRes).json().catch(() => ({}));
        throw new Error(errPayload.message || 'Server returned an unexpected error.');
      }

      const [listJson, statsJson] = await Promise.all([listRes.json(), statsRes.json()]);
      const records = Array.isArray(listJson.data) ? listJson.data : [];

      renderStats(statsJson.data);

      const hasFilters = subject !== 'all' || Boolean(search);
      resultsSummaryEl.textContent = `Showing ${records.length} ${records.length === 1 ? 'feedback entry' : 'feedback entries'}${hasFilters ? ' (filtered)' : ''}`;

      if (records.length === 0) {
        if (emptyTitleEl) {
          emptyTitleEl.textContent = hasFilters ? 'No matching feedback found' : 'No feedback available yet';
        }
        if (emptyMessageEl) {
          emptyMessageEl.textContent = hasFilters
            ? 'No feedback records match your selected subject or search query.'
            : 'No student feedback has been submitted yet. Be the first to share your evaluation!';
        }
        if (emptyResetBtn) {
          emptyResetBtn.hidden = !hasFilters;
        }
        setViewState('empty');
        return;
      }

      feedbackListEl.replaceChildren(...records.map(createCard));
      setViewState('populated');
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (errorMessageEl) {
        errorMessageEl.textContent = err.message || 'Unable to load feedback from the server. Please try again.';
      }
      resultsSummaryEl.textContent = 'Error loading feedback records';
      setViewState('error');
    }
  };

  const resetFilters = () => {
    if (searchInput) searchInput.value = '';
    if (subjectFilter) subjectFilter.value = 'all';
    loadDashboard();
  };

  searchInput?.addEventListener('input', () => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(loadDashboard, 250);
  });

  subjectFilter?.addEventListener('change', loadDashboard);
  clearFiltersBtn?.addEventListener('click', resetFilters);
  emptyResetBtn?.addEventListener('click', resetFilters);
  retryLoadBtn?.addEventListener('click', loadDashboard);

  document.getElementById('filter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(searchDebounceTimer);
    loadDashboard();
  });

  loadDashboard();
})();
