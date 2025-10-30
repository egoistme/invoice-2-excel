// OCR文本归一化和预处理工具

/**
 * 归一化汉字 - 修正OCR常见错字
 */
export function normalizeChineseChars(text: string): string {
  const charMap: Record<string, string> = {
    '泣泣': '滴滴',
    '汪隐': '注册',
    '隐': '册',
  }

  let result = text
  for (const [wrong, correct] of Object.entries(charMap)) {
    result = result.replace(new RegExp(wrong, 'g'), correct)
  }
  return result
}

/**
 * 归一化数字 - 智能O/0、I/1转换（基于上下文）
 */
export function normalizeDigits(text: string): string {
  const digitMap: Record<string, string> = {
    O: '0',
    o: '0',
    I: '1',
    l: '1',
    '|': '1',
    S: '5',
    s: '5',
    B: '8',
    Z: '2',
  }

  return text.replace(/[OoIlS|BZ]/g, (char, index, str) => {
    // 检查前后是否为数字字符，决定是否转换
    const before = str[index - 1]
    const after = str[index + 1]

    // 如果前后有数字，很可能这个字符也是数字
    if (/\d/.test(before) || /\d/.test(after)) {
      return digitMap[char] || char
    }

    // 特殊处理：统一社会信用代码中的字母
    const context = str.substring(Math.max(0, index - 10), index + 11)
    if (context.includes('统一社会信用代码') || context.includes('纳税人识别号')) {
      // 在税号上下文中，O/o更可能是0
      if (char === 'O' || char === 'o') {
        return '0'
      }
      // I/l更可能是1
      if (char === 'I' || char === 'l') {
        return '1'
      }
    }

    return char
  })
}

/**
 * 归一化标点和空格
 */
export function normalizeSpacesAndPunctuation(text: string): string {
  return (
    text
      // 统一各种空白字符为单个空格
      .replace(/[\s\u00A0]+/g, ' ')
      // 统一冒号
      .replace(/[:：]/g, ':')
      // 统一逗号
      .replace(/[，,]/g, ',')
      // 统一句号
      .replace(/[。.]/g, '.')
      // 修复金额中的空格: "1296. 55" → "1296.55"
      .replace(/(\d+)\s*\.\s*(\d+)/g, '$1.$2')
      // 移除¥符号前后的空格
      .replace(/\s*[¥￥]\s*/g, '¥')
  )
}

/**
 * 移除明显的噪声字符
 */
export function removeNoise(text: string): string {
  return (
    text
      // 移除连续的表格线条字符
      .replace(/[=\-|_]{3,}/g, ' ')
      // 移除单独的特殊符号行
      .replace(/^[=\-|_\s]+$/gm, '')
      // 移除多余的换行
      .replace(/\n{3,}/g, '\n\n')
  )
}

/**
 * 移除金额附近的干扰字符
 */
export function cleanAmountContext(text: string): string {
  return (
    text
      // 移除括号及其内容（但保留外部文字）
      .replace(/\([^)]{1,30}\)/g, ' ')
      // 移除版权符号和商标
      .replace(/[©®™℠]/g, ' ')
      // 移除特殊符号组合
      .replace(/[ⒶⒷⒸⒹ]/g, ' ')
      // 规范化多余空格
      .replace(/\s+/g, ' ')
  )
}

/**
 * OCR文本预处理流水线
 */
export interface PreprocessedText {
  noSpace: string // 完全去空格版本（用于关键词匹配）
  normalized: string // 归一化版本（保留单空格）
  original: string // 原始版本（备用）
}

export function preprocessOCRText(text: string): PreprocessedText {
  console.log('=== OCR文本预处理开始 ===')
  console.log('原始文本长度:', text.length)

  // 步骤1: 汉字修正
  let step1 = normalizeChineseChars(text)

  // 步骤2: 标点和空格归一化
  let step2 = normalizeSpacesAndPunctuation(step1)

  // 步骤3: 数字归一化（在数字上下文中）
  let step3 = normalizeDigits(step2)

  // 步骤4: 移除明显的噪声字符
  let step4 = removeNoise(step3)

  console.log('归一化后长度:', step4.length)

  const result = {
    noSpace: step4.replace(/\s+/g, ''),
    normalized: step4.replace(/\s+/g, ' '),
    original: text,
  }

  console.log('去空格后长度:', result.noSpace.length)
  console.log('=== OCR去空格后的文本 ===')
  console.log(result.noSpace)
  console.log('=== 去空格文本结束 ===')
  console.log('=== OCR文本预处理完成 ===')

  return result
}
