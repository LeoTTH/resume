// The ocean is a self-contained Canvas 2D scene. No source text is executed.
;(() => {
    const canvas = document.querySelector('#ocean')
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return
    const controls = document.querySelector('.sea-tools')
    const buttons = [...controls.querySelectorAll('[aria-pressed]')]
    const play = controls.querySelector('.playback')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const narrow = matchMedia('(max-width: 720px), (max-aspect-ratio: 9/10)')
    const { sin, cos, sqrt, abs, min, max, floor, round, PI } = Math
    const clamp = v => min(1, max(0, v))
    const wrap = (v, n) => ((v % n) + n) % n
    const mix = (a, b, t) => a + (b - a) * t
    const bell = v => Math.exp(-v * v)
    const random = n => wrap(sin(n * 125.87 + 1.7) * 43758.545, 1)

    const code = [
        'const tide = await sea.read(); for (const wave of tide) sail(wave);',
        'type Wind = { x: number; y: number }; const gust: Wind = sample(t);',
        'def drift(x, time): return x + math.sin(time) * speed',
        'std::vector<float> swell; for (auto& w : swell) w += wind * dt;',
        'let horizon = sky.map(pixel => pixel.light * sun); requestAnimationFrame(draw);',
        'interface Boat { heading: number; sail(): void } const port = new Map<string, Boat>();',
        'for star in sky: light += star.glow(t) if night else 0',
        'double phi = std::atan2(y, x); boat.turn(phi); if (rain) reef();',
        'async function* voyage() { while (true) yield await current.next(); }',
        'const sea: ReadonlyArray<number> = waves.filter(w => w > 0);',
        'waves = [sin(x / 8 + t) for x in range(width)]   # open water',
        'constexpr auto pi = 3.14159; float y = std::sin(t * pi) * height;'
    ].join('  ')

    // Copy horizontal runs from a pre-rendered strip instead of shaping thousands
    // of glyphs per frame. All silhouettes and highlights use the same alphabet.
    const colors = [
        '#0e2b55','#123e79','#1554a2','#156bd6','#2088ff','#40adff','#7ccfff','#c8eeff',
        '#ad5810','#f08c0c','#ffb609','#ffdb27','#ffec75','#fff8bd','#ffffee','#7299ba'
    ]
    function typeset(size) {
        const strip = document.createElement('canvas')
        const pen = strip.getContext('2d')
        const font = 'bold ' + round(size * dpr) + 'px Consolas, "Liberation Mono", monospace'
        pen.font = font
        const cell = pen.measureText('0').width
        const height = Math.ceil(size * 1.18 * dpr)
        strip.width = min(8192, Math.ceil(code.length * cell))
        strip.height = height * colors.length
        pen.font = font
        pen.textBaseline = 'middle'
        colors.forEach((color, i) => {
            pen.fillStyle = color
            pen.shadowColor = color + (i < 5 ? '55' : 'aa')
            pen.shadowBlur = 2.5 * dpr
            pen.fillText(code, 0, (i + .5) * height)
        })
        return { strip, cell, height, step: round(size * .94 * dpr) / dpr }
    }

    // x and y refer to the left edge and the vertical centre of a run.
    function row(x, y, length, tone, seed, opacity = 1, font = normal) {
        if (length < 1 || opacity < .015 || x > width || x + length < 0) return
        const { strip, height: line, cell } = font
        const sx = round(wrap(seed, floor(strip.width / cell) - 1) * cell)
        const dx = round(x * dpr), dy = round(y * dpr - line / 2)
        const pixels = round(length * dpr)
        ctx.globalAlpha = clamp(opacity)
        let start = sx
        for (let offset = 0; offset < pixels;) {
            const count = min(pixels - offset, strip.width - start)
            // Split the existing run at the cursor. Each pixel is drawn once,
            // retaining the opacity of distant clouds and the open sky.
            if (cursor.strength > 0 && abs(y - cursor.y) < cursor.radius) {
                const half = sqrt(cursor.radius ** 2 - (y - cursor.y) ** 2)
                const from = max(0, round((cursor.x - half) * dpr) - dx - offset)
                const to = min(count, round((cursor.x + half) * dpr) - dx - offset)
                if (to > from) {
                    const inverse = tone >= 8 ? 6 : tone > 4 ? 10 : 12
                    if (from > 0) ctx.drawImage(strip, start, tone * line, from, line,
                        dx + offset, dy, from, line)
                    ctx.drawImage(strip, start + from, inverse * line, to - from, line,
                        dx + offset + from, dy, to - from, line)
                    if (to < count) ctx.drawImage(strip, start + to, tone * line, count - to, line,
                        dx + offset + to, dy, count - to, line)
                    offset += count
                    start = 0
                    continue
                }
            }
            ctx.drawImage(strip, start, tone * line, count, line,
                dx + offset, dy, count, line)
            offset += count
            start = 0
        }
    }

    // Scene presets share continuous physical parameters, including through
    // a manual change mid-transition.
    const scenes = [
        { wind: .07, rain: 0, storm: 0, dusk: 0, night: 0 },
        { wind: .67, rain: 0, storm: 0, dusk: 0, night: 0 },
        { wind: .41, rain: .64, storm: 0, dusk: 0, night: 0 },
        { wind: 1, rain: 1, storm: 1, dusk: 0, night: 0 },
        { wind: .18, rain: 0, storm: 0, dusk: 1, night: 0 },
        { wind: .03, rain: 0, storm: 0, dusk: 0, night: 1 }
    ]
    const weather = { ...scenes[0] }
    const durations = [26, 15, 13, 12, 18, 22]
    let scene = 0, elapsed = 0, time = 0, flow = 0, flash = 0, sunrise = false
    let dpr, width, height, normal, fine, mobile, horizon, unit, shipX, shipY, slope
    let paused = reduced.matches, visible = true, last = 0, frame = 0
    const cursor = { x: -1000, y: -1000, strength: 0, radius: 0, over: false }
    const ripples = []
    let kick = 0, drag = 0, dragOffset = 0, dragging = false

    function light(x, y, radius, rgb, strength) {
        x *= dpr
        y *= dpr
        radius *= dpr
        const halo = ctx.createRadialGradient(x, y, 0, x, y, radius)
        halo.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')')
        halo.addColorStop(1, 'rgba(' + rgb + ',0)')
        ctx.globalAlpha = 1
        ctx.fillStyle = halo
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }

    function sky() {
        const { night, rain, dusk, wind } = weather
        const blue = 1 - .74 * night - .35 * rain
        // Cover the entire backing bitmap on every frame, including fractional display scales.
        const backdrop = ctx.createLinearGradient(0, 0, 0, canvas.height)
        backdrop.addColorStop(0, '#040910')
        backdrop.addColorStop(.67, '#061021')
        backdrop.addColorStop(1, '#02060e')
        ctx.globalAlpha = 1
        ctx.fillStyle = backdrop
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        light(width * .77, horizon, unit * 1.35, '10,83,177', .43 * blue + flash * .44)
        if (dusk) light(width * .81, horizon, unit, '250,112,14', dusk * .49)

        // Scattered operators and fragments drift at different depths.
        for (let i = 0; i < width * horizon / 2250; i++) {
            const z = random(i + 3)
            const x = wrap(width * random(i) - flow * (1 + z * 4), width)
            const y = random(i + 7) * horizon
            const far = !mobile && x < width * .48 || mobile && y < horizon * .5
            const a = (.55 + .35 * sin(time * z + i)) * (1 - rain * .8) * (far ? .38 : 1)
            if (i % 5 === 0) {
                row(x, y, 20 + 66 * z, 2, i * 39, a * .31, fine)
            } else {
                ctx.font = 'bold ' + round((7 + z * 6) * dpr) + 'px Consolas, monospace'
                ctx.fillStyle = colors[i % 8 ? 5 : 12]
                ctx.globalAlpha = clamp(a * (.35 + z * .56 + night))
                ctx.fillText(['+', '*', '.', '.', ';', '<', '>', '.', '{}'][i % 9], x * dpr, y * dpr)
            }
        }

        // After moonlight the next sunny scene starts low on the horizon.
        const dawn = sunrise ? clamp(1 - elapsed / 7) : 0
        const low = max(dusk, dawn)
        if (dawn) light(width * .88, horizon, unit, '254,171,45', dawn * .34)
        const r = unit * (mobile ? .114 : .139)
        const x = width * mix(mobile ? .81 : .864, mobile ? .899 : .925, low)
            + sin(time * .11) * r * .21
        const y = horizon - unit * mix(.72, .246, low) - r * .25 * sin(.13 * time)
        const glow = (1 - rain) * (1 - wind * .5)
        light(x, y, r * 2.6, night > .5 ? '77,166,255' : '255,187,26', .17 * glow)
        for (let j = -floor(r / fine.step); j <= r / fine.step; j++) {
            const v = j * fine.step / r
            const w = sqrt(1 - v * v)
            const cut = .5 - sqrt(max(0, .84 - (v + .31) ** 2))
            const end = mix(w, min(w, cut), night)
            row(x - r * w, y + v * r, r * (w + end),
                night > .5 ? 7 : v > .35 ? 10 : v > -.3 ? 11 : 12,
                j * 39 + floor(time * .7), glow, fine)
        }
    }

    // A rolling bank of lobes with wind-sheared bases. The lit upper rims
    // and the darker trailing rows are cut from independent lines of code.
    function cloud(cx, base, span, opacity, seed) {
        const { wind, rain, dusk } = weather
        const step = fine.step
        const tall = span * (.23 + rain * .08)
        for (let j = 0; j < tall / step; j++) {
            const v = j * step / tall
            const y = base - j * step
            const left = cx - span * .5 - v * wind * span * .2
            let start = 0, previous = -1
            const piece = span / 44
            for (let k = 0; k <= 44; k++) {
                const u = k / 44
                const top = .31 * bell((u - .19) * 8) + .87 * bell((u - .44) * 6)
                    + .59 * bell((u - .66) * 8) + .24 * bell((u - .84) * 10)
                    + .046 * sin(k + time * .55 + seed)
                const tone = k === 44 || top < v + .04 ? -1 :
                    top - v < .14 ? (dusk > .55 ? 9 : 5) : v > .36 ? 3 : 2
                if (tone === previous) continue
                if (previous >= 0) {
                    const jitter = sin(j * 17 + time * .4) * .024 * span
                    row(left + start * piece + jitter, y, (k - start) * piece, previous,
                        seed + 33 * j + start * 2, opacity * (.62 + v * .8 + flash), fine)
                }
                start = k
                previous = tone
            }
        }
    }

    function clouds() {
        const { wind, rain, night } = weather
        const fade = 1 - night * .74
        const shift = sin(flow * .17) * .07 * width
        cloud(width * .99 - shift, horizon - unit * .36, unit * .95, .95 * fade, 22)
        cloud(width * .513 - shift * .56, horizon - unit * .52, unit * .62, .86 * fade, 154)
        cloud(width * .475 - shift, horizon - unit * .11, unit * .75, fade * .65, 90)
        cloud(width * .02 - shift * .4, horizon - unit * .02, unit * 1.1, fade * .47, 314)
        if (wind > .1) {
            for (let i = 0; i < 4; i++) {
                const x = wrap(width * i / 2.7 - flow * 28, width * 1.42) - width * .21
                cloud(x, horizon - unit * (.75 + .16 * sin(i)), unit * 1.3,
                    (wind - .1) * (x < width * .43 ? .28 : .9), i * 127)
            }
        }
    }

    function swell(x, layer) {
        const u = x / unit
        const phase = flow * (.86 + .04 * layer) + layer * 8.63
        const wave = sin(5.65 * u + phase + .65 * sin(4 * u - phase * .4))
            + .37 * sin(12 * u + phase * 1.23) + .14 * cos(24 * u + phase * .87)
        return wave * (.006 + layer ** 1.42 * .0124) * min(unit, (height - horizon) * 1.06) * (1 + weather.wind)
    }

    function disturbance(x, y) {
        let lift = 0
        const dx = x - cursor.x
        if (abs(dx) < 150 && cursor.strength) {
            lift += cursor.strength * bell(dx / 74) * bell((y - cursor.y) / 75)
                * (12 + 7 * sin(abs(dx) * .08 - time * 6))
        }
        for (const ring of ripples) {
            const age = time - ring.start
            const r = Math.hypot(x - ring.x, (y - ring.y) * 2) - age * 148
            lift += bell(r / 35) * cos(r * .09) * (2 - age) * 11
        }
        return lift
    }

    // Sample each wave front only once per text column. Nearer waves have
    // taller crests and wider gaps to give the water a receding perspective.
    function water() {
        const depth = height - horizon
        const dx = fine.cell / dpr
        const count = Math.ceil(width / dx) + 1
        const fronts = [0, .086, .237, .46, .73, 1.07].map((level, i) => {
            const line = new Float32Array(count)
            for (let k = 0; k < count; k++) {
                const x = k * dx
                const y = horizon + depth * level + swell(x, i)
                line[k] = y - disturbance(x, y)
            }
            return line
        })
        let n = 0
        for (let y = horizon - .22 * unit; y < height + 8; n++) {
            const v = (y - horizon) / depth
            const font = v > .2 ? normal : fine
            const step = font.step
            const slide = flow * (14 + 21 * v + 5 * sin(n)) + n * 41
            const shift = wrap(slide, dx)
            const seed = n * 53 + floor(slide * dpr / font.cell)
            const fade = (1 - .29 * weather.night) * (1 - .8 * clamp((v - .68) * 3))
            const reflection = shipX + sin(n * 47 + flow * 2) * unit * (.04 + .09 * v)
            let prev = -1, start = 0
            for (let k = 0; k <= count; k++) {
                let level = fronts.length - 1
                while (level >= 0 && y < fronts[level][k]) level--
                let tone = -1
                if (level >= 0 && k < count) {
                    const x = k * dx
                    const down = (y - fronts[level][k]) / step
                    const shine = sin(x * .031 + n * 3 + flow) + .6 * cos(x * .11 + n * 142 + flow * 2)
                    const crest = 1.24 + .38 * sin(x * .024 + level * 12 + flow)
                    if (down < crest) tone = level < 2 ? 5 : shine > .8 ? 7 : 6
                    else if (down < crest + 1.04) tone = level < 2 ? 3 : 5
                    else if (down < crest + 2.2) tone = 3
                    else if (down < crest + 3.3) tone = 1
                    else if (shine > .8) tone = 0
                    // A dark trough cuts each ridge out of the wave behind it.
                    if (level < fronts.length - 1 && fronts[level + 1][k] - y < step * 1.35) tone = -1
                    const edge = abs(x - shipX) / unit + max(0, (y - shipY) / unit + .08) * 1.35
                    if (y < shipY + unit * .056 && edge < .57) tone = -1
                    if (y > shipY + unit * .082 && abs(x - reflection) < unit * (.26 - v * .19)
                        && shine > -.45 + v * .8) tone = shine > .94 ? 11 : shine > .42 ? 10 : 8
                }
                if (tone === prev) continue
                if (prev >= 0) {
                    row(start * dx - shift, y, dx * (k - start), prev,
                        seed + round(start * dx * dpr / font.cell), fade, font)
                }
                start = k
                prev = tone
            }
            y += step
        }
    }

    function boat() {
        const { wind, storm } = weather
        const top = shipY - unit
        const windup = sin(flow * 3.5) * (.012 + wind * .022)
        // Heel by shifting each horizontal row, keeping the type upright.
        function plank(x, y, w, tone, seed, font = normal, alpha = 1) {
            const heel = (y - 1) * slope
            row(shipX + (x + heel) * unit, top + y * unit, w * unit,
                tone, seed, alpha, font)
        }
        const pitch = normal.step / unit, small = fine.step / unit
        const mast = -.018
        const reef = storm * .19
        for (let i = 0; i * small < .91; i++) {
            const y = i * small
            plank(mast - .01, y, .020, 12, [1, 23, 40, 2, 46, 29, 8][i % 7], fine)
            if (y < .103) {
                const f = y / .103
                plank(mast - .18 + f * .17 + windup, y, .17 * (1 - f) - windup, 11, i * 41, fine)
            }
            if (y > .12 && y < .884 && storm > .12) {
                const v = (y - .12) / .764
                plank(mast + .48 * v, y, .012, 13, i * 17, fine, .7 * storm)
                plank(mast - .46 * v, y, .01, 12, i * 23, fine, .55 * storm)
            }
        }
        // A curved mainsail and a separate jib. The cloth fills with wind,
        // folds around the mast, and reefs as the squall builds.
        for (let i = 0; i * pitch < .86; i++) {
            const y = .105 + reef + i * pitch
            const v = (y - .105 - reef) / (.816 - .105 - reef)
            if (v <= 1) {
                const belly = sin(v * PI)
                const left = mast - .036 - .41 * v - belly * (.102 + wind * .046 + windup)
                    + .128 * v ** 3
                const right = mast - .042 - belly * .075
                const w = right - left
                const fold = w * (.17 + .09 * belly)
                plank(left, y, fold, v > .78 ? 10 : 11, 35 * i)
                plank(left + fold, y, w - fold, v > .93 ? 10 : i % 6 === 1 ? 12 : 11, 35 * i + round(fold * unit * dpr / normal.cell))
            }
            const u = (y - .168 - reef) / (.802 - .168 - reef)
            if (u > 0 && u <= 1) {
                const left = mast + .032 + sin(u * PI) * (.034 + windup)
                const right = mast + .402 * u + .026 + sin(u * PI) * .093
                const w = right - left
                plank(left, y, w * .78, u > .89 ? 11 : 13, i * 42)
                plank(left + w * .78, y, w * .22, 11, i * 42 + round(w * .78 * unit * dpr / normal.cell))
            }
        }
        // Boom, cabin, deck and the tapered, upturned bow.
        plank(-.36, .84, .37, 12, 45, fine)
        plank(-.19, .87, .24, 13, 98, fine)
        plank(-.22, .87 + small, .32, 10, 13, fine)
        for (let i = 0; i < .143 / small; i++) {
            const v = i * small / .143
            const x = -.472 + .09 * v + .075 * v * v
            const right = .53 - .174 * v - .05 * v * v
            const y = .914 + i * small
            const tone = i === 0 ? 13 : v > .75 ? 9 : v > .5 ? 10 : 11
            if (i === 2) {
                for (let j = 0; j < 8; j++) plank(-.36 + j * .1, y, .055, 12, j * 31, fine)
            } else plank(x, y, right - x, tone, i * 53, fine)
        }
        plank(.4, .914 - small, .155, 12, 92, fine)
        plank(.485, .914 - 2 * small, .096, 12, 123, fine)
        // Breaking water and a short wake to port.
        for (let i = 0; i < 19; i++) {
            const p = wrap(time * (.74 + wind) + random(i), 1)
            const side = i % 3 ? -1 : 1
            const x = side * (.32 + p * (.21 + random(i + 1) * .35))
            const y = 1.076 - sin(p * PI) * (.034 + .11 * wind) * random(i + 12) + random(i + 19) * .05
            plank(x, y, random(i + 5) * .106, i % 4 ? 6 : 14, i * 11, fine, 1 - p)
        }
    }

    // The angler sits on the stern. The reel moves with the hull, while the
    // float follows the same swell as the water immediately beneath it.
    function fishing() {
        const scale = unit / 95
        const hip = shipX - unit * (.451 + slope * .09)
        const seat = shipY - .089 * unit
        const lean = sin(flow * 1.6) * .8 + slope * 5
        const floatX = width * (mobile ? .11 : .46)
        const floatY = horizon + .132 * unit + swell(floatX, 2) * .5
        const handX = hip - (8.6 + lean) * scale
        const handY = seat - (7 + lean) * scale
        const tipX = floatX + scale * (1.6 + 1.2 * sin(flow * 1.8))
        const tipY = handY - scale * (15 + 2 * sin(flow * 1.8))
        ctx.save()
        ctx.scale(dpr, dpr)
        ctx.globalAlpha = 1
        ctx.textBaseline = 'middle'
        ctx.font = 'bold ' + max(4, scale * 1.8) + 'px Consolas, monospace'
        ctx.shadowColor = '#030b18'
        ctx.shadowBlur = 2 * dpr
        const figure = [
            '    ====', '   [0xFF]', '=========>', '   {::}', '   <01>',
            '    fn()', '   const', '   let v=', '  /x+=1;', '     t++', '    {1;}', '    1011',
            ' return;', 'if(true)', ' ||', ' ||', ' ||', '<__]'
        ]
        figure.forEach((line, i) => {
            const x = hip - scale * (7 + lean * max(0, 1 - i / 12))
            ctx.fillStyle = colors[i < 3 ? 11 : i < 6 ? 13 : i < 12 ? 7 : 12]
            ctx.fillText(line, x, seat + (i - 13) * 1.46 * scale)
        })
        ctx.fillStyle = colors[14]
        ctx.fillText('==()==', handX, handY)
        ctx.fillText('=>', handX + 4 * scale, handY - scale)
        // Tightly spaced operators trace a bending rod and a much finer line.
        ctx.font = 'bold ' + max(5, scale * 1.65) + 'px monospace'
        for (let i = 0; i <= 44; i++) {
            const t = i / 44
            ctx.fillStyle = colors[i < 34 ? 12 : 14]
            ctx.fillText(i % 3 ? '-' : '=', mix(handX, tipX, t), mix(handY, tipY, t) - 4 * scale * sin(t * PI))
        }
        ctx.fillStyle = colors[7]
        const segments = Math.ceil((floatY - tipY) / max(3, scale))
        for (let i = 0; i <= segments; i++) {
            const t = i / segments
            ctx.fillText('|', mix(tipX, floatX, t) - scale * sin(t * PI) * (1 + 4 * weather.wind), mix(tipY, floatY, t))
        }
        for (let ring = 0; ring < 3; ring++) {
            const p = wrap(time * .58 + ring / 3, 1)
            const r = (2 + 13 * p) * scale
            ctx.globalAlpha = (1 - p) ** .48
            ctx.fillStyle = colors[ring === 1 ? 12 : 7]
            for (let j = 0; j < 42; j++) {
                const a = 2 * PI * j / 42
                ctx.fillText('-', floatX + r * cos(a), floatY + .19 * r * sin(a))
            }
        }
        ctx.globalAlpha = 1
        ctx.fillStyle = colors[11]
        ctx.font = 'bold ' + max(10, 3.4 * scale) + 'px monospace'
        ctx.fillText('0', floatX - scale, floatY - scale)
        ctx.restore()
    }

    function wildlife() {
        const { rain, wind } = weather
        const reach = unit * .35
        for (let i = 0; i < 3; i++) {
            const x = width * (mobile ? .119 : .52) + unit * (i * .104 + sin(flow * .33 + i) * .053)
            let y = horizon - unit * (.79 + .143 * sin(i * 42) + .05 * sin(time * .9 + i) - wind * .14)
            y -= cursor.strength * reach * .45 * bell(Math.hypot(x - cursor.x, y - cursor.y) / reach)
            const size = unit * (.031 + .025 * random(i))
            const flap = (.79 + sin(flow * 3.6 + i) * .43)
            ctx.globalAlpha = (.83 + random(i) * .17) * (1 - rain * .68)
            ctx.fillStyle = colors[14]
            ctx.font = 'bold ' + round(size * .55 * dpr) + 'px Consolas, monospace'
            for (let j = -4; j <= 4; j++) {
                const t = abs(j) * .25
                const wingY = y - size * flap * (1 - (1 - t * 1.32) ** 2) * .77
                ctx.fillText(['v', j < 0 ? '\\' : '/', '=', '-', '.'][abs(j)],
                    round((x + j * size * .27) * dpr), round(wingY * dpr))
            }
        }
        // Little schools of operator fish dart away from the pointer.
        const fish = ['   ___', '><(o_°>', '   ‾‾']
        for (let i = 0; i < 4; i++) {
            const x = wrap(random(i + 26) * width + flow * (20 + i * 3), width + 140) - 70
            let y = horizon + (height - horizon) * (.44 + .32 * random(i)) + 8 * sin(i + flow * 2)
            y += reach * .44 * cursor.strength * bell(Math.hypot(cursor.x - x, cursor.y - y) / reach)
            const size = normal.step * (1 + random(i) * .32)
            ctx.font = 'bold ' + round(size * dpr) + 'px Consolas, monospace'
            ctx.fillStyle = colors[7]
            ctx.globalAlpha = .82
            ctx.shadowColor = '#010813'
            ctx.shadowBlur = 3 * dpr
            fish.forEach((segment, j) => {
                const baseline = y + j * size * .69
                ctx.fillText(segment, x * dpr, baseline * dpr)
            })
            ctx.shadowBlur = 0
        }
    }

    function squall() {
        const { rain, wind, storm } = weather
        if (storm && flash > .02) {
            let x = width * (.73 + .19 * sin(floor(elapsed / 4.6) + 1))
            for (let y = horizon - unit * .82, j = 0; y < horizon; y += fine.step, j++) {
                x += (random(j) - .51) * 20 + (j % 13 < 9 ? -4 : 8)
                row(x - 7, y, 23, 5, j * 13, flash * .72, fine)
                row(x, y, 10, 14, j * 22, flash, fine)
            }
        }
        if (!rain) return
        for (let i = 0; i < width * height / 2200; i++) {
            const p = wrap(time * (.84 + random(i + 42) * .87) + random(i), 1)
            const y = p * (horizon + random(i + 5) * (height - horizon))
            const x = wrap(random(i + 8) * width - y * wind * .52, width)
            row(x, y, 6 + 8 * random(i + 13), p > .96 ? 7 : 6, i * 47, rain * .72, fine)
            if (i % 3 === 0) row(x + 4 * wind, y - 8, 6, 5, i * 47 - 1, rain * .61, fine)
        }
    }

    function render() {
        cursor.radius = min(unit * .19, 80) * sqrt(cursor.strength)
        const { wind, storm } = weather
        flash = paused ? 0 : storm * Math.exp(-wrap(elapsed - 1.6, 4.6) * 3.2)
        shipX = width * (mobile ? .575 : .72) + drag + unit * .026 * sin(flow * .73)
        const near = bell(Math.hypot(cursor.x - shipX, cursor.y - horizon + unit * .25) / (unit * .57)) * cursor.strength
        shipY = horizon + unit * .103 + swell(shipX, 2) * .82 - (kick + near) * unit * .048
        slope = .015 + wind * .124 + (.033 + .076 * wind) * sin(flow * 1.9)
            + (cursor.x - shipX) / unit * near * .2 + kick * .08
        sky()
        clouds()
        water()
        wildlife()
        boat()
        fishing()
        squall()
        ctx.globalAlpha = 1
    }

    function schedule() {
        if (!frame && visible && !document.hidden && !paused) frame = requestAnimationFrame(tick)
    }

    function tick(now) {
        frame = 0
        if (paused || !visible || document.hidden) return
        // Limit work on high-refresh displays while preserving elapsed time.
        if (last && now - last < 1000 / 60 - 1) {
            schedule()
            return
        }
        const dt = last ? min(.1, (now - last) / 1000) : 0
        last = now
        time += dt
        elapsed += dt
        if (elapsed >= durations[scene]) select((scene + 1) % scenes.length)
        for (const key in weather) weather[key] = mix(weather[key], scenes[scene][key], 1 - Math.exp(-dt * 2))
        flow += dt * (.59 + weather.wind * 1.52)
        cursor.strength = mix(cursor.strength, Number(cursor.over), 1 - Math.exp(-dt * 11))
        if (cursor.strength < .005) cursor.strength = 0
        kick *= Math.exp(-dt * 3)
        if (!dragging) drag *= Math.exp(-dt * 1.4)
        while (ripples.length && time - ripples[0].start > 2) ripples.shift()
        render()
        schedule()
    }

    function select(index) {
        sunrise = scene === 5 && index === 0 && !paused
        scene = index
        elapsed = 0
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === scene)))
        if (paused) {
            Object.assign(weather, scenes[scene])
            render()
        }
    }
    function playback(stop) {
        paused = stop
        canvas.parentElement.classList.toggle('paused', paused)
        dive.pause(paused)
        last = 0
        play.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation')
        play.querySelector('path').setAttribute('d', paused ? 'M7 5v14l11-7Z' : 'M8 6v12M16 6v12')
        if (paused) {
            cursor.strength = 0
            dragging = false
            render()
        } else schedule()
    }
    function resize() {
        width = Math.max(1, canvas.clientWidth)
        height = Math.max(1, canvas.clientHeight)
        mobile = narrow.matches
        drag = 0
        dpr = min(2, window.devicePixelRatio || 1, sqrt(4400000 / (width * height)))
        canvas.width = round(width * dpr)
        canvas.height = round(height * dpr)
        horizon = height * (mobile ? .694 : .623)
        unit = mobile ? min(width * .61, (horizon - canvas.parentElement.querySelector('.intro').offsetHeight - 12) * 1.03)
            : min(width * .303, height * .555)
        unit = max(145, unit)
        const size = max(9, min(15, unit / 39))
        fine = typeset(size * .83)
        normal = typeset(size)
        render()
    }

    function point(event) {
        const box = canvas.getBoundingClientRect()
        cursor.x = event.clientX - box.left
        cursor.y = event.clientY - box.top
        cursor.over = true
        const onBoat = abs(cursor.x - shipX) < .5 * unit && abs(cursor.y - shipY + unit * .43) < .58 * unit
        canvas.style.cursor = paused ? 'default' : dragging ? 'grabbing' : onBoat ? 'grab' : 'crosshair'
        if (dragging) {
            const target = cursor.x - dragOffset - width * (mobile ? .575 : .72)
            drag = max(-unit * (mobile ? .06 : .15), min(unit * (mobile ? .07 : .18), target))
        }
        return onBoat
    }
    canvas.addEventListener('pointermove', point)
    canvas.addEventListener('pointerdown', event => {
        if (paused) return
        const onBoat = point(event)
        cursor.strength = 1
        if (cursor.y > horizon - 40) {
            if (ripples.length >= 4) ripples.shift()
            ripples.push({ x: cursor.x, y: cursor.y, start: time })
        }
        if (onBoat) {
            kick = 1
            dragging = true
            dragOffset = cursor.x - shipX
            canvas.setPointerCapture(event.pointerId)
        }
    })
    canvas.addEventListener('lostpointercapture', () => { dragging = false })
    canvas.addEventListener('pointerleave', () => { cursor.over = false })
    canvas.addEventListener('pointercancel', () => { cursor.over = false })
    buttons.forEach((button, index) => button.addEventListener('click', () => select(index)))
    play.addEventListener('click', () => playback(!paused))
    reduced.addEventListener('change', () => playback(reduced.matches))
    document.addEventListener('visibilitychange', () => { last = 0; schedule() })
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        last = 0
        schedule()
    }).observe(canvas)
    canvas.hidden = controls.hidden = false
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    observer.observe(canvas.parentElement.querySelector('.intro'))
    playback(paused)
})()
