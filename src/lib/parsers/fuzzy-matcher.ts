// OCR模糊匹配提取函数

import { formatDate, parseAmount } from '@/lib/utils'
import { InvoiceItem } from '@/types/invoice'

/**
 * 转义正则表达式特殊字符
 */
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * 生成关键词变体（处理OCR漏字/错字）
 */
function generateKeywordVariants(keyword: string): string[] {
  const variants: string[] = [keyword] // 原始关键词

  // 特殊处理常见缺字情况
  const partialMatches: Record<string, string[]> = {
    合计: ['合计', '合'], // 允许只匹配"合"字（OCR常漏"计"）
    税额: ['税额', '税'],
    价税合计: ['价税合计', '价税合', '合计', '小写'], // ✅ 加入"小写"辅助定位
  }

  if (partialMatches[keyword]) {
    variants.push(...partialMatches[keyword])
  } else {
    // 默认模糊匹配：每个字符间允许0-2个任意字符
    variants.push(keyword.split('').join('.{0,2}'))
  }

  return [...new Set(variants)] // 去重
}

/**
 * 模糊提取发票代码
 */
export function extractInvoiceCodeFuzzy(text: string): string {
  const patterns = [
    /发票代码[:：]?\s*(\d{10,12})/,
    /代码[:：]?\s*(\d{10,12})/,
    // 允许关键词中有干扰字符
    /发.{0,2}票.{0,2}代.{0,2}码[:：]?\s*(\d{10,12})/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      console.log(`[发票代码] 模糊匹配成功: ${match[1]}`)
      return match[1]
    }
  }

  console.log('[发票代码] ❌ 未匹配')
  return ''
}

/**
 * 模糊提取发票号码
 */
export function extractInvoiceNumberFuzzy(text: string): string {
  const patterns = [
    /发票号码[:：]?\s*(\d{8,20})/,
    /号码[:：]?\s*(\d{8,20})/,
    // 允许关键词中有干扰字符
    /发.{0,2}票.{0,2}号.{0,2}码[:：]?\s*(\d{8,20})/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      console.log(`[发票号码] 模糊匹配成功: ${match[1]}`)
      return match[1]
    }
  }

  console.log('[发票号码] ❌ 未匹配')
  return ''
}

/**
 * 验证日期是否合理
 */
function isValidDate(dateStr: string): boolean {
  const [year, month, day] = dateStr.split('-').map(Number)
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false
  if (year < 2000 || year > 2100) return false
  return true
}

/**
 * 模糊提取日期（修复OCR日期错误）
 */
export function extractDateFuzzy(text: string): string {
  // 策略1: 查找"开票日期"附近的连续数字串（智能分割）
  const contextPattern = /开.{0,3}票.{0,3}日.{0,3}期[:：]?\s*(\d{8,15})/
  const contextMatch = text.match(contextPattern)

  if (contextMatch) {
    const digits = contextMatch[1]
    console.log(`[开票日期] 发现数字串: ${digits}`)

    const candidates: string[] = []

    // 标准格式: YYYYMMDD (前8位)
    if (digits.length >= 8) {
      const year = digits.substring(0, 4)
      const month = digits.substring(4, 6)
      const day = digits.substring(6, 8)
      candidates.push(`${year}-${month}-${day}`)
    }

    // 处理重复数字: 20254407310 → 扫描尝试多种月日组合
    if (digits.length >= 8) {
      const year = digits.substring(0, 4)
      // 从第4位开始，尝试提取2位月+2位日
      for (let i = 4; i < Math.min(digits.length - 3, 10); i++) {
        const month = digits.substring(i, i + 2)
        const day = digits.substring(i + 2, i + 4)
        if (day.length === 2) {
          candidates.push(`${year}-${month}-${day}`)
        }
      }
    }

    // 验证候选日期
    for (const date of candidates) {
      if (isValidDate(date)) {
        console.log(`[开票日期] ✅ 解析成功: ${digits} → ${date}`)
        return formatDate(date)
      }
    }

    console.log(`[开票日期] ⚠️  数字串无有效日期: ${digits}`)
  }

  // 策略2: 正常格式匹配
  const patterns = [
    /开票日期[:：]?\s*(\d{4})年(\d{1,2})月(\d{1,2})日?/,
    /日期[:：]?\s*(\d{4})年(\d{1,2})月(\d{1,2})日?/,
    /开票日期[:：]?\s*(\d{4})-(\d{1,2})-(\d{1,2})/,
    /日期[:：]?\s*(\d{4})-(\d{1,2})-(\d{1,2})/,
    // 模糊关键词
    /开.{0,2}票.{0,2}日.{0,2}期[:：]?\s*(\d{4})年(\d{1,2})月(\d{1,2})日?/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      const year = match[1]
      const month = match[2].padStart(2, '0')
      const day = match[3].padStart(2, '0')
      const dateStr = `${year}-${month}-${day}`

      if (isValidDate(dateStr)) {
        console.log(`[开票日期] 匹配成功: ${dateStr}`)
        return formatDate(dateStr)
      }
    }
  }

  console.log('[开票日期] ❌ 未匹配')
  return ''
}

