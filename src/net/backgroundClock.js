/**
 * Browser menghentikan animasi pada tab yang tidak terlihat. Host tetap harus menjalankan
 * pertandingan untuk teman-temannya, jadi detaknya diambil dari Web Worker.
 */
export function createBackgroundClock(onTick) {
  const source = 'let t;onmessage=({data})=>{clearInterval(t);if(data)t=setInterval(()=>postMessage(0),data)}'
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  const worker = new Worker(url)
  let last = 0
  worker.onmessage = () => {
    const now = performance.now()
    onTick((now - last) / 1000)
    last = now
  }
  const update = () => {
    last = performance.now()
    worker.postMessage(document.hidden ? 33 : 0)
  }
  document.addEventListener('visibilitychange', update)
  update()
  return () => {
    document.removeEventListener('visibilitychange', update)
    worker.terminate()
    URL.revokeObjectURL(url)
  }
}
