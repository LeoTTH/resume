const bar = document.querySelector('.bar')
const menu = document.querySelector('#menu')
const navigation = document.querySelector('#navigation')
const music = document.querySelector('#music')
const radio = document.querySelector('#radio')
const player = document.querySelector('#player')
const compact = matchMedia('(max-width: 820px), (hover: none)')

function showMenu(open) {
    menu.setAttribute('aria-expanded', String(open))
    menu.querySelector('path').setAttribute('d', open ? 'M4 4l16 16M4 20L20 4' : 'M2 6h20M2 12h20M2 18h20')
    if (!open) navigation.scrollTop = 0
}
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') !== 'true'))
bar.addEventListener('pointermove', event => {
    if (!compact.matches) bar.classList.toggle('expanded', !music.contains(event.target))
})
bar.addEventListener('pointerleave', () => bar.classList.remove('expanded'))
bar.addEventListener('click', event => {
    if (event.target.closest('nav a, .logo')) {
        showMenu(false)
        bar.classList.remove('expanded')
    }
})
document.addEventListener('pointerdown', event => {
    if (!bar.contains(event.target)) showMenu(false)
    if (!music.contains(event.target) && !compact.matches) player.hidden = true
    radio.setAttribute('aria-expanded', String(!player.hidden))
})
bar.addEventListener('focusout', event => {
    if (event.relatedTarget && !bar.contains(event.relatedTarget)) showMenu(false)
})
document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    if (!player.hidden && (!compact.matches || menu.getAttribute('aria-expanded') === 'true')) {
        togglePlayer()
    } else if (compact.matches) {
        showMenu(false)
        menu.focus()
    } else {
        bar.classList.remove('expanded')
        if (navigation.contains(document.activeElement)) document.activeElement.blur()
    }
})

// Keep the same Spotify iframe alive when collapsing the widget or changing layouts.
const playlist = player.querySelector('a').href
const cover = new Image()
cover.alt = ''
cover.hidden = true
radio.querySelector('.sleeve').append(cover)
let currentItem = ''
async function showCover(url) {
    if (currentItem === url) return
    currentItem = url
    cover.hidden = true
    const label = radio.querySelector('.music-title')
    label.textContent = 'Spotify'
    radio.title = 'Spotify · Drag to move'
    try {
        const response = await fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(url))
        if (!response.ok) return
        const meta = await response.json()
        if (currentItem !== url || !meta.thumbnail_url) return
        const art = new URL(meta.thumbnail_url)
        if (art.protocol !== 'https:' || !/\.(scdn\.co|spotifycdn\.com)$/.test(art.hostname)) return
        cover.src = art.href
        await cover.decode()
        if (currentItem !== url) return
        cover.hidden = false
        label.textContent = meta.title
        radio.title = 'Spotify · ' + meta.title + ' · Drag to move'
    } catch {
        // Offline or unavailable metadata leaves the local record sleeve intact.
    }
}
function playbackChanged({ data }) {
    const match = /^spotify:(track|episode):([a-zA-Z0-9]+)$/.exec(data.playingURI)
    if (match) showCover('https://open.spotify.com/' + match[1] + '/' + match[2])
    music.classList.toggle('playing', !data.isPaused && !data.isBuffering)
}

let loaded = false
function loadPlayer() {
    loaded = true
    showCover(playlist)
    const slot = document.querySelector('#spotify-embed')
    slot.textContent = 'Loading Spotify…'
    const script = document.createElement('script')
    script.src = 'https://open.spotify.com/embed/iframe-api/v1'
    // Preserve the standard embed if the optional controller is unavailable.
    function fallback() {
        if (!slot.isConnected) return
        const frame = document.createElement('iframe')
        frame.title = 'Spotify playlist'
        frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'
        frame.src = playlist.replace('/playlist/', '/embed/playlist/')
        slot.replaceWith(frame)
    }
    const timeout = setTimeout(fallback, 8000)
    window.onSpotifyIframeApiReady = api => {
        if (!slot.isConnected) return
        api.createController(slot, { url: playlist, width: '100%', height: 152 }, controller => {
            clearTimeout(timeout)
            controller.addListener('playback_started', playbackChanged)
            controller.addListener('playback_update', playbackChanged)
        })
    }
    script.onerror = fallback
    document.head.append(script)
}

