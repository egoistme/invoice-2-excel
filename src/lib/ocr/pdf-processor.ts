// PDF转换为图片数组
async function getPdfjs() {
  if (typeof window === 'undefined') {
    throw new Error('PDF处理仅在浏览器环境中可用')
  }

  const pdfjsLib = await import('pdfjs-dist')

  // 设置PDF.js Worker路径（使用 jsdelivr CDN，国内可访问）
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`
  }

  return pdfjsLib
}

// PDF转换为图片数组
export async function pdfToImages(file: File): Promise<string[]> {
  try {
    const pdfjsLib = await getPdfjs()
    const arrayBuffer = await file.arrayBuffer()
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
    const pdf = await loadingTask.promise

    const images: string[] = []

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum)

      // 设置渲染比例（2倍提高清晰度）
      const viewport = page.getViewport({ scale: 2 })

      // 创建Canvas
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')

      if (!context) {
        throw new Error('无法创建Canvas上下文')
      }

      canvas.width = viewport.width
      canvas.height = viewport.height

      // 渲染PDF页面到Canvas
      const renderContext = {
        canvasContext: context,
        viewport: viewport,
        canvas: canvas,
      }

      await page.render(renderContext).promise

      // 转换为图片
      const imageData = canvas.toDataURL('image/png')
      images.push(imageData)

      // 清理内存
      canvas.remove()
    }

    return images
  } catch (error) {
    console.error('PDF处理失败:', error)
    throw new Error(`PDF处理失败: ${error}`)
  }
}

// 检查文件是否为PDF
export function isPDF(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
}
