const jobs = [...document.querySelectorAll('.image-card')]
const timeline = document.createElement('div')
timeline.className = 'years'
timeline.setAttribute('role', 'group')
timeline.setAttribute('aria-label', 'Experience by start date')
for (const job of jobs) {
    const link = document.createElement('a')
    link.href = '#' + job.id
    link.textContent = job.querySelector('h4').textContent.split(' ').slice(0,2).join(' ')
    const title = job.querySelector('h3').textContent
    link.setAttribute('aria-label', link.textContent + ' ' + title)
    timeline.append(link)
}
for (const job of jobs) {
    const photos = job.querySelector('.image-card-img')
    const years = timeline.cloneNode(true)
    years.querySelector('a[href="#' + job.id + '"]').setAttribute('aria-current', 'location')
    photos.querySelector('figure').before(years)
    job.prepend(photos)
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
    details.open = true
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

// Keep one original image and fade the scan lines and tint together.
for (const image of document.querySelectorAll('.portrait, .image-card-img img')) {
    const photo = document.createElement('button')
    photo.type = 'button'
    photo.className = 'photo'
    photo.dataset.file = '~/tht/' + image.getAttribute('src').split('/').pop()
    photo.setAttribute('aria-label', 'Show original photo — ' + image.alt)
    image.draggable = false
    if (image.classList.contains('portrait')) photo.classList.add('profile')
    image.replaceWith(photo)
    photo.append(image)

    let timer, start
    function release() {
        clearTimeout(timer)
        start = null
        photo.classList.remove('revealed')
    }
    photo.addEventListener('contextmenu', event => event.preventDefault())
    photo.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') photo.classList.add('revealed')
    })
    photo.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' || !event.isPrimary) return
        photo.setPointerCapture(event.pointerId)
        start = { x: event.clientX, y: event.clientY }
        timer = setTimeout(() => photo.classList.add('revealed'), 330)
    })
    photo.addEventListener('pointermove', event => {
        if (start && Math.hypot(start.x - event.clientX, start.y - event.clientY) > 12) release()
    })
    photo.addEventListener('pointerup', event => {
        if (event.pointerType !== 'mouse') release()
    })
    photo.addEventListener('pointercancel', release)
    photo.addEventListener('pointerleave', release)
    photo.addEventListener('blur', release)
    photo.addEventListener('click', event => {
        if (event.detail === 0) photo.classList.toggle('revealed')
    })
}
