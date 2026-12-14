const highlights = document.querySelector('#highlights')
const journal = document.querySelector('#journal')
const dialog = document.querySelector('dialog')

function node(tag, text, className) {
  const element = document.createElement(tag)
  if (text) element.textContent = text
  if (className) element.className = className
  return element
}

function photo(src, alt) {
  const image = node('img')
  image.loading = 'lazy'
  image.alt = alt
  image.src = src
  return image
}

function displayDate(date) {
  const [year, month, day] = date.split('-')
  if (!month) return year
  return new Date(year, month - 1, day || 1).toLocaleDateString('en-US', {
    month: 'long', year: 'numeric', day: day ? 'numeric' : undefined
  })
}

function view(event, index) {
  const {images, imageCaptions} = event
  function move(step) {
    index = (index + step + images.length) % images.length
    const caption = imageCaptions?.[index] || event.title
    const image = dialog.querySelector('img')
    image.alt = caption
    image.src = images[index]
    const label = dialog.querySelector('span')
    label.textContent = (index + 1) + ' / ' + images.length + ' · '
    const highlight = event.captionHighlights?.[images[index]]
    const start = highlight?.text ? caption.indexOf(highlight.text) : -1
    if (start < 0) {
      label.append(caption)
      return
    }
    const linked = highlight.url?.startsWith('https://')
    const emphasis = node(linked ? 'a' : 'strong', highlight.text, highlight.className)
    if (linked) {
      emphasis.href = highlight.url
      emphasis.target = '_blank'
      emphasis.rel = 'noopener noreferrer'
    }
    label.append(caption.slice(0, start), emphasis, caption.slice(start + highlight.text.length))
  }
  for (const [id, step] of [['prev', -1], ['next', 1]]) {
    const button = dialog.querySelector('#' + id)
    button.hidden = images.length === 1
    button.onclick = () => move(step)
  }
  dialog.querySelector('#close').onclick = () => dialog.close()
  dialog.onkeydown = e => {
    if (e.key === 'ArrowLeft') move(-1)
    if (e.key === 'ArrowRight') move(1)
  }
  move(0)
  dialog.showModal()
}

function gallery(event) {
  const images = [...(event.images || [])]
  const imageCaptions = [...(event.imageCaptions || [])]
  const coverIndex = images.indexOf(event.coverImage)
  if (event.coverImage && coverIndex !== 0) {
    if (coverIndex > 0) images.splice(coverIndex, 1)
    images.unshift(event.coverImage)
    imageCaptions.unshift(coverIndex < 0 ? event.title : imageCaptions.splice(coverIndex, 1)[0])
  }
  if (!images.length) return node('div', 'Photo forthcoming', 'placeholder')
  const layout = event.layout && event.layout !== 'auto' ? event.layout :
    ['single', 'pair', 'mosaic', 'grid'][images.length - 1] || 'slider'
  const group = node('div', null, 'gallery ' + layout)
  images.forEach((src, i) => {
    const button = node('button')
    button.append(photo(src, imageCaptions[i] || event.title + ' · Photo ' + (i + 1)))
    button.onclick = () => view({...event, images, imageCaptions}, i)
    group.append(button)
  })
  if (layout === 'album' && images.length > 3) {
    const wrapper = node('div')
    const toggle = node('button', null, 'more-photos')
    function expand(open) {
      toggle.setAttribute('aria-expanded', open)
      toggle.textContent = open ? 'Show fewer photos' : 'View all ' + images.length + ' photos'
      Array.from(group.children).slice(3).forEach(item => item.hidden = !open)
    }
    expand(false)
    toggle.onclick = () => expand(toggle.getAttribute('aria-expanded') !== 'true')
    wrapper.append(group, toggle)
    return wrapper
  }
  return group
}

function entry(event) {
  const article = node('article')
  const date = [event.date, event.endDate].filter(Boolean).map(displayDate).join(' – ')
  const meta = node('small', [date, event.location].filter(Boolean).join(' · '))
  if (event.endLocation && event.endDate) {
    meta.replaceChildren()
    const stages = [[event.date, event.location], [event.endDate, event.endLocation]]
    stages.forEach(([when, where], i) => {
      const stage = node('span', null, 'event-stage')
      stage.append(node('strong', event.stageLabels?.[i]), displayDate(when), node('br'), where)
      meta.append(stage)
    })
  }
  const heading = node('h3', event.title)
  const description = node('p', (highlights && event.highlightSummary) || event.description)
  if (event.highlightLabel) {
    description.prepend(node('strong', event.highlightLabel, event.highlightClass), ' \u2014 ')
  }
  if (highlights) {
    const link = node('a')
    link.href = 'journey.html#' + event.id
    const cover = event.coverImage || event.images?.[0]
    link.append(cover ? photo(cover, event.imageCaptions?.[event.images?.indexOf(cover)] || event.title) :
      node('div', event.id === 'remembrance' ? 'In memoriam' : event.location.split(',')[0], 'placeholder'), meta, heading)
    article.append(link, description)
  } else {
    article.id = event.id
    const body = node('div')
    body.append(heading, description)
    for (const {label, url} of event.links || []) {
      const link = node('a', label + ' ↗ ')
      link.href = url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      body.append(link)
    }
    body.append(gallery(event))
    if (event.videos?.length) {
      const clips = node('div', null, 'clips')
      for (const {src, poster, label} of event.videos) {
        const figure = node('figure')
        const video = node('video')
        video.controls = true
        video.playsInline = true
        video.preload = 'none'
        video.poster = poster
        video.src = src
        video.setAttribute('aria-label', label)
        figure.append(video, node('figcaption', label))
        clips.append(figure)
      }
      body.append(clips)
    }
    article.append(meta, body)
  }
  return article
}

async function render() {
  const response = await fetch(journal?.dataset.source || 'data/journey.json')
  if (!response.ok) throw Error(response.status)
  const events = (await response.json()).filter(event => !event.draft)
  events.sort((a,b) => b.date.localeCompare(a.date))
  if (highlights) {
    highlights.replaceChildren(...events.filter(e => e.featured !== false).slice(0,3).map(entry))
    return
  }
  journal.replaceChildren()
  let year
  for (const event of events) {
    const startYear = event.date.slice(0, 4)
    const endYear = event.endDate?.slice(0, 4)
    const years = endYear && endYear !== startYear ? startYear + '–' + endYear : startYear
    if (year !== years) {
      year = years
      journal.append(node('h2', year || 'Beyond Robotics'))
    }
    journal.append(entry(event))
  }
  document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
render().catch(error => {
  console.error(error)
  const container = highlights || journal
  container.textContent = 'Gallery unavailable. Please reload the page.'
})
