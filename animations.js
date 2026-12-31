const player = document.querySelector('#player')
const radio = document.querySelector('#radio')
function toggleMusic() {
    player.hidden = !player.hidden
    radio.setAttribute('aria-expanded', String(!player.hidden))
    if (!player.hidden && !player.querySelector('iframe')) {
        const embed = document.createElement('iframe')
        embed.title = 'Apple Music — 日本遛狗神曲'
        embed.allow = 'encrypted-media; fullscreen'
        embed.src = player.querySelector('a').href.replace('music.apple.com', 'embed.music.apple.com')
        player.append(embed)
    }
    if (player.hidden) radio.focus({preventScroll:true})
}
radio.onclick = toggleMusic
document.querySelector('#close').onclick = toggleMusic
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !player.hidden) toggleMusic()
})

const jobs = [...document.querySelectorAll('.image-card')]
const timeline = document.querySelector('#years')
for (const job of jobs) {
    const link = document.createElement('a')
    link.href = '#' + job.id
    link.textContent = job.querySelector('h4').textContent.split(' ').slice(0,2).join(' ')
    const title = job.querySelector('h3').textContent
    link.setAttribute('aria-label', link.textContent + ' ' + title)
    timeline.append(link)
    const description = job.querySelector('.image-card-description')
    const list = description.querySelector('ul')
    if (!list) continue
    const highlight = list.querySelector('li li')
    if (highlight) {
        const lead = document.createElement('p')
        lead.textContent = highlight.textContent.trim()
        description.insertBefore(lead, list)
        highlight.remove()
    }
    const details = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = 'Role details'
    details.append(summary, list)
    description.append(details)
}
const marquee = document.querySelector('.ticker div')
const phrases = marquee.textContent.split('✳').filter(text => text.trim())
marquee.replaceChildren()
for (const phrase of [...phrases, ...phrases]) {
    const star = document.createElement('span')
    star.textContent = '✳'
    marquee.append(star, phrase)
}
const art = document.querySelector('.art')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
art.onpointermove = event => {
    if (motion.matches || event.pointerType !== 'mouse') return
    const rect = art.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - .5
    const y = (event.clientY - rect.top) / rect.height - .5
    art.style.transform = 'perspective(900px) rotateY('+ x*17 +'deg) rotateX('+ -y*17 +'deg)'
    art.querySelector('img').style.translate = x*16+'px '+y*10+'px'
}
art.onpointerleave = () => {
    art.style.transform = ''
    art.querySelector('img').style.translate = ''
}

const radioObserver = new IntersectionObserver(([entry]) => {
    radio.classList.toggle('docked', !entry.isIntersecting && entry.boundingClientRect.bottom < 0)
})
radioObserver.observe(document.querySelector('.bar'))


