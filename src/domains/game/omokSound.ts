// 오목 효과음. 소리 파일 없이 브라우저의 Web Audio로 짧은 소리를 만든다

let audioContext: AudioContext | undefined

function getAudioContext() {
  audioContext ??= new AudioContext()
  return audioContext
}

// 돌 놓는 "딱" 소리: 높은 음에서 빠르게 떨어지는 짧은 소리
export function playStoneSound() {
  try {
    playTone(getAudioContext().currentTime, 1100, 320, 0.09, 0.3)
  } catch {
    // 소리를 낼 수 없는 브라우저면 소리 없이 계속한다
  }
}

// 승리 소리: 도-미-솔-도 네 음
export function playWinSound() {
  try {
    const start = getAudioContext().currentTime + 0.12
    ;[523, 659, 784, 1047].forEach((frequency, index) =>
      playTone(start + index * 0.11, frequency, frequency, 0.22, 0.18),
    )
  } catch {
    // 소리를 낼 수 없는 브라우저면 소리 없이 계속한다
  }
}

// at초에 from Hz에서 시작해 length초 동안 to Hz로 내려가는 소리 하나
function playTone(
  at: number,
  from: number,
  to: number,
  length: number,
  volume: number,
) {
  const context = getAudioContext()
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.setValueAtTime(from, at)
  oscillator.frequency.exponentialRampToValueAtTime(to, at + length)
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + length)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(at)
  oscillator.stop(at + length + 0.02)
}
