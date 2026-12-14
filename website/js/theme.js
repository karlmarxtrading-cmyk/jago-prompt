(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let value = 'system';
  try { if (localStorage.getItem('jp.store') !== 'off') value = localStorage.getItem('jp.theme') || value; } catch {}
  const apply = () => { root.dataset.preference = value; root.dataset.theme = value === 'system' ? (media.matches ? 'dark' : 'light') : value; };
  if (!['light','dark','system'].includes(value)) value = 'system';
  apply();
  media.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme');
    select.value = value;
    select.addEventListener('change', () => {
      value = select.value; apply();
      try { if (localStorage.getItem('jp.store') !== 'off') localStorage.setItem('jp.theme',value); } catch {}
    });
  });
})();
