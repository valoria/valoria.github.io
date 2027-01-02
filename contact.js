'use strict';

(() => {
  const form = document.getElementById('contact-form');
  const button = form.querySelector('button[type="submit"]');
  const buttonLabel = button.querySelector('span') || button;
  const feedback = document.getElementById('contact-status');
  const { name, email, message, botcheck, access_key: key } = form.elements;
  const fields = [message, name, email];

  function status(text, error = false) {
    feedback.toggleAttribute('data-error', error);
    feedback.textContent = text;
  }

  for (const field of fields) {
    field.addEventListener('input', () => {
      field.setCustomValidity('');
      status('');
    });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || botcheck.checked) return;
    for (const field of fields) {
      if (!field.value.trim()) {
        field.setCustomValidity(field === message ? 'Please enter a message.' : 'Please complete this field.');
        field.reportValidity();
        return;
      }
    }
    if (!form.reportValidity()) return;
    if (!key.value.trim()) {
      status('The contact form is temporarily unavailable. Please try again later.', true);
      return;
    }
    const data = new FormData(form);
    for (const field of fields) data.set(field.name, field.value.trim());
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    button.disabled = true;
    buttonLabel.textContent = 'Sending…';
    for (const field of fields) field.readOnly = true;
    status('');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
        credentials: 'omit',
        referrerPolicy: 'strict-origin',
        signal: controller.signal
      });
      const result = await response.json();
      if (response.ok && result.success === true) {
        form.reset();
        status('Thank you! Your message was sent.');
      } else {
        status(response.status === 429
          ? 'Too many attempts. Please wait a few minutes before trying again.'
          : 'Your message could not be sent. Please check the fields and try again.', true);
      }
    } catch {
      status('I couldn’t confirm delivery. Your message is still here. Check your connection and try again later.', true);
    } finally {
      clearTimeout(timer);
      for (const field of fields) field.readOnly = false;
      button.disabled = false;
      buttonLabel.textContent = 'Send message';
    }
  });
})();
