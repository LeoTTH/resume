// The shapes use a repeating texture of real, horizontal code. Reuse the
// same small tiles as the fins and tentacles move from frame to frame.
function createWildlife(ctx, source) {
    const { sin, cos, PI, min, abs } = Math
    function ink(color) {
        const tile = document.createElement('canvas')
        tile.width = 216
        tile.height = 112
        const pen = tile.getContext('2d')
        pen.font = 'bold 10px Consolas, monospace'
        pen.fillStyle = color
        for (let i = 0; i < 14; i++) {
            const start = (i * 43) % source.length
            pen.fillText((source + source).slice(start, start + 40), 0, 8 * i + 7, tile.width)
        }
        return ctx.createPattern(tile, 'repeat')
    }

    const cyan = ink('#65eaff'), teal = ink('#25beab'), mint = ink('#91ffd5')
    const indigo = ink('#648aff'), blue = ink('#2581d1'), lilac = ink('#b599ff')
    const coral = ink('#ff807a'), rose = ink('#db69b3'), ice = ink('#dbfcff')

    function paint(color, path, width = 0, side = 1) {
        // Mirror only the silhouette so the code still reads left to right.
        const shape = new Path2D()
        shape.addPath(new Path2D(path), { a: side })
        if (width) {
            ctx.lineWidth = width
            ctx.strokeStyle = color
            ctx.stroke(shape)
        } else {
            ctx.fillStyle = color
            ctx.fill(shape)
        }
    }

    function glyph(text, x, y, size, color) {
        ctx.font = 'bold ' + size + 'px monospace'
        ctx.fillStyle = color
        ctx.fillText(text, x, y)
    }

    function eye(x, y, size = 21) {
        glyph('●', x, y, size, '#e4ffff')
        glyph('●', x + 1, y, size * .58, '#001125')
    }

    function turtle(t) {
        const stroke = sin(t * 1.7)
        paint(teal, 'M-54 2 Q-90 5 -92 26 Q-85 31 -45 19Z')
        paint(teal, 'M13 4 Q52 -35 43 ' + (-66 + stroke * 12) + ' Q22 -68 -4 -14Z')
        paint(mint, 'M23 1 Q52 -5 54 -14 C63 -37 93 -26 94 -10 Q94 2 74 3 L46 17 L8 21Z')
        eye(77, -16, 16)
        paint(teal, 'M-71 9 Q-55 -45 -7 -42 Q33 -41 47 6 Q17 32 -71 9')
        paint(mint, 'M-69 8 Q-20 16 46 5 Q29 36 -69 13Z')
        paint(mint, 'M-62 -8 L-40 -6 L-29 -24 L-35 -35 M-40 -6 L-37 9 M-29 -24 L-2 -22 L8 -5 L1 9 M-2 -22 L5 -39 M8 -5 L29 -9 L31 -22 M29 -9 L41 6', 3)
        const end = 55 + stroke * 15
        paint(cyan, 'M27 6 Q30 50 -21 ' + end + ' Q-35 ' + (end - 1) + ' 5 8Z')
    }

    function ray(t) {
        const flap = sin(t * 1.8)
        paint(cyan, 'M0 16 Q-4 67 ' + (19 * sin(t)) + ' 103', 4)
        for (const side of [-1, 1]) {
            const wing = (91 + 9 * flap) + ' ' + (-30 - 20 * flap)
            paint(blue, 'M-1 -42 C26 -43 47 -9 ' + wing + ' Q66 10 32 12 Q5 21 4 38 L-1 38Z', 0, side)
            paint(cyan, 'M14 -33 Q23 -49 12 -61 Q33 -53 25 -37 Q48 -14 ' + wing, 5, side)
            for (let i = 0; i < 4; i++) glyph(side > 0 ? ')' : '(', side * (12 + i * 6), -6 - i * 2, 12, '#adefff')
            eye(side * 20, -30, 12)
        }
    }

    function jelly(t) {
        const pulse = sin(t * 2.4)
        const span = 64 + pulse * 5
        for (let i = -4; i <= 4; i++) {
            const x = i * span * .19
            const sway = 19 * sin(t * 1.8 + i)
            const end = 72 + 28 * cos(i * 3 + t * .7)
            const path = 'M' + x + ' -10 q' + sway + ' 19 0 45 t' + (-sway * .7) + ' ' + (end - 36)
            paint(i % 2 ? cyan : lilac, path, i % 2 ? 4 : 8)
        }
        ctx.save()
        ctx.scale(span / 64, 1 - .07 * pulse)
        paint(lilac, 'M-64 -12 C-68 -99 68 -99 64 -12 Q0 5 -64 -12Z')
        paint(ice, 'M-64 -12 Q0 5 64 -12 M-51 -43 Q-39 -63 -18 -65', 5)
        for (let i = -2; i <= 2; i++) glyph('{}', i * 19, -23, 16, '#d7fbff')
        ctx.restore()
    }

    function squid(t) {
        const jet = 5 * sin(t * 2.3)
        paint(rose, 'M0 -94 Q-42 -65 -39 -27 L0 -43 L39 -27 Q42 -65 0 -94')
        paint(coral, 'M0 -94 Q-40 -21 -16 11 L16 11 Q40 -21 0 -94')
        for (let i = -3; i <= 3; i++) {
            const bend = sin(i * 2 - t * 2.4) * 17
            const end = i * 14 + bend
            const long = abs(i) === 3
            const y = (long ? 103 : 64) + jet + 6 * cos(i * 4 + t)
            paint(long ? lilac : coral, 'M' + i * 5 + ' 8 C' + (i * 9 + bend) + ' 24 ' +
                (end - bend * 2) + ' 45 ' + end + ' ' + y, long ? 4 : 7)
            if (long) glyph('()', end, y, 14, '#e5b7ff')
        }
        eye(-12, -5)
        eye(12, -5)
    }

    function angler(t) {
        const bend = 8 * sin(t * 1.8)
        paint(indigo, 'M-29 5 Q-63 9 -84 ' + (-23 + bend) + ' L-84 ' + (45 + bend) + ' Q-68 23 -26 26')
        paint(blue, 'M-49 12 Q-53 -32 -17 -48 L-18 -34 L6 -52 L5 -34 Q41 -31 63 4 L23 17 L66 32 Q45 60 8 58 Q-46 52 -49 12')
        paint(cyan, 'M62 4 L23 17 L66 32', 4)
        glyph('vvvv', 44, 11, 13, '#d9ffff')
        glyph('^^^^', 46, 29, 14, '#d9ffff')
        glyph('<<<', -17, 19 + bend, 19, '#91d9ff')
        eye(27, -9, 26)
        paint(cyan, 'M-6 -33 C-1 -96 70 -95 77 ' + (-48 + bend), 4)
        ctx.shadowBlur = 16 + 6 * sin(t * 3)
        ctx.shadowColor = '#78ffcb'
        glyph('●', 77, -47 + bend, 32, '#9affdf')
    }

    function crab(t) {
        for (const side of [-1, 1]) {
            for (let j = 0; j < 3; j++) {
                const bend = 4 * sin(t * 3 + j)
                paint(rose, 'M26 19 L' + (73 - 12 * j) + ' ' + (12 + j * 11 + bend) +
                    ' l12 ' + (31 - j * 5), 6, side)
            }
            paint(coral, 'M33 8 Q62 13 65 -19', 10, side)
            const claw = -32 + 9 * sin(3 * t + side)
            paint(coral, 'M63 -14 Q29 -17 50 -54 L62 ' + claw + ' L79 -61 Q103 -25 63 -14', 0, side)
            paint(coral, 'M0 -10 Q43 -11 43 18 Q35 41 -1 40 L-1 -10', 0, side)
            glyph('||', side * 18, -10, 20, '#ffaf8a')
            eye(side * 18, -21)
        }
        glyph('\\_/', 0, 15, 18, '#ffc9a8')
    }

    const bands = [turtle, ray, jelly, squid, angler, crab]
    return function wildlife(meters, t, center, width, height, compact) {
        const size = min(1.18, width * (compact ? .00094 : .00066), height * .00155)
        // Neighbours overlap briefly as one rises out of the frame.
        bands.forEach((animal, i) => {
            const delta = meters - (150 + i * 200)
            const fade = min(1, (140 - abs(delta)) / 80)
            if (fade <= 0) return
            const x = center + size * 9 * sin(t * .6 + i * 2)
            const y = height * (.38 - .00135 * delta) + size * 14 * sin(t * .93 + i)
            ctx.save()
            ctx.translate(x, y)
            ctx.scale(size, size)
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.lineCap = 'round'
            ctx.globalAlpha = fade * .83
            animal(t)
            ctx.restore()
        })
    }
}
