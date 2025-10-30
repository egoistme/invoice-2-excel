import { createWorker, Worker } from 'tesseract.js'
import { OCRResult } from '@/types/invoice'

let worker: Worker | null = null

// 初始化Tesseract Worker
export async function initTesseractWorker(): Promise<Worker> {
  if (worker) {
    return worker
  }

  try {
    // 创建worker，使用中英文混合识别（使用本地训练数据）
    worker = await createWorker('chi_sim+eng', 1, {
      langPath: '/tessdata',
      gzip: false, // 使用未压缩的训练数据文件
      logger: (m) => {
        if (m.status === 'recognizing text') {
          console.log(`识别进度: ${Math.round(m.progress * 100)}%`)
        }
      },
    })

    // 配置识别参数
    await worker.setParameters({
      preserve_interword_spaces: '1',
    } as any)

    console.log('Tesseract Worker 初始化成功')
    return worker
  } catch (error) {
    console.error('Tesseract Worker 初始化失败:', error)
    throw error
  }
}

// OCR识别图片
export async function recognizeImage(imageData: string): Promise<OCRResult> {
  try {
    const tesseractWorker = await initTesseractWorker()

    const {
      data: { text, confidence },
    } = await tesseractWorker.recognize(imageData)

    return {
      text: text.trim(),
      confidence: confidence || 0,
    }
  } catch (error) {
    console.error('OCR识别失败:', error)
    throw new Error(`OCR识别失败: ${error}`)
  }
}

// 终止Worker
export async function terminateTesseractWorker(): Promise<void> {
  if (worker) {
    await worker.terminate()
    worker = null
    console.log('Tesseract Worker 已终止')
  }
}
