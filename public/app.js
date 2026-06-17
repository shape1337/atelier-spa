const smoothScroll = (event) => {
  if (event.target.tagName !== 'A') return;
  const href = event.target.getAttribute('href');
  if (!href || !href.startsWith('#')) return;

  event.preventDefault();
  const target = document.querySelector(href);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth' });
    history.replaceState(null, '', href);
  }
};

document.querySelector('nav').addEventListener('click', smoothScroll);
const navToggle = document.querySelector('.nav-toggle');
if (navToggle) {
  navToggle.addEventListener('click', () => {
    const header = document.querySelector('.site-header');
    const expanded = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!expanded));
    header.classList.toggle('nav-open');
  });
}

document.getElementById('order-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const data = {
    name: form.name.value,
    email: form.email.value,
    phone: form.phone.value,
    service: form.service.value,
    details: form.details.value,
  };
  const status = document.getElementById('order-status');
  status.textContent = 'Отправка...';
  try {
    const response = await fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Ошибка отправки');
    status.textContent = result.message;
    status.classList.add('status-success');
    form.reset();
  } catch (error) {
    status.textContent = error.message;
    status.classList.add('status-error');
  }
});

document.getElementById('contact-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const data = {
    name: form.name.value,
    email: form.email.value,
    message: form.message.value,
  };
  const status = document.getElementById('contact-status');
  status.textContent = 'Отправка...';
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Ошибка отправки');
    status.textContent = result.message;
    status.classList.add('status-success');
    form.reset();
  } catch (error) {
    status.textContent = error.message;
    status.classList.add('status-error');
  }
});

window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
});
