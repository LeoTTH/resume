const player = document.querySelector('#player')
const radio = document.querySelector('#radio')
function toggleMusic() {
    player.hidden = !player.hidden
    radio.setAttribute('aria-expanded', String(!player.hidden))
    if (!player.hidden && !player.querySelector('iframe')) {
        const embed = document.createElement('iframe')
        embed.title = 'Spotify playlist'
        embed.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
        embed.src = player.querySelector('a').href.replace('/playlist/', '/embed/playlist/')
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
const radioObserver = new IntersectionObserver(([entry]) => {
    radio.classList.toggle('docked', !entry.isIntersecting && entry.boundingClientRect.bottom < 0)
})
radioObserver.observe(document.querySelector('.bar'))



const look = new URLSearchParams(location.search).get('look')
const theme = ['passport','terminal'].includes(look) ? look : 'track'
document.body.classList.add(theme)
document.querySelector('[href="?look='+theme+'"]').setAttribute('aria-current','page')
const photo = art.querySelector('img')
const caption = art.querySelector('a')
const locationTag = document.querySelector('.intro small')
if (theme === 'passport') {
    locationTag.textContent = 'Taiwan → Australia → Canada'
    photo.src = 'images/leo.jpg'
    photo.alt = 'Leo Tseng'
    caption.textContent = 'Winnipeg, MB'
    caption.href = '#about_me'
    for (const job of [jobs[4],jobs[0]]) {
        const print = document.createElement('a')
        print.href = '#' + job.id
        print.append(job.querySelector('img').cloneNode())
        print.append(job.querySelector('h4').textContent.slice(0,8))
        art.append(print)
    }
} else if (theme === 'terminal') {
    locationTag.textContent = '~/leo $ whoami'
    photo.src = 'images/leo-cut.webp'
    photo.alt = 'Leo Tseng'
    caption.textContent = 'ls ./skills ↵'
    caption.href = '#technical-skills'
    const output = document.querySelector('.intro p')
    const role = output.textContent
    if (!motion.matches) {
        let length = 0
        const typing = setInterval(() => {
            output.textContent = role.slice(0,++length)
            if (length >= role.length) clearInterval(typing)
        },45)
    }
} else {
    const automotive = jobs.find(job=>job.querySelector('img').src.endsWith('/porsche.jpg'))
    caption.href = '#' + automotive.id
    caption.textContent = '2020  /  Porsche ↗'
    locationTag.textContent = 'Winnipeg, MB   /   Software development'
}
art.onpointermove = event => {
    if (motion.matches || event.pointerType !== 'mouse') return
    const rect = art.getBoundingClientRect()
    const x = (event.clientX - rect.left)/rect.width - .5
    const y = (event.clientY - rect.top)/rect.height - .5
    photo.style.translate = x*16+'px '+y*10+'px'
}
art.onpointerleave = () => { photo.style.translate = '' }

