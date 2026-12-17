(() => {
  'use strict';
  const form = document.getElementById('invite-form');
  const button = document.getElementById('send-invite');
  const status = document.getElementById('invite-status');
  const field = id => document.getElementById(id);
  const value = id => field(id).value.trim();
  const today = new Date();
  field('date').min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const fields = Array.from(form.querySelectorAll('input, select, textarea'));
  fields.forEach(control => control.addEventListener('input', () => control.setCustomValidity('')));
  let lastBody;
  let requestId;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || value('website')) return;
    for (const control of fields) {
      if (control.required && !control.value.trim()) {
        control.setCustomValidity('Please complete this field.');
        control.reportValidity();
        return;
      }
    }
    const email = value('host-email');
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) {
      field('host-email').setCustomValidity('Enter one complete email address.');
      field('host-email').reportValidity();
      return;
    }

    const idea = [
      'AI mentoring invitation from ' + value('organization'),
      'Audience: ' + value('audience') + ' (' + value('group-size') + ' people)',
      'Session: ' + value('session'),
      'Delivery: ' + value('delivery'),
      'Preferred date: ' + (value('date') || 'Flexible'),
      'City or time zone: ' + (value('location') || 'To discuss'),
      'Goals and details: ' + value('goal')
    ].join('\n');
    const payload = { lane: 'mentoring-invite', name: value('host-name'), email, idea };
    const body = JSON.stringify(payload);

    button.disabled = true;
    fields.forEach(control => { control.disabled = true; });
    button.textContent = 'Sending…';
    status.dataset.state = 'pending';
    status.textContent = 'Waiting for confirmation…';
    let timer;
    try {
      if (body !== lastBody) {
        requestId = crypto.randomUUID();
        lastBody = body;
      }
      const controller = new AbortController();
      timer = setTimeout(() => controller.abort(), 30000);
      const response = await fetch('https://three-mountaintops-engine.onrender.com/api/understudy/lead', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, requestId }), signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true || result.error) throw new Error('Unconfirmed');
      button.textContent = 'Request received';
      status.dataset.state = 'success';
      status.textContent = 'Invitation received. Frank will follow up by email to discuss your session, date and fee. Your event is still pending confirmation.';
    } catch {
      fields.forEach(control => { control.disabled = false; });
      button.disabled = false;
      button.textContent = 'Try again';
      status.dataset.state = 'error';
      status.textContent = 'We couldn’t confirm delivery. Your details are still here. Try again or email frank@marqueeweb.com.';
    } finally {
      clearTimeout(timer);
    }
  });

  // The email and calendar links remain available if this script never loads.
  form.hidden = false;
})();
