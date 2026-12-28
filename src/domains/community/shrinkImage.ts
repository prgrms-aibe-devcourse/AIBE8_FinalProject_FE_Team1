// 서버가 받는 크기는 5MB까지다. 긴 쪽을 이 길이로 줄이면 휴대폰 사진도 1MB 안팎이 된다
const MAX_SIDE_LENGTH = 1600
const JPEG_QUALITY = 0.85

// 사진을 화면에서 볼 만한 크기의 JPEG로 바꾼다. 새로 그린 사진이라 촬영 위치 같은 정보(EXIF)가 남지 않는다.
// 브라우저가 열지 못하는 파일이면 에러를 던진다
export async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const { width, height } = fitInside(
    bitmap.width,
    bitmap.height,
    MAX_SIDE_LENGTH,
  )
  // canvas: 그림을 그리는 HTML 요소. 화면에 붙이지 않고 크기를 바꾸는 데만 쓴다
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context === null) {
    throw new Error('사진을 그릴 수 없는 브라우저다')
  }
  // JPEG에는 투명이 없어서, 투명한 PNG가 까맣게 나오지 않게 흰 바탕을 먼저 칠한다
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('사진을 바꾸지 못했다')),
      'image/jpeg',
      JPEG_QUALITY,
    )
  })
}

// 가로세로 비율을 지키면서 긴 쪽이 maxLength를 넘지 않는 크기. 작은 사진은 키우지 않는다
export function fitInside(
  width: number,
  height: number,
  maxLength: number,
): { width: number; height: number } {
  const scale = Math.min(1, maxLength / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}
