import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

// 合并类名
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 生成唯一ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

// 格式化文件大小
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

// 文件转Base64
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// 延迟函数
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// 格式化日期
export function formatDate(dateStr: string): string {
  try {
    // 尝试解析各种日期格式
    const patterns = [
      /(\d{4})年(\d{1,2})月(\d{1,2})日/,
      /(\d{4})-(\d{1,2})-(\d{1,2})/,
      /(\d{4})\/(\d{1,2})\/(\d{1,2})/,
    ]

    for (const pattern of patterns) {
      const match = dateStr.match(pattern)
      if (match) {
        const [, year, month, day] = match
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
      }
    }

    return dateStr
  } catch {
    return dateStr
  }
}

// 解析金额（移除逗号和货币符号）
export function parseAmount(amountStr: string): number {
  try {
    const cleaned = amountStr
      .replace(/[¥￥,，]/g, '')
      .replace(/元/g, '')
      .trim()
    return parseFloat(cleaned) || 0
  } catch {
    return 0
  }
}
