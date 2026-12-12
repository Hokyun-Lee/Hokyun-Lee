const platforms = document.getElementById('platforms')
const [newer, older] = document.querySelectorAll('[aria-controls="platforms"]')

function updateControls() {
  newer.disabled = platforms.scrollLeft <= 1
  older.disabled = platforms.scrollLeft + platforms.clientWidth >= platforms.scrollWidth - 1
}

function slide(direction) {
  const [first, second] = platforms.children
  const step = second.offsetLeft - first.offsetLeft
  const index = Math.round(platforms.scrollLeft / step) + direction
  platforms.scrollTo({
    left: index * step,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  })
}

newer.onclick = () => slide(-1)
older.onclick = () => slide(1)
platforms.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  slide(event.key === 'ArrowLeft' ? -1 : 1)
})
platforms.addEventListener('scroll', updateControls)
new ResizeObserver(updateControls).observe(platforms)
updateControls()