function togglePlayer() {
    player.hidden = !player.hidden
    radio.setAttribute('aria-expanded', String(!player.hidden))
    if (player.hidden) {
        radio.focus({preventScroll: true})
        return
    }
    if (!loaded) loadPlayer()
    if (compact.matches) player.scrollIntoView({ block: 'nearest' })
    else placePanel()
}

const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
const gap = 12
function placePanel() {
    if (compact.matches || player.hidden) return
    const { left, right, top } = radio.getBoundingClientRect()
    const x = left > innerWidth / 2 ? left - player.offsetWidth - gap : right + gap
    player.style.left = clamp(x, gap, innerWidth - player.offsetWidth - gap) + 'px'
    player.style.top = clamp(top, gap, innerHeight - player.offsetHeight - gap) + 'px'
}

// Store the chosen edge and a fraction of its length so it survives resize.
let edge = 'right', fraction = .62
function position(x, y) {
    music.style.left = x + 'px'
    music.style.top = y + 'px'
    music.style.right = 'auto'
}
function dock() {
    if (compact.matches) return
    const xMax = innerWidth - radio.offsetWidth - gap
    const yMax = innerHeight - radio.offsetHeight - gap
    let x = edge === 'left' ? gap : edge === 'right' ? xMax : fraction * xMax
    let y = edge === 'top' ? gap : edge === 'bottom' ? yMax : fraction * yMax
    if (edge === 'top') {
        // Keep the entire navigation reachable even with the sleeve docked above it.
        const slots = [...bar.querySelectorAll('a')].map(link => link.getBoundingClientRect())
        const safe = []
        let start = gap
        for (const slot of slots) {
            const end = slot.left - gap - radio.offsetWidth
            if (end >= start) safe.push(clamp(x, start, end))
            start = slot.right + gap
        }
        if (xMax >= start) safe.push(clamp(x, start, xMax))
        if (safe.length) x = safe.sort((a,b) => Math.abs(a - x) - Math.abs(b - x))[0]
        else y = bar.offsetHeight + gap
    } else y = Math.max(y, bar.offsetHeight + gap)
    position(clamp(x, gap, xMax), clamp(y, gap, yMax))
    placePanel()
}
let drag, moved = false
radio.addEventListener('pointerdown', event => {
    if (compact.matches || event.button !== 0 || !event.isPrimary) return
    const box = radio.getBoundingClientRect()
    drag = { x: event.clientX, y: event.clientY, left: box.left, top: box.top }
    moved = false
    radio.setPointerCapture(event.pointerId)
})
radio.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!moved && Math.hypot(dx, dy) < 5) return
    moved = true
    music.classList.remove('snapping')
    if (!player.hidden) togglePlayer()
    position(clamp(drag.left + dx, 0, innerWidth - radio.offsetWidth),
        clamp(drag.top + dy, 0, innerHeight - radio.offsetHeight))
})
radio.addEventListener('lostpointercapture', () => {
    if (!drag) return
    drag = null
    if (!moved) return
    const {left, top, right, bottom} = radio.getBoundingClientRect()
    const distances = [left, innerWidth - right, top, innerHeight - bottom]
    const nearest = distances.indexOf(Math.min(...distances))
    edge = ['left', 'right', 'top', 'bottom'][nearest]
    fraction = nearest < 2 ? top / Math.max(1, innerHeight - radio.offsetHeight - gap)
        : left / Math.max(1, innerWidth - radio.offsetWidth - gap)
    music.classList.add('snapping')
    dock()
})
radio.addEventListener('keydown', event => {
    if (compact.matches) return
    const next = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'top', ArrowDown: 'bottom' }[event.key]
    if (!next) return
    event.preventDefault()
    edge = next
    dock()
})
radio.addEventListener('click', event => {
    if (!moved || event.detail === 0) togglePlayer()
    moved = false
})
document.querySelector('#close').addEventListener('click', togglePlayer)
window.addEventListener('resize', dock)
compact.addEventListener('change', () => {
    showMenu(false)
    bar.classList.remove('expanded')
    dock()
})
dock()
