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

  const form = document.getElementById('feedback-form');
  if (!form) return;

  const { announcer } = window.PortalValidation.initFormValidationSync(form);
  const starOptions = document.getElementById('star-options');
  const starInputs = [...form.querySelectorAll('input[name="rating"]')];
  const starLabels = [...form.querySelectorAll('.star-label')];
  const ratingReadout = document.getElementById('rating-readout');
  const commentsField = document.getElementById('comments');
  const commentsCounter = document.getElementById('comments-counter');
  const submitBtn = document.getElementById('submit-feedback-btn');
  const submitBtnText = submitBtn?.querySelector('span');
  const statusBanner = document.getElementById('form-status-banner');
  const statusTitle = document.getElementById('status-banner-title');
  const statusText = document.getElementById('status-banner-text');
  const statusActions = statusBanner?.querySelector('.status-banner-actions');
  const toast = document.getElementById('feedback-toast');
  const toastText = document.getElementById('toast-message-text');

  let hoverValue = 0;
  let toastTimer;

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

  const updateCharCounter = () => {
    if (!commentsField || !commentsCounter) return;
    commentsCounter.textContent = `${commentsField.value.length} / 1000`;
  };

  const showBanner = (type, title, message) => {
    if (!statusBanner) return;
    statusBanner.classList.toggle('is-success', type === 'success');
    statusBanner.classList.toggle('is-error', type === 'error');
    if (statusTitle) statusTitle.textContent = title;
    if (statusText) statusText.textContent = message;
    if (statusActions) statusActions.hidden = type !== 'success';
    statusBanner.hidden = false;
  };

  const showToast = (message) => {
    if (!toast || !toastText) return;
    toastText.textContent = message;
    if (typeof toast.showPopover === 'function') {
      try {
        toast.showPopover();
      } catch {
        // Ignore if popover is already open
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

  commentsField?.addEventListener('input', updateCharCounter);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (statusBanner) statusBanner.hidden = true;

    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(':invalid');
      firstInvalid?.focus();
      return;
    }

    const payload = {
      studentName: form.studentName.value.trim(),
      subject: form.subject.value.trim(),
      rating: getSelectedRating(),
      comments: form.comments.value.trim()
    };

    if (submitBtn) submitBtn.disabled = true;
    if (submitBtnText) submitBtnText.textContent = 'Submitting...';

    try {
      const response = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errorMessage = result.message || 'Unable to submit feedback. Please check your entries.';
        showBanner('error', 'Submission failed', errorMessage);
        return;
      }

      showBanner(
        'success',
        'Feedback submitted successfully',
        `Thank you, ${payload.studentName}. Your ${payload.rating}-star feedback for ${payload.subject} has been saved.`
      );
      showToast(`Saved ${payload.rating}★ evaluation for ${payload.subject}.`);

      form.reset();
      hoverValue = 0;
      updateRatingUI();
      updateCharCounter();
    } catch {
      showBanner(
        'error',
        'Connection error',
        'Could not reach the server. Please verify the backend is running and try again.'
      );
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitBtnText) submitBtnText.textContent = 'Submit Feedback';
    }
  });

  form.addEventListener('reset', () => {
    setTimeout(() => {
      hoverValue = 0;
      updateRatingUI();
      updateCharCounter();
    });
  });
})();
