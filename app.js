const $ = selector => document.querySelector(selector)
const { sections, articles, editors } = issue
const ids = articles.map((_, i) => i)
const pad = n => String(n + 1).padStart(2, '0')
const inSection = s => ids.filter(i => articles[i].section === s)
const paths = {
  search: '<circle cx="10.5" cy="10.5" r="7.6"/><path d="m16 16 5.5 5.5"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="M12 21V3m-7 7 7-7 7 7"/>',
  bookmark: '<path d="M5 21.5V4a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 19 4v17.5L12 17Z"/>',
  book: '<path d="M12 6Q8 2.8 2 4.5v15q6-1.7 10 1.4 4-3.1 10-1.4v-15Q16 2.8 12 6v15"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3" stroke-width="2"/>',
  menu: '<path d="M2 5h20M2 12h20M2 19h20"/>',
  right: '<path d="M2 12h19m-7-7 7 7-7 7"/>',
  left: '<path d="M22 12H3m7-7-7 7 7 7"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>'
}
function icon(name) {
  return `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}
document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon) })

const storage = {
  get(k, fallback) {
    try { return JSON.parse(localStorage.getItem('machvan-01-'+k)) ?? fallback } catch { return fallback }
  },
  set(k, v) {
    try { localStorage.setItem('machvan-01-'+k, JSON.stringify(v)); return true } catch { return false }
  }
}
const saved = new Set(storage.get('saved', []).filter(i => ids.includes(i)))
function saveButton(i) {
  const label = saved.has(i) ? 'Bỏ lưu bài viết' : 'Lưu bài viết'
  return `<button data-save="${i}" title="${label}" aria-label="${label}" aria-pressed="${saved.has(i)}">${icon('bookmark')}</button>`
}
function meta(a) {
  return a.minutes+' phút đọc'
}
function articleCard(i) {
  const a = articles[i]
  return `<article class="preview">
    <button data-read="${i}">
      <img src="assets/doc/image${a.cover}.webp" alt="" loading="lazy">
      <span><small>${pad(a.section)} &nbsp; / &nbsp; ${shortNames[a.section]}</small>
      <strong>${a.title}</strong><span class="intro">${a.intro}</span><span class="meta">${meta(a)}</span></span>
    </button>${saveButton(i)}</article>`
}
const shortNames = ['Tin tức văn xuôi', 'Vẻ đẹp văn xuôi', 'Văn học và điện ảnh', 'Chân dung nhà văn']
$('#chapter-grid').innerHTML = sections.map((name, s) =>
  `<button class="chapter" data-section="${s}">
    <span class="picture"><img src="assets/section-${s}.webp" alt=""><span class="tag">${pad(s)}</span></span>
    <span class="chapter-name">${name} ${icon('right')}</span></button>`).join('')
$('.article-list').innerHTML = ids.map(articleCard).join('')

const menu = $('#menu'), toggle = $('#sectionsToggle')
menu.innerHTML = sections.map((name, s) => `<button data-section="${s}"><span>${pad(s)}</span>${name}</button>`).join('')
function showMenu(show) {
  toggle.setAttribute('aria-expanded', String(show))
  menu.hidden = !show
}
toggle.onclick = () => showMenu(menu.hidden)
document.addEventListener('focusin', e => { if (!e.target.closest('.menu-area')) showMenu(false) })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !menu.hidden) { showMenu(false); toggle.focus() }
})
function updateNav() {
  const current = $('#articles').getBoundingClientRect().top <= 145 ? 'articles' :
    $('#sections').getBoundingClientRect().top <= 145 ? 'sections' : 'home'
  toggle.classList.toggle('active', current === 'sections')
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.hash === '#'+current))
}
window.addEventListener('scroll', updateNav, {passive:true})
updateNav()

const modal = $('dialog'), scrollArea = $('.scroll'), bar = $('.toolbar')
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/\s+/g,' ').trim()
const searchIndex = articles.map(a => normalize([a.title, a.subtitle, sections[a.section], a.body.replace(/<[^>]+>/g,'')].join(' ')))
let view, previous = [], fontSize = storage.get('font', 19), closeTimer, noticeTimer
function rows(indexes) {
  return indexes.map(i => {
    const a = articles[i]
    return `<button class="row" data-read="${i}">
      <span class="index">${pad(i)}</span><span><strong>${a.title}</strong>${a.subtitle ? `<span class="subtitle">${a.subtitle}</span>` : ''}
      <span class="meta">${meta(a)}</span></span>${icon('right')}</button>`
  }).join('')
}
function contents() {
  return sections.map((name,s) => `<h3 class="group">${name}</h3>${rows(inSection(s))}`).join('')
}
function search() {
  const q = normalize($('#query').value)
  const matches = ids.filter(i => searchIndex[i].includes(q))
  $('#results').innerHTML = `<div class="results-label" role="status">${matches.length} bài viết</div>` +
    (matches.length ? rows(matches) : '<p class="empty">Không tìm thấy bài viết. Hãy thử tên nhà văn hoặc tác phẩm khác.</p>')
}
function reading(i) {
  const a = articles[i]
  return `<article class="reading">
    <small>${sections[a.section]}</small><h2 id="dialog-title">${a.title}</h2>
    ${a.subtitle ? `<p class="lead">${a.subtitle}</p>` : ''}
    <div class="meta">${meta(a)}</div>
    <div class="text">${a.body}</div>
    <div class="end">❦</div>
    <div class="turn">
      ${i ? `<button data-turn="${i-1}">${icon('left')} Bài trước</button>` : ''}
      <button data-open="toc">${icon('list')} Mục lục</button>
      ${i < articles.length-1 ? `<button data-turn="${i+1}">Bài sau ${icon('right')}</button>` : ''}
    </div></article>`
}
function adjustFont(delta) {
  fontSize = Math.max(16, Math.min(25, fontSize+delta))
  scrollArea.style.setProperty('--reading-size', fontSize+'px')
  $('[data-size="-1"]').disabled = fontSize <= 16
  $('[data-size="1"]').disabled = fontSize >= 25
  if (delta) storage.set('font', fontSize)
}
function updateProgress() {
  if (view?.type === 'read') {
    const fraction = scrollArea.scrollTop / Math.max(1, scrollArea.scrollHeight-scrollArea.clientHeight)
    bar.style.setProperty('--progress', Math.min(100, fraction*100)+'%')
  }
}
scrollArea.addEventListener('scroll', updateProgress)
function openView(type, id, restore, replace = false) {
  clearNote()
  clearTimeout(closeTimer)
  modal.classList.remove('closing')
  if (modal.open && !replace && !restore) {
    previous.push({...view, top:scrollArea.scrollTop, query:$('#query')?.value})
  }
  view = {type,id}
  let title, body, controls = ''
  switch(type) {
    case 'read':
      controls = `<button data-open="toc" aria-label="Mục lục">${icon('list')} <span>Mục lục</span></button>
        <button data-size="-1" aria-label="Giảm cỡ chữ">A−</button><button data-size="1" aria-label="Tăng cỡ chữ">A+</button>${saveButton(id)}`
      body = reading(id)
      break
    case 'search':
      title = 'Tìm kiếm'
      body = `<label class="searchbox">${icon('search')}<input id="query" type="search" placeholder="Tên bài, nhà văn, từ khóa…" aria-label="Tìm trong tạp chí"></label><div id="results"></div>`
      break
    case 'toc':
      title = 'Mục lục'
      body = contents()
      break
    case 'section':
      title = sections[id]
      body = `<img class="banner" alt="" src="assets/section-${id}.webp">${rows(inSection(id))}`
      break
    case 'editors':
      title = 'Ban biên tập'
      body = `<div class="people">${editors.map((name,i)=>`<div><span class="index">${pad(i)}</span>${name}</div>`).join('')}</div>`
      break
    case 'saved':
      title = 'Bài viết đã lưu'
      body = saved.size ? [...saved].map(i=>`<div class="saved-row">${rows([i])}${saveButton(i)}</div>`).join('') :
        `<div class="empty">${icon('bookmark')}<p>Chưa có bài viết nào được lưu.</p>Nhấn biểu tượng đánh dấu trên bài viết để đọc lại tại đây.</div>`
      break
    case 'mobile':
      title = 'Miền văn'
      body = '<div class="links"><a href="#home">Trang chủ</a><a href="#sections">Chuyên mục</a><a href="#articles">Bài viết</a><button data-open="toc">Mục lục</button><button data-open="editors">Ban biên tập</button></div>'
  }
  modal.classList.toggle('reader',type === 'read')
  bar.innerHTML = (previous.length ? `<button data-back aria-label="Quay lại">${icon('left')}</button>` : '') +
    `<span class="toolbar-title">Miền văn <b>✦</b> Số 01</span>${controls}
    <button data-close aria-label="Đóng">${icon('close')}</button>`
  scrollArea.innerHTML = `<div class="sheet">${title ? `<h2 id="dialog-title">${title}</h2>` : ''}${body}</div>`
  if (!modal.open) modal.showModal()
  if (type === 'search') {
    $('#query').value = restore?.query ?? ''
    $('#query').oninput = search
    search()
    $('#query').focus({preventScroll:true})
  } else scrollArea.focus({preventScroll:true})
  if (type === 'read') {
    adjustFont(0)
    bindNotes()
  }
  scrollArea.scrollTop = restore?.top ?? 0
  updateProgress()
}
function closeView() {
  clearNote()
  modal.classList.add('closing')
  previous = []
  closeTimer = setTimeout(() => {
    modal.close()
    modal.classList.remove('closing')
    view = null
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200)
}
modal.oncancel = e => { e.preventDefault(); closeView() }
modal.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.isComposing) {
    e.preventDefault()
    if (shown) return clearNote()
    closeView()
  }
})

function toggleSaved(i) {
  if (saved.has(i)) saved.delete(i)
  else saved.add(i)
  const ok = storage.set('saved',[...saved])
  document.querySelectorAll(`[data-save="${i}"]`).forEach(el => { el.outerHTML = saveButton(i) })
  if (view?.type === 'saved') openView('saved', null, {top:scrollArea.scrollTop})
  const toast = $('.toast')
  ;(modal.open ? modal : document.body).append(toast)
  toast.textContent = ok ? (saved.has(i) ? 'Đã lưu bài viết' : 'Đã bỏ lưu') : 'Chỉ lưu trong phiên này'
  toast.classList.add('show')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(()=>toast.classList.remove('show'),1450)
}
document.addEventListener('click', event => {
  const el = event.target.closest('button, a')
  if (!toggle.contains(event.target)) showMenu(false)
  if (event.target === modal || el?.matches('[data-close],.links a')) return closeView()
  if (!el) return
  const d = el.dataset
  if ('back' in d) {
    const last = previous.pop()
    openView(last.type,last.id,last)
  } else if (d.open) openView(d.open)
  else if ('section' in d) openView('section', +d.section)
  else if ('read' in d) openView('read', +d.read)
  else if ('save' in d) toggleSaved(+d.save)
  else if ('size' in d) adjustFont(+d.size)
  else if ('turn' in d) openView('read', +d.turn, null, true)
})

const note = document.createElement('aside')
note.id = 'photo-note'
note.hidden = true
note.innerHTML = '<small>Tư liệu đọc thêm</small><button aria-label="Đóng tư liệu">'+icon('close')+'</button><h3></h3><p></p><a target="_blank" rel="noopener"></a>'
modal.append(note)
let shown, noteTimer, pinned
function clearNote() {
  clearTimeout(noteTimer)
  shown?.setAttribute('aria-expanded','false')
  shown = null
  pinned = false
  note.hidden = true
}
function later() {
  clearTimeout(noteTimer)
  if (!pinned) noteTimer = setTimeout(clearNote,850)
}
function placeNote() {
  if (!shown) return
  const box = modal.getBoundingClientRect()
  const photo = shown.getBoundingClientRect()
  const gap = (innerWidth - box.width)/2
  const narrow = gap < 234
  const left = shown.dataset.side === 'left'
  const width = narrow ? Math.min(305,innerWidth-32) : Math.min(305,gap-28)
  note.style.width = width+'px'
  note.style.left = (narrow ? (left?12:box.width-width-12) : (left?-width-14:box.width+14))+'px'
  const mid = photo.top+photo.height/2
  const y = narrow ? (mid>innerHeight/2 ? photo.top-note.offsetHeight-10 : photo.bottom+10) : mid-note.offsetHeight/2
  note.style.top = (Math.max(12,Math.min(y,innerHeight-note.offsetHeight-12))-box.top)+'px'
}
function displayNote(button) {
  clearTimeout(noteTimer)
  if (shown===button) return
  clearNote()
  shown=button
  const [title,body,source,url] = photoNotes[button.closest('figure').dataset.photo]
  button.setAttribute('aria-expanded','true')
  note.querySelector('h3').textContent=title
  note.querySelector('p').textContent=body
  const link=note.querySelector('a')
  link.href=url
  link.textContent=source+' ↗'
  note.hidden=false
  placeNote()
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    note.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'})
}
function bindNotes() {
  scrollArea.querySelectorAll('figure[data-photo]').forEach((fig,i)=>{
    const img=fig.querySelector('img')
    const button=document.createElement('button')
    button.className='photo-info'
    const paired=fig.parentElement.childElementCount>1
    button.dataset.side = (paired ? fig.previousElementSibling : i%2) ? 'right':'left'
    button.setAttribute('aria-label','Tư liệu về '+img.alt)
    button.setAttribute('aria-controls',note.id)
    button.setAttribute('aria-expanded','false')
    img.replaceWith(button)
    button.append(img)
    button.onpointerenter=button.onpointermove=e=>{
      if (e.pointerType!=='touch') displayNote(button)
    }
    button.onpointerleave=later
    button.onfocus=()=>{if(button.matches(':focus-visible'))displayNote(button)}
    button.onclick=e=>{
      if(shown===button && pinned)return clearNote()
      displayNote(button)
      pinned=true
      if(!e.detail)note.querySelector('a').focus({preventScroll:true})
    }
  })
}
note.onpointerenter=()=>clearTimeout(noteTimer)
note.onpointerleave=later
note.querySelector('button').onclick=clearNote
scrollArea.addEventListener('scroll',()=>{
  if (!shown) return
  const rect=shown.getBoundingClientRect(), viewport=scrollArea.getBoundingClientRect()
  if(rect.bottom<=viewport.top||rect.top>=viewport.bottom)clearNote()
  else placeNote()
})
window.addEventListener('resize',placeNote)
for(const event of ['focusin','pointerdown']){
  document.addEventListener(event,e=>{
    if(shown&&!shown.contains(e.target)&&!note.contains(e.target)) clearNote()
  })
}