/**
 * 模糊提取金额
 */
export function extractAmountFuzzy(text: string, keyword: string): number {
  console.log(`[${keyword}] 开始提取`)

  // ========== 策略1: 特殊格式处理 ==========
  // 处理连续¥符号：合¥1003.95¥30.12¥
  if (keyword === '合计' || keyword === '税额') {
    const specialPatterns = [
      // 完整关键词版本
      /合计[^¥]{0,10}¥\s*(\d+\.?\d{0,2})\s*¥[^¥]{0,10}¥?\s*(\d+\.?\d{0,2})\s*¥/,
      // 只有"合"字版本（OCR漏字）
      /合[^¥]{0,5}¥\s*(\d+\.?\d{0,2})\s*¥[^¥]{0,10}¥?\s*(\d+\.?\d{0,2})\s*¥/,
      // 更宽松：任意两个金额被¥分隔
      /¥\s*(\d+\.?\d{0,2})\s*¥\s*(\d+\.?\d{0,2})\s*¥/,
    ]

    for (const pattern of specialPatterns) {
      const match = text.match(pattern)
      if (match) {
        const amount1 = parseAmount(match[1])
        const amount2 = parseAmount(match[2])

        if (amount1 > 0 && amount2 > 0) {
          if (keyword === '合计') {
            console.log(`[合计金额] ✅ 特殊格式匹配: ${amount1}`)
            return amount1
          } else if (keyword === '税额') {
            console.log(`[税额] ✅ 特殊格式匹配: ${amount2}`)
            return amount2
          }
        }
      }
    }
  }

  // ========== 策略2: 价税合计专用 - 利用"小写"辅助定位 ==========
  if (keyword === '价税合计') {
    const xiaoxiePatterns = [
      // 优先级1: 价税合计...小写¥金额
      /价税合计[^¥]{0,50}小写[^¥]{0,10}¥\s*(\d+\.?\d{0,2})/,
      // 优先级2: 价税合...小写¥金额
      /价税合[^¥]{0,50}小写[^¥]{0,10}¥\s*(\d+\.?\d{0,2})/,
      // 优先级3: 小写¥金额（更宽松）
      /小写[^¥]{0,10}¥\s*(\d+\.?\d{0,2})/,
    ]

    for (const pattern of xiaoxiePatterns) {
      const match = text.match(pattern)
      if (match) {
        const amount = parseAmount(match[1])
        if (amount > 0) {
          console.log(`[价税合计] ✅ "小写"辅助匹配: ${amount}`)
          return amount
        }
      }
    }
  }

  // ========== 策略3: 通用模糊匹配 ==========
  const keywordVariants = generateKeywordVariants(keyword)
  console.log(`[${keyword}] 关键词变体:`, keywordVariants)

  for (const kw of keywordVariants) {
    const patterns = [
      // 格式1: 关键词 + 大量干扰字符 + ¥ + 金额
      // 示例: 价税合计(KB)©STEAM)(小写)¥1034.07
      new RegExp(`${escapeRegExp(kw)}[^¥]{0,50}¥\\s*(\\d+\\.?\\d{0,2})`),

      // 格式2: 关键词 + 金额 + ¥
      new RegExp(`${escapeRegExp(kw)}[^\\d]{0,20}(\\d+\\.?\\d{0,2})\\s*¥`),

      // 格式3: 关键词 + 冒号 + 金额（宽松版）
      new RegExp(`${escapeRegExp(kw)}[:：]?\\s*[¥￥]?\\s*(\\d+\\.?\\d{0,2})`),
    ]

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match) {
        const amount = parseAmount(match[1])
        if (amount > 0) {
          console.log(`[${keyword}] ✅ 模糊匹配成功: ${amount} (变体: ${kw})`)
          return amount
        }
      }
    }
  }

  console.log(`[${keyword}] ❌ 所有策略均未匹配`)
  return 0
}

/**
 * 模糊提取税号（智能O/0修正）
 */
export function extractTaxIdFuzzy(text: string): string[] {
  const results: string[] = []

  const patterns = [
    /统一社会信用代码[\/\s]*纳税人识别号[:：]?\s*([0-9A-Z]{15,20})/gi,
    /纳税人识别号[:：]?\s*([0-9A-Z]{15,20})/gi,
    /识别号[:：]?\s*([0-9A-Z]{15,20})/gi,
    /([0-9A-Z]{15,20})/g, // fallback: 直接匹配15-20位
  ]

  for (const pattern of patterns) {
    const matches = [...text.matchAll(pattern)]
    for (const match of matches) {
      const taxId = match[1]
      // 验证：15-20位
      if (taxId.length >= 15 && taxId.length <= 20) {
        results.push(taxId)
      }
    }

    if (results.length >= 2) {
      console.log(`[税号提取] 找到 ${results.length} 个匹配`)
      return results
    }
  }

  return results
}

/**
 * 模糊提取购买方/销售方信息（全局匹配策略）
 */
