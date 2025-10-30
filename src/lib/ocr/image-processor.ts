// 将File转换为DataURL
export async function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// 图片预处理（提高OCR识别率）
export async function preprocessImage(imageData: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()

    img.onload = () => {
      try {
        // 创建Canvas
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          reject(new Error('无法创建Canvas上下文'))
          return
        }

        // 设置Canvas尺寸
        canvas.width = img.width
        canvas.height = img.height

        // 绘制图片
        ctx.drawImage(img, 0, 0)

        // 获取图片数据
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const data = imageData.data

        // 转换为灰度图
        for (let i = 0; i < data.length; i += 4) {
          const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114
          data[i] = gray
          data[i + 1] = gray
          data[i + 2] = gray
        }

        // 将处理后的数据放回Canvas
        ctx.putImageData(imageData, 0, 0)

        // 转换为DataURL
        const processedImageData = canvas.toDataURL('image/png')

        // 清理
        canvas.remove()

        resolve(processedImageData)
      } catch (error) {
        reject(error)
      }
    }

    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = imageData
  })
}

// 调整图片尺寸（优化处理速度）
export async function resizeImage(
  imageData: string,
  maxWidth: number = 2000,
  maxHeight: number = 2000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()

    img.onload = () => {
      try {
        let { width, height } = img

        // 计算缩放比例
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = Math.floor(width * ratio)
          height = Math.floor(height * ratio)
        }

        // 创建Canvas
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          reject(new Error('无法创建Canvas上下文'))
          return
        }

        canvas.width = width
        canvas.height = height

        // 绘制缩放后的图片
        ctx.drawImage(img, 0, 0, width, height)

        // 转换为DataURL
        const resizedImageData = canvas.toDataURL('image/png')

        // 清理
        canvas.remove()

        resolve(resizedImageData)
      } catch (error) {
        reject(error)
      }
    }

    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = imageData
  })
}
