import { useRef } from 'react'
import { formatDuration } from '../lib/calculations'

// Génère une image 1080x1920 (format Story Instagram) pour un nouveau record,
// puis utilise le partage natif iOS si disponible (sinon téléchargement).
export default function ShareCard({ record }) {
  const canvasRef = useRef(null)

  function draw() {
    const canvas = canvasRef.current
    canvas.width = 1080
    canvas.height = 1920
    const ctx = canvas.getContext('2d')

    const gradient = ctx.createLinearGradient(0, 0, 0, 1920)
    gradient.addColorStop(0, '#050505')
    gradient.addColorStop(1, '#1a1a1a')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 1080, 1920)

    ctx.textAlign = 'center'

    ctx.font = '600 46px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = '#f5f5f4'
    ctx.fillText('ENDURA', 540, 260)

    ctx.font = '500 34px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = '#c9a961'
    ctx.fillText('NOUVEAU RECORD', 540, 340)

    ctx.font = '700 110px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = '#c9a961'
    ctx.fillText('🏆', 540, 580)

    ctx.font = '700 84px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = '#f5f5f4'
    ctx.fillText(record.label.toUpperCase(), 540, 880)

    const valueText = record.isTime ? formatDuration(record.value) : `${record.value} kg`
    ctx.font = '800 136px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText(valueText, 540, 1060)

    if (record.previous) {
      const prevText = record.isTime ? formatDuration(record.previous) : `${record.previous} kg`
      ctx.font = '400 38px system-ui, -apple-system, sans-serif'
      ctx.fillStyle = 'rgba(245,245,244,0.5)'
      ctx.fillText(`Précédent : ${prevText}`, 540, 1140)
    }

    ctx.font = '400 34px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = 'rgba(245,245,244,0.4)'
    ctx.fillText(
      new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase(),
      540,
      1780
    )
  }

  async function share() {
    draw()
    const canvas = canvasRef.current
    canvas.toBlob(async (blob) => {
      const file = new File([blob], 'endura-pr.png', { type: 'image/png' })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Nouveau PR ENDURA' })
        } catch (e) {
          // partage annulé par l'utilisateur
        }
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'endura-pr.png'
        a.click()
        URL.revokeObjectURL(url)
      }
    }, 'image/png')
  }

  return (
    <div>
      <canvas ref={canvasRef} className="hidden" />
      <button
        onClick={share}
        className="w-full bg-surface2 border border-gold/30 text-gold rounded-xl py-3 text-sm font-semibold active:scale-[0.98] transition"
      >
        PARTAGER
      </button>
    </div>
  )
}
