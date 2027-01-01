document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');

  document.querySelectorAll('a[href="insights.html"]').forEach(link => {
    link.textContent = 'Insights & Blog';
    link.setAttribute('aria-label', 'Insights and Blog');
  });

  if (nav) {
    const menuItems = [
      ['business-model.html', 'Business Model'],
      ['how-we-work.html', 'How We Work'],
      ['pricing.html', 'Pricing Plans']
    ];
    menuItems.forEach(([href, label]) => {
      if (!nav.querySelector('a[href="' + href + '"]')) {
        const link = document.createElement('a');
        link.href = href;
        link.textContent = label;
        const cta = nav.querySelector('.nav-cta');
        nav.insertBefore(link, cta || null);
      }
    });
  }

  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    });
    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open navigation');
      });
    });
  }

  document.querySelectorAll('[data-year]').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  const form = document.querySelector('[data-contact-form]');
  if (!form) return;
  const status = form.querySelector('.form-status');
  const submit = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (status) {
      status.textContent = 'Submitting your enquiry securely…';
      status.setAttribute('aria-busy', 'true');
    }
    if (submit) submit.disabled = true;
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries()))
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error || 'Submission failed. Please try again.');
      form.reset();
      if (status) status.textContent = 'Thank you. Your enquiry has been securely received.';
    } catch (error) {
      if (status) status.textContent = error.message || 'We could not submit your enquiry. Please try again.';
    } finally {
      if (status) status.removeAttribute('aria-busy');
      if (submit) submit.disabled = false;
    }
  });
});
