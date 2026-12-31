// One persistent fish, from the fishing line to the seabed. The document
// remains the scroll container, so links, Find and expanded roles still work.
const dive = (() => {
    const guide = document.querySelector('#guide')
    const playFish = document.querySelector('#fish-play')
    const depth = document.querySelector('#depth')
    const fish = document.querySelector('#fish').getContext('2d')
    const water = document.querySelector('#underwater')
    const sea = water.getContext('2d')
    const chapters = [...document.querySelectorAll('.chapter')]
    const compact = matchMedia('(max-width: 720px), (max-aspect-ratio: 9/10)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const mouse = matchMedia('(hover: hover)')
    const { abs, min, max, sin, cos, PI, floor, round } = Math
    const clamp = x => min(1, max(0, x))
    const wrap = (x, n) => (x % n + n) % n
    const rand = n => wrap(sin(n * 128.3 + 1) * 34567, 1)
    const code = 'const tide = await dive();  std::vector<float> sea;  for i in range(depth): swim(i)  type Fin = {wave: number}; '
    const particles = ['0','1','+','*','o','::',';','<>','()','∴']
    let w, h, stops, surface, limit, paused = reduced.matches
    let clock = 0, previous = 0, lastY = scrollY, speed = 0, frame = 0, lastSea = 0
    let below = false, drifting = null
    let pages = [], travel = null, lastWheel = 0, accumulated = 0, handled = false
    let homeX, homeY, pointer = null, gazeX = 0, gazeY = 0, greeting = -10, tailPhase = 0

    function measure() {
        // Keep a settled chapter under the bar when a photo loads, the device
        // rotates or the viewport changes. Leave mid-chapter reading alone.
        const anchor = stops?.findIndex(stop => abs(stop - lastY) < 1)
        const destination = travel && stops.indexOf(travel.from + travel.distance)
        w = water.clientWidth
        h = water.clientHeight
        homeX = guide.offsetLeft
        homeY = guide.offsetTop
        const scale = min(devicePixelRatio, 1.5, Math.sqrt(2800000 / (w * h)))
        if (water.width !== round(w * scale)) water.width = round(w * scale)
        if (water.height !== round(h * scale)) water.height = round(h * scale)
        sea.setTransform(scale, 0, 0, scale, 0, 0)
        const bar = document.querySelector('.bar').offsetHeight
        limit = max(1, document.documentElement.scrollHeight - h)
        stops = [0, ...chapters.map(section => section.getBoundingClientRect().top + scrollY - bar)]
        // Extra stops in long sections keep adjacent screens overlapping so
        // expanded job descriptions can be read without jumping over lines.
        pages = [0]
        const readable = h - bar
        surface = document.querySelector('#top').offsetHeight
        if (surface > h + 24) pages.push(surface - h)
        chapters.forEach((section, i) => {
            const start = stops[i + 1]
            pages.push(start)
            const extra = section.offsetHeight - readable
            const parts = Math.ceil(extra / max(160, readable * .82))
            if (extra > 32) {
                for (let j = 1; j <= parts; j++) pages.push(start + extra * j / parts)
            }
        })
        if (limit - pages.at(-1) > 8) pages.push(limit)
        if (travel && destination >= 0) {
            travel.distance = stops[destination] - travel.from
        } else if (!travel && anchor > 0 && abs(stops[anchor] - scrollY) >= 1) {
            scrollTo({ top: stops[anchor], behavior: 'instant' })
        }
        lastY = scrollY
        lastSea = -100
        request()
    }

    function step(direction, origin = scrollY) {
        const next = direction > 0 ? pages.find(y => y > origin + 4)
            : pages.findLast(y => y < origin - 4)
        if (next == null) return
        glideTo(next)
    }

    function glideTo(next) {
        const distance = next - scrollY
        if (abs(distance) < 1) return
        travel = {
            start: performance.now(), from: scrollY, distance, direction: Math.sign(distance),
            duration: min(1460, 340 + 580 * Math.sqrt(abs(distance) / h))
        }
        request()
    }

    // Build speed through 82% of the trip, then brake continuously to rest.
    function accelerate(t) {
        const peak = .82
        return t < peak ? t * t / peak : 1 - (1 - t) ** 2 / (1 - peak)
    }

    function interrupt() {
        travel = null
        accumulated = 0
        handled = false
    }
    // Leave pinch zoom, lateral gestures and the music player alone.
    window.addEventListener('wheel', event => {
        if (!mouse.matches || reduced.matches || paused || !event.cancelable ||
            event.ctrlKey || event.metaKey || event.shiftKey || abs(event.deltaY) <= abs(event.deltaX) ||
            event.target.closest('#player')) return
        event.preventDefault()
        const now = performance.now()
        const direction = Math.sign(event.deltaY)
        const gap = now - lastWheel
        lastWheel = now
        if (travel && travel.direction === direction) return
        if (gap > 130 || Math.sign(accumulated) !== direction) {
            accumulated = 0
            handled = false
        }
        if (handled) return
        accumulated += event.deltaY * (event.deltaMode === 0 ? 1 : 32)
        if (abs(accumulated) < 12) return
        handled = true
        step(direction)
    }, { passive: false })
    // Follow the finger natively. After release, finish even a short swipe
    // instead of letting mandatory CSS snap send it back to the same page.
    let swipe
    window.addEventListener('touchstart', event => {
        swipe = null
        if (paused || reduced.matches || event.touches.length !== 1 || window.visualViewport?.scale > 1 ||
            event.target.closest('#navigation, #menu')) return
        const point = event.touches[0]
        swipe = { x: point.clientX, y: point.clientY, origin: scrollY }
    }, { passive: true })
    window.addEventListener('touchcancel', () => { swipe = null }, { passive: true })
    window.addEventListener('touchend', event => {
        if (!swipe) return
        const { x, y, origin } = swipe
        swipe = null
        const point = event.changedTouches[0]
        const dy = y - point.clientY
        if (abs(dy) < 34 || abs(dy) < abs(x - point.clientX) || abs(scrollY - origin) < 4) return
        const direction = Math.sign(dy)
        // If the finger has already crossed a stop, don't pull it back.
        const crossed = pages.filter(p => (p - origin) * direction > 4 && (p - scrollY) * direction < -36)
        step(direction, crossed.at(direction > 0 ? -1 : 0) ?? origin)
    }, { passive: true })
    window.addEventListener('pointerdown', event => {
        if (!playFish.contains(event.target)) interrupt()
    }, { passive: true })
    window.addEventListener('hashchange', interrupt)
    window.addEventListener('popstate', interrupt)
    document.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]')
        if (!link || event.defaultPrevented || paused || reduced.matches || event.button ||
            event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
        const target = document.getElementById(link.hash.slice(1))
        const section = target?.id === 'experience' ? target.querySelector('.chapter') : target
        if (section !== document.querySelector('#top') && !chapters.includes(section)) return
        event.preventDefault()
        if (location.hash !== link.hash) history.pushState(null, '', link.hash)
        section.tabIndex = -1
        section.focus({ preventScroll: true })
        glideTo(stops[chapters.indexOf(section) + 1])
    })
    window.addEventListener('keydown', event => {
        if (!mouse.matches || paused || reduced.matches || event.defaultPrevented ||
            event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
        if (['Escape', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'Tab', ' '].includes(event.key)) interrupt()
        if (event.key !== 'PageDown' && event.key !== 'PageUp') return
        if (event.target.closest('#player, #navigation')) return
        event.preventDefault()
        if (event.repeat) return
        interrupt()
        step(event.key === 'PageDown' ? 1 : -1)
    })

    window.addEventListener('pointermove', event => {
        if (event.pointerType === 'mouse') pointer = { x: event.clientX, y: event.clientY }
    }, { passive: true })
    document.documentElement.addEventListener('pointerleave', () => { pointer = null })
    window.addEventListener('blur', () => { pointer = null })
    playFish.addEventListener('click', () => {
        if (!paused && clock - greeting > .9) greeting = clock
    })

    function drawFish(t, velocity, arc, salute) {
        fish.clearRect(0, 0, 360, 260)
        const beat = sin(tailPhase)
        const swim = abs(velocity)
        const roll = salute * salute * (3 - 2 * salute)
        const angle = velocity * (1.15 - arc * .48) + sin(t * 1.9) * .06 + gazeY * .38 - roll * PI * 2
        const scale = .96 - abs(sin(angle)) * .18 + Math.hypot(gazeX, gazeY) * .08
        fish.save()
        fish.translate(180, 130)
        fish.rotate(angle)
        fish.scale(scale, scale)
        const halo = fish.createRadialGradient(4, 0, 8, 4, 0, 145)
        halo.addColorStop(0, '#061025')
        halo.addColorStop(.69, '#031227ec')
        halo.addColorStop(1, '#03132700')
        fish.fillStyle = halo
        fish.fillRect(-145,-145,295,290)
        fish.font = 'bold 16px Consolas, monospace'
        fish.textBaseline = 'middle'
        fish.shadowBlur = 2
        fish.shadowColor = '#ffb70088'
        function line(x, y, count, start, color) {
            fish.fillStyle = color
            const offset = wrap(start, code.length)
            const text = (code + code).slice(offset, offset + count).replaceAll(' ', '=')
            fish.fillText(text, x, y, count * 8.4)
        }
        // The forked tail flexes around its base, opposite the dorsal fin.
        for (let i = -5; i <= 5; i++) {
            const v = abs(i) / 5
            const width = round(5 - v * 1.6 + cos(tailPhase))
            const flex = beat * (10 + swim * 11)
            line(-78 - width * 8 - v * 20 + i * beat * 1.5, 10 * i + flex * (.5 + v),
                width + 3, i * 12 + 4, v < .7 ? '#ffc324' : '#ff9228')
        }
        for (let i = 0; i < 4; i++) {
            line(-51 + i * 3 + beat * 5, -42 - i * 10, 11 - i * 2, 3 * i, '#ffb51b')
            line(-34 + i * 2 - beat * 4, 45 + i * 7, 8 - i * 2, 6 * i, '#ff9626')
        }
        const spans = [8,14,18,21,24,27,24,21,18,13,8]
        spans.forEach((n, i) => {
            const x = 22 - n * 4.25 + abs(i - 5) * 2.8
            const color = i < 2 ? '#fff8ac' : i < 7 ? '#ffdf24' : '#ffad0a'
            line(x, (i - 5) * (10 + .34 * sin(t * 3)), n, 18 * i - floor(t * 3), color)
        })
        fish.shadowBlur = 0
        fish.fillStyle = '#7f3905'
        fish.font = 'bold 26px monospace'
        fish.fillText('<<', -10 + beat * 5, 10 - beat * 6)
        fish.fillText(')', 39, 6)
        fish.fillStyle = '#fffacc'
        fish.fillText('>', 122, 2 + 3 * sin(t * 3))

        // A quick double blink occasionally interrupts the longer gaze.
        const cycle = wrap(t, 11)
        const blink = paused ? 1 : min(abs(cycle - 2.6), abs(cycle - 6.9), abs(cycle - 7.22))
        fish.translate(82, -10)
        fish.scale(1, .1 + .9 * clamp(blink / .13) ** 2)
        fish.textAlign = 'center'
        fish.textBaseline = 'middle'
        function dot(size, x, y, color) {
            fish.font = size + 'px Arial, sans-serif'
            fish.fillStyle = color
            fish.fillText('●', x, y - size * .04)
        }
        dot(68, 0, 0, '#8e4905')
        dot(58, 0, 0, '#fffced')
        const eyeX = 2 + gazeX * 8 + 2.5 * sin(t * 1.8)
        const eyeY = gazeY * 8 + sin(t * 2)
        dot(39, eyeX, eyeY, '#031026')
        dot(14, eyeX + 3, eyeY - 4, '#ffffff')
        fish.restore()
        fish.save()
        fish.font = 'bold 18px monospace'
        fish.fillStyle = '#99e3ff'
        for (let i = 0; i < 7; i++) {
            const age = wrap(t * .65 + i / 7, 1)
            fish.globalAlpha = (1 - age) * (1 - swim) * .9
            fish.fillText(i % 2 ? 'o' : '0', 313 + 18 * sin(age * 4 + i), 132 - 120 * age)
        }
        // A tap sends a burst of operators outwards as the fish loops.
        const age = clamp((t - greeting) / 1.4)
        if (age < 1) {
            fish.textAlign = 'center'
            fish.globalAlpha = sin(age * PI) ** .6
            for (let i = 0; i < 10; i++) {
                const theta = (i + .35) * PI / 5
                fish.fillText(i % 2 ? 'O' : '++', 180 + cos(theta) * (98 + 60 * age),
                    132 + sin(theta) * (60 + 55 * age))
            }
            fish.font = 'bold 36px monospace'
            fish.fillStyle = '#fff5a9'
            fish.fillText('<3', 227, 70 - 44 * age)
        }
        fish.restore()
    }

    const wildlife = createWildlife(sea, code)
    function drawWater(y, progress, meters) {
        // Distant shafts of light fade as the camera descends.
        const blue = (1 - progress) ** 2
        const base = sea.createLinearGradient(0, 0, 0, h)
        base.addColorStop(0, 'rgb(2,' + (11 + 39 * blue) + ',' + (25 + 68 * blue) + ')')
        base.addColorStop(1, 'rgb(1,' + (5 + 12 * blue) + ',' + (15 + 29 * blue) + ')')
        sea.globalAlpha = 1
        sea.fillStyle = base
        sea.fillRect(0,0,w+1,h+1)
        const shine = sea.createLinearGradient(0,0,0,h)
        shine.addColorStop(0, '#36bfff')
        shine.addColorStop(1, '#1064d200')
        sea.fillStyle = shine
        for (let i = 0; i < 16; i++) {
            const x = w * rand(i) * 1.4 + 14 * sin(clock * .3 + i) - (y % 40000) * .015
            sea.globalAlpha = blue * (.02 + rand(i+7) * .06)
            sea.beginPath()
            sea.moveTo(x,0)
            sea.lineTo(x + rand(i+5)*65,0)
            sea.lineTo(x - h*.48 + 100,h)
            sea.lineTo(x - h*.48,h)
            sea.fill()
        }

        // Three currents use different speeds, distances and glyph sizes.
        for (let layer = 0; layer < 3; layer++) {
            sea.font = (8 + layer * 2) + 'px Consolas, monospace'
            sea.fillStyle = ['#2371cc','#42a9ff','#9deaff'][layer]
            for (let i = 0; i < min(240,w*h/6200); i++) {
                const k = i + layer * 487
                const x = w * rand(k) + 13 * sin(clock * .36 + k)
                const py = wrap(rand(k + 59) * (h + 50) - y * [.16,.42,1.18][layer]
                    - clock * (4 + layer * 5), h + 50) - 25
                sea.globalAlpha = (.13 + rand(k+3) * .35) * (abs(x/w - .46) < .09 || x/w < .17 ? 1 : .42)
                sea.fillText(i % 13 ? particles[k % particles.length] : code.slice(k%65,k%65+11), x, py)
            }
        }
        // Surface schools give way to individual deep-water animals.
        sea.font = '12px monospace'
        for (let i = 0; i < 14 && meters < 640; i++) {
            const x = wrap(clock * 16 + rand(i) * 280 + w * .6 + y * .12, w + 250) - 100
            const py = wrap(h * .65 + rand(i + 21)*110 - y * .24 + 12 * sin(i + clock), h + 190) - 65
            sea.globalAlpha = (.16 + rand(i) * .19) * clamp((640 - meters) / 260)
            sea.fillText('><(o)>', x, py)
        }
        wildlife(meters, clock, homeX, w, h, compact.matches)
        if (progress > .86) {
            sea.font = 'bold 12px monospace'
            sea.fillStyle = '#187bc2'
            for (let i = 0; i < 24; i++) {
                const x = w * rand(i)
                const bottom = h + (1 - progress) * 1700
                sea.globalAlpha = .11 + .24 * rand(i+19)
                for (let j = 0; j < 24 * rand(i + 8); j++) {
                    const offset = j * 1.6 * sin(j*.22 + i + clock * .6)
                    sea.fillText(j % 3 ? '{|}' : '<||>', x + offset, bottom - j*9)
                }
            }
        }
    }

    function render(now) {
        frame = 0
        let crossing
        if (travel) {
            const p = clamp((now - travel.start) / travel.duration)
            const ease = accelerate(p)
            // A long jump via the year menu is one continuous swim.
            if (abs(travel.distance) > h * 1.25) crossing = ease
            scrollTo({ top: travel.from + travel.distance * ease, behavior: 'instant' })
            if (p === 1) travel = null
        }
        const dt = previous ? min(.06, (now - previous) / 1000) : 0
        previous = now
        const y = max(0, scrollY)
        const dy = y - lastY
        lastY = y
        if (!paused) clock += dt
        const target = Math.tanh(dy / max(1,dt * h * .83))
        speed = paused ? 0 : speed + (target - speed) * (1 - Math.exp(-dt * 9))
        const submerged = y > surface * .45
        if (submerged !== below) {
            below = submerged
            document.body.classList.toggle('submerged', below)
        }
        let index = 0
        while (index + 1 < stops.length && y >= stops[index+1]) index++
        const phase = clamp((y - stops[index]) / max(1, (stops[index+1] || limit) - stops[index]))
        const meters = round(min(chapters.length, index + phase) * 100)
        const reading = meters ? meters + ' m' : ''
        if (depth.textContent !== reading) depth.textContent = reading
        if (y + h > surface && (dy || paused || now - lastSea > 32)) {
            drawWater(y, clamp(y / limit), meters)
            lastSea = now
        }

        // Every leg starts and ends on the fishing line, including extra stops
        // within a long section. The heading anticipates each change of tack.
        const page = max(0, pages.findLastIndex(stop => stop <= y))
        const next = pages[page + 1] ?? limit
        const fraction = clamp((y - pages[page]) / max(1, next - pages[page]))
        const leg = crossing ?? fraction
        const sweep = sin(PI * leg)
        const arc = cos(leg * PI * 2)
        const swim = abs(speed)
        const amplitude = compact.matches ? min(30, w * .047) : min(62, w * .032)
        const curve = amplitude * sin(leg * PI * 2) * swim
        // A short landscape viewport may show only the sky at first.
        const offsetY = max(0, (surface - h) * .85 - y)
        const dx = pointer ? pointer.x - homeX : 0
        const look = pointer ? pointer.y - homeY - offsetY : 0
        const range = Math.hypot(dx, look)
        const interest = paused ? 0 : clamp(1 - range / 235) * (1 - swim) / max(range, 38)
        const follow = paused ? 1 : 1 - Math.exp(-dt * 8)
        gazeX += (dx * interest - gazeX) * follow
        gazeY += (look * interest - gazeY) * follow
        const salute = clamp((clock - greeting) / .88)
        const leap = sin(salute * PI) ** 2
        tailPhase += paused ? 0 : dt * (5.4 + 9 * swim + 7 * leap)
        const x = curve + 5 * sin(clock * 1.45) + gazeX * (compact.matches ? 6 : 21)
        const bob = offsetY + 5 * sin(clock * 2.2) + speed * min(h * .065,64) * sweep
            + gazeY * 22 - leap * min(h * .077, 66)
        guide.style.transform = 'translate3d(' + x + 'px,' + bob + 'px,0)'
        // Parallax belongs to the incoming column only, never to a settled one.
        const incoming = !paused && fraction > .002 && fraction < .998 && next === stops[index + 1]
            ? chapters[index] : null
        if (drifting !== incoming) {
            drifting?.style.removeProperty('--drift')
            drifting = incoming
        }
        if (drifting && dy) drifting.style.setProperty('--drift', -min(34,h * .043) * sin(PI * fraction) + 'px')
        drawFish(clock, speed, arc, salute)
        if (!paused) request()
    }
    function request() {
        if (!frame && !document.hidden) frame = requestAnimationFrame(render)
    }
    function pause(state) {
        interrupt()
        paused = state
        playFish.disabled = state
        greeting = -10
        previous = 0
        request()
    }
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', measure)
    document.addEventListener('visibilitychange', request)
    const observer = new ResizeObserver(measure)
    for (const element of [document.querySelector('#top'), ...chapters]) observer.observe(element)
    measure()
    return { pause }
})()
