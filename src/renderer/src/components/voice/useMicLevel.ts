import { useEffect, type MutableRefObject } from 'react'
import { micLevel } from '../../../../shared/voiceTalk'

/**
 * Follows the loudness of the microphone while `active`, writing it into `target` (0 to 1).
 * If the microphone cannot be opened (no permission, no device) it stays at 0 and the dictation's own
 * words still move the flame.
 *
 * @param active whether to listen to the microphone
 * @param target where the level is written, read by the drawing at every frame
 */
export function useMicLevel(active: boolean, target: MutableRefObject<number>): void {
  useEffect(() => {
    if (!active || !navigator.mediaDevices?.getUserMedia) return
    let stopped = false
    let stream: MediaStream | null = null
    let context: AudioContext | null = null
    let timer = 0
    void navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((opened) => {
        if (stopped) {
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        stream = opened
        context = new AudioContext()
        const analyser = context.createAnalyser()
        analyser.fftSize = 512
        context.createMediaStreamSource(opened).connect(analyser)
        const samples = new Uint8Array(analyser.fftSize)
        // A timer and not an animation frame: a minimised window draws no frames.
        timer = window.setInterval(() => {
          analyser.getByteTimeDomainData(samples)
          target.current = micLevel(samples)
        }, 33)
      })
      .catch(() => undefined)
    return () => {
      stopped = true
      window.clearInterval(timer)
      stream?.getTracks().forEach((track) => track.stop())
      void context?.close()
      target.current = 0
    }
  }, [active, target])
}
