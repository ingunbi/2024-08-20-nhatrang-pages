(() => {
  'use strict';
  const journal = window.TRAVEL_JOURNAL;
  if (!journal || !Array.isArray(journal.days) || !journal.days.length) return;
  const days = journal.days;
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const shortDate = (value) => value.slice(5).replace('-', '.');
  const dateLabel = (value) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${value}T12:00:00`));
  const allPhotos = [];
  const photoIndices = new Map();
  days.forEach((day) => (day.photos || []).forEach((photo) => { photoIndices.set(photo.src, allPhotos.length); allPhotos.push({ ...photo, date: day.date, place: day.place }); }));
  const image = (photo) => `<img src="${escapeHTML(photo.src)}" alt="${escapeHTML(photo.alt)}" width="${Number(photo.width)}" height="${Number(photo.height)}" loading="lazy" decoding="async">`;
  const photoFigure = (photo, index) => `<figure class="postcard-photo"><button type="button" data-photo-index="${photoIndices.get(photo.src)}" aria-label="${escapeHTML(photo.alt)} — 크게 보기">${image(photo)}</button><figcaption><span>PHOTO ${String(index + 1).padStart(2, '0')}</span><span>${escapeHTML(photo.caption)}</span></figcaption></figure>`;
  const requestedDate = location.hash.match(/^#day\/(\d{4}-\d{2}-\d{2})$/)?.[1];
  let selectedIndex = Math.max(0, days.findIndex((day) => day.date === requestedDate));
  const tabs = document.querySelector('#date-postcards');
  const card = document.querySelector('#postcard');
  tabs.innerHTML = days.map((day, index) => `<button type="button" class="postcard-tab" role="tab" id="postcard-tab-${day.date}" aria-controls="postcard" aria-selected="${index === selectedIndex}" tabindex="${index === selectedIndex ? '0' : '-1'}" data-day-index="${index}" aria-label="${escapeHTML(dateLabel(day.date))} · ${escapeHTML(day.title)}">${day.photos?.[0] ? `<img src="${escapeHTML(day.photos[0].src)}" alt="" width="${day.photos[0].width}" height="${day.photos[0].height}" loading="lazy">` : '<span class="tab-no-photo" aria-hidden="true">기록</span>'}<span>${shortDate(day.date)}<small>엽서 ${String(index + 1).padStart(2, '0')}</small></span></button>`).join('');
  function renderPostcard() {
    const day = days[selectedIndex];
    const photos = day.photos || [];
    const paragraphs = day.paragraphs || [];
    const scenes = day.scenes || [];
    const sceneNotes = scenes.length || day.note ? `<details class="scene-notes"><summary>이날의 장면 메모${scenes.length ? ` · ${scenes.length}` : ''}</summary>${scenes.length ? `<div class="scene-list">${scenes.map((scene) => `<section><h4>${escapeHTML(scene.title)}</h4><p>${escapeHTML(scene.text)}</p></section>`).join('')}</div>` : ''}${day.note ? `<p class="record-note">${escapeHTML(day.note)}</p>` : ''}</details>` : '';
    card.setAttribute('aria-labelledby', `postcard-tab-${day.date}`);
    card.innerHTML = `<header class="postcard-heading" aria-live="polite"><div class="postcard-meta"><time datetime="${day.date}">${escapeHTML(dateLabel(day.date))}</time><span>DAY ${String(selectedIndex + 1).padStart(2, '0')} / ${String(days.length).padStart(2, '0')}</span></div><h3 id="postcard-current-title" tabindex="-1">${escapeHTML(day.title)}</h3><p class="postcard-place">${escapeHTML(day.place)}</p><p class="postcard-lead">${escapeHTML(day.lead)}</p></header>${paragraphs[0] ? `<div class="postcard-copy"><p>${escapeHTML(paragraphs[0])}</p></div>` : ''}${photos.length ? `<div class="postcard-photos${photos.length === 1 ? ' one-photo' : ''}">${photos.map(photoFigure).join('')}</div>` : '<p class="postcard-empty">이 날짜에 연결된 사진은 없습니다.<br>귀국 일정으로 일곱 날의 마지막 엽서를 남깁니다.</p>'}${paragraphs.length > 1 ? `<div class="postcard-copy after-photos">${paragraphs.slice(1).map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join('')}</div>` : ''}${sceneNotes}<nav class="postcard-pagination" aria-label="이전 다음 엽서"><button type="button" data-day-step="-1"${selectedIndex === 0 ? ' disabled' : ''}><span aria-hidden="true">←</span><span>이전 엽서<small>${selectedIndex ? shortDate(days[selectedIndex - 1].date) : '여행의 첫날'}</small></span></button><span>${selectedIndex + 1} / ${days.length}</span><button type="button" data-day-step="1"${selectedIndex === days.length - 1 ? ' disabled' : ''}><span>다음 엽서<small>${selectedIndex < days.length - 1 ? shortDate(days[selectedIndex + 1].date) : '여행의 마지막 날'}</small></span><span aria-hidden="true">→</span></button></nav>`;
  }
  function updateTabs() {
    const buttons = [...tabs.querySelectorAll('button')];
    buttons.forEach((button, index) => { button.setAttribute('aria-selected', String(index === selectedIndex)); button.tabIndex = index === selectedIndex ? 0 : -1; });
    const active = buttons[selectedIndex];
    const viewport = document.querySelector('.postcard-tabs');
    const bounds = active.getBoundingClientRect();
    const viewBounds = viewport.getBoundingClientRect();
    if (bounds.left < viewBounds.left + 6) viewport.scrollLeft -= viewBounds.left + 6 - bounds.left;
    else if (bounds.right > viewBounds.right - 6) viewport.scrollLeft += bounds.right - viewBounds.right + 6;
  }
  function selectDay(index, { history = true, scroll = false, focus = false } = {}) {
    if (!Number.isInteger(index) || index < 0 || index >= days.length) return;
    const changed = index !== selectedIndex;
    selectedIndex = index;
    if (changed || !card.firstElementChild) renderPostcard();
    updateTabs();
    if (history && location.hash !== `#day/${days[index].date}`) window.history.pushState(null, '', `#day/${days[index].date}`);
    if (scroll) document.querySelector('#postcards').scrollIntoView({ behavior: 'auto', block: 'start' });
    if (focus) document.querySelector('#postcard-current-title')?.focus({ preventScroll: true });
  }
  tabs.addEventListener('click', (event) => { const button = event.target.closest('[data-day-index]'); if (button) selectDay(Number(button.dataset.dayIndex)); });
  tabs.addEventListener('keydown', (event) => {
    const button = event.target.closest('[data-day-index]');
    if (!button || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? days.length - 1 : (selectedIndex + (event.key === 'ArrowLeft' ? -1 : 1) + days.length) % days.length;
    selectDay(index);
    tabs.querySelector(`[data-day-index="${index}"]`).focus({ preventScroll: true });
  });
  card.addEventListener('click', (event) => { const button = event.target.closest('[data-day-step]'); if (button) selectDay(selectedIndex + Number(button.dataset.dayStep), { scroll: true, focus: true }); });
  function followHash() { const match = location.hash.match(/^#day\/(\d{4}-\d{2}-\d{2})$/); if (!match) return; const index = days.findIndex((day) => day.date === match[1]); if (index >= 0) selectDay(index, { history: false, scroll: true }); }
  window.addEventListener('hashchange', followHash);
  window.addEventListener('popstate', followHash);
  renderPostcard();
  requestAnimationFrame(() => { updateTabs(); if (requestedDate) followHash(); });
  let resizeFrame;
  window.addEventListener('resize', () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(updateTabs); }, { passive: true });
  const dialog = document.querySelector('#photo-dialog');
  let viewerIndices = [];
  let viewerPosition = 0;
  let opener;
  function renderPhoto() {
    const photo = allPhotos[viewerIndices[viewerPosition]];
    document.querySelector('#viewer-image').src = photo.src;
    document.querySelector('#viewer-image').alt = photo.alt;
    document.querySelector('#viewer-caption').textContent = `${dateLabel(photo.date)} · ${photo.place} · ${photo.caption}`;
    document.querySelector('#viewer-counter').textContent = `${String(viewerPosition + 1).padStart(2, '0')} / ${String(viewerIndices.length).padStart(2, '0')}`;
    document.querySelector('#photo-prev').disabled = viewerIndices.length < 2;
    document.querySelector('#photo-next').disabled = viewerIndices.length < 2;
  }
  function openPhotos(indices, index, trigger) {
    if (!indices.length || !allPhotos[index]) return;
    viewerIndices = [...indices];
    viewerPosition = viewerIndices.indexOf(index);
    if (viewerPosition < 0) return;
    opener = trigger;
    renderPhoto();
    dialog.showModal();
    document.body.classList.add('photo-open');
    document.querySelector('#photo-close').focus();
  }
  document.querySelector('#show-all-photos').addEventListener('click', (event) => openPhotos(allPhotos.map((_, index) => index), 0, event.currentTarget));
  card.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-photo-index]');
    if (!trigger) return;
    const indices = allPhotos.map((photo, index) => ({ photo, index })).filter(({ photo }) => photo.date === days[selectedIndex].date).map(({ index }) => index);
    openPhotos(indices, Number(trigger.dataset.photoIndex), trigger);
  });
  function stepPhoto(step) { if (!viewerIndices.length) return; viewerPosition = (viewerPosition + step + viewerIndices.length) % viewerIndices.length; renderPhoto(); }
  document.querySelector('#photo-prev').addEventListener('click', () => stepPhoto(-1));
  document.querySelector('#photo-next').addEventListener('click', () => stepPhoto(1));
  document.querySelector('#photo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { document.body.classList.remove('photo-open'); opener?.focus({ preventScroll: true }); });
  dialog.addEventListener('keydown', (event) => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); stepPhoto(event.key === 'ArrowLeft' ? -1 : 1); } });
  dialog.addEventListener('click', (event) => { if (event.target !== dialog) return; const rect = dialog.querySelector('figure').getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });
  document.querySelector('#copy-link').addEventListener('click', async () => { const status = document.querySelector('#copy-status'); try { await navigator.clipboard.writeText(location.href); status.textContent = '페이지 링크를 복사했습니다.'; } catch { status.textContent = '주소창의 링크를 복사해 주세요.'; } });
})();