export function extractBuyerSellerInfoFuzzy(text: string, party: string, field: string): string {
  if (field === '名称') {
    // 提取所有"名称："后的内容
    const patterns = [
      /名称[:：]\s*([^名统地开备销购项\n]{2,50})(?=名称|统一|地址|开户|备注|销售方|购买方|项目|\n|$)/g,
      // 模糊匹配
      /名.{0,2}称[:：]\s*([^名统地开备销购项\n]{2,50})/g,
    ]

    for (const pattern of patterns) {
      const matches = [...text.matchAll(pattern)]

      if (matches.length >= 2) {
        console.log(`[名称提取] 找到 ${matches.length} 个匹配`)

        // 根据party参数选择：第1个=购买方，第2个=销售方
        const index = party === '购买方' ? 0 : 1

        if (matches[index]) {
          let result = matches[index][1].trim()
          result = result.replace(/[:：、，,\s]+$/g, '')

          // 清理末尾的重复字和干扰词（如"方方信"）
          result = result.replace(/[方信息]{2,}$/g, '') // 移除末尾重复的"方"、"信"等字

          // 验证：名称不能以数字开头或全是数字
          if (
            result.length > 0 &&
            result.length < 100 &&
            !/^\d/.test(result) &&
            !/^\d+$/.test(result)
          ) {
            console.log(`[${party}名称] 第${index + 1}个匹配: ${result}`)
            return result
          }
        }
      }
    }
  } else if (field.includes('识别号')) {
    // 提取所有税号
    const taxIds = extractTaxIdFuzzy(text)

    if (taxIds.length >= 2) {
      // 根据party参数选择
      const index = party === '购买方' ? 0 : 1
      const result = taxIds[index]

      if (result) {
        console.log(`[${party}税号] 第${index + 1}个匹配: ${result}`)
        return result
      }
    }
  } else if (field === '地址') {
    // 提取地址和电话
    const pattern = /地址[、，,电话]*[:：]\s*([^地统名开备销购项\n]{5,100})/g
    const matches = [...text.matchAll(pattern)]

    if (matches.length >= 2) {
      const index = party === '购买方' ? 0 : 1
      if (matches[index]) {
        const result = matches[index][1].trim()
        console.log(`[${party}地址] 第${index + 1}个匹配: ${result}`)
        return result
      }
    }
  } else if (field === '开户行') {
    // 提取开户行及账号
    const pattern = /开户行[及账号]*[:：]\s*([^地统名开备销购项\n]{5,100})/g
    const matches = [...text.matchAll(pattern)]

    if (matches.length >= 2) {
      const index = party === '购买方' ? 0 : 1
      if (matches[index]) {
        const result = matches[index][1].trim()
        console.log(`[${party}开户行] 第${index + 1}个匹配: ${result}`)
        return result
      }
    }
  }

  return ''
}

/**
 * 提取商品明细（简化版）
 */
export function extractItemsFuzzy(text: string): InvoiceItem[] {
  const items: InvoiceItem[] = []

  // 查找商品明细区域
  const itemMarkers = ['项目名称', '货物', '服务名称', '品名']
  let itemsStartIndex = -1

  for (const marker of itemMarkers) {
    itemsStartIndex = text.indexOf(marker)
    if (itemsStartIndex !== -1) break
  }

  if (itemsStartIndex === -1) return items

  // 提取明细区域（到"合计"为止）
  const totalIndex = text.indexOf('合计', itemsStartIndex)
  const itemsArea =
    totalIndex !== -1 ? text.substring(itemsStartIndex, totalIndex) : text.substring(itemsStartIndex, itemsStartIndex + 500)

  // 简单提取：查找所有金额模式
  const amountPattern = /([\d,]+\.?\d{0,2})/g
  let match
  while ((match = amountPattern.exec(itemsArea)) !== null && items.length < 5) {
    const amount = parseAmount(match[1])
    if (amount > 10) {
      // 过滤掉太小的数值
      items.push({
        name: '商品明细',
        specification: '',
        unit: '',
        quantity: 0,
        unitPrice: 0,
        amount: amount,
        taxRate: '',
        taxAmount: 0,
      })
    }
  }

  return items
}

/**
 * 提取校验码
 */
export function extractCheckCodeFuzzy(text: string): string {
  const patterns = [
    /校验码[:：]?\s*([0-9A-Za-z]{20,})/,
    /检验码[:：]?\s*([0-9A-Za-z]{20,})/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return match[1]
  }

  return ''
}

/**
 * 提取机器编号
 */
export function extractMachineNumberFuzzy(text: string): string {
  const patterns = [/机器编号[:：]?\s*(\d+)/, /机号[:：]?\s*(\d+)/]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return match[1]
  }

  return ''
}

/**
 * 提取备注
 */
export function extractRemarksFuzzy(text: string): string {
  const patterns = [
    /备注[:：]?\s*([^\n备销购]{2,100})/,
    /备\s*注[:：]?\s*([^\n备销购]{2,100})/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return match[1].trim()
  }

  return ''
}
