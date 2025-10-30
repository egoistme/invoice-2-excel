import { InvoiceInfo, InvoiceItem } from '@/types/invoice'
import { formatDate, parseAmount } from '@/lib/utils'

// 从OCR文本中解析发票信息
export function parseInvoiceInfo(text: string, confidence: number): InvoiceInfo {
  const lines = text.split('\n').filter((line) => line.trim())

  return {
    // 基础信息
    invoiceCode: extractInvoiceCode(lines),
    invoiceNumber: extractInvoiceNumber(lines),
    date: extractDate(lines),
    amount: extractAmount(lines, '金额'),
    tax: extractAmount(lines, '税额'),
    totalAmount: extractAmount(lines, '价税合计'),

    // 购买方信息
    buyerName: extractBuyerSellerInfo(lines, '购买方', '名称'),
    buyerTaxId: extractBuyerSellerInfo(lines, '购买方', '纳税人识别号'),
    buyerAddress: extractBuyerSellerInfo(lines, '购买方', '地址'),
    buyerBank: extractBuyerSellerInfo(lines, '购买方', '开户行'),

    // 销售方信息
    sellerName: extractBuyerSellerInfo(lines, '销售方', '名称'),
    sellerTaxId: extractBuyerSellerInfo(lines, '销售方', '纳税人识别号'),
    sellerAddress: extractBuyerSellerInfo(lines, '销售方', '地址'),
    sellerBank: extractBuyerSellerInfo(lines, '销售方', '开户行'),

    // 商品明细
    items: extractItems(lines),

    // 其他信息
    checkCode: extractCheckCode(lines),
    machineNumber: extractMachineNumber(lines),
    remarks: extractRemarks(lines),
    confidence,
  }
}

// 提取发票代码
function extractInvoiceCode(lines: string[]): string {
  const patterns = [
    /发票代码[:：\s]*(\d{10,12})/,
    /代码[:：\s]*(\d{10,12})/,
    /[Cc]ode[:：\s]*(\d{10,12})/,
  ]

  for (const line of lines) {
    for (const pattern of patterns) {
      const match = line.match(pattern)
      if (match) return match[1]
    }
  }

  return ''
}

// 提取发票号码
function extractInvoiceNumber(lines: string[]): string {
  const patterns = [
    /发票号码[:：\s]*(\d{8})/,
    /号码[:：\s]*(\d{8})/,
    /[Nn]o\.?[:：\s]*(\d{8})/,
  ]

  for (const line of lines) {
    for (const pattern of patterns) {
      const match = line.match(pattern)
      if (match) return match[1]
    }
  }

  return ''
}

// 提取日期
function extractDate(lines: string[]): string {
  const patterns = [
    /开票日期[:：\s]*(\d{4}年\d{1,2}月\d{1,2}日)/,
    /日期[:：\s]*(\d{4}年\d{1,2}月\d{1,2}日)/,
    /开票日期[:：\s]*(\d{4}-\d{1,2}-\d{1,2})/,
    /日期[:：\s]*(\d{4}-\d{1,2}-\d{1,2})/,
    /(\d{4}年\d{1,2}月\d{1,2}日)/,
  ]

  for (const line of lines) {
    for (const pattern of patterns) {
      const match = line.match(pattern)
      if (match) return formatDate(match[1])
    }
  }

  return ''
}

// 提取金额
function extractAmount(lines: string[], keyword: string): number {
  const patterns = [
    new RegExp(`${keyword}[:：\\s]*[¥￥]?\\s*([\\d,]+\\.?\\d*)`, 'i'),
    new RegExp(`${keyword}[:：\\s]*\\(?[¥￥]?\\s*([\\d,]+\\.?\\d*)`, 'i'),
  ]

  for (const line of lines) {
    for (const pattern of patterns) {
      const match = line.match(pattern)
      if (match) {
        const amount = parseAmount(match[1])
        if (amount > 0) return amount
      }
    }
  }

  return 0
}

// 提取购买方/销售方信息
function extractBuyerSellerInfo(
  lines: string[],
  party: string,
  field: string
): string {
  const fullText = lines.join('\n')

  // 查找包含party的索引
  const partyIndex = lines.findIndex((line) => line.includes(party))
  if (partyIndex === -1) return ''

  // 从party开始向后查找field信息
  const searchLines = lines.slice(partyIndex, partyIndex + 10)

  for (const line of searchLines) {
    if (line.includes(field)) {
      const parts = line.split(/[:：]/)
      if (parts.length > 1) {
        return parts[1].trim()
      }
    }
  }

  // 尝试使用正则匹配
  const pattern = new RegExp(`${party}[^${field}]*${field}[:：\\s]*([^\\n]+)`)
  const match = fullText.match(pattern)
  if (match) return match[1].trim()

  return ''
}

// 提取商品明细
function extractItems(lines: string[]): InvoiceItem[] {
  const items: InvoiceItem[] = []

  // 查找商品明细区域
  const itemsStartIndex = lines.findIndex(
    (line) => line.includes('货物') || line.includes('服务名称') || line.includes('项目名称')
  )

  if (itemsStartIndex === -1) return items

  // 从商品明细开始区域提取数据
  const itemLines = lines.slice(itemsStartIndex + 1, itemsStartIndex + 20)

  for (const line of itemLines) {
    // 简单的行解析（实际情况可能需要更复杂的逻辑）
    const amountMatch = line.match(/([\\d,]+\\.\\d{2})/)
    if (amountMatch && line.length > 10) {
      items.push({
        name: line.substring(0, 30).trim(),
        specification: '',
        unit: '',
        quantity: 0,
        unitPrice: 0,
        amount: parseAmount(amountMatch[1]),
        taxRate: '',
        taxAmount: 0,
      })
    }

    // 如果已经找到足够的项目，停止
    if (items.length >= 5) break
  }

  return items
}

// 提取校验码
function extractCheckCode(lines: string[]): string {
  const patterns = [
    /校验码[:：\s]*([0-9A-Za-z]{20,})/,
    /[Cc]heck[Cc]ode[:：\s]*([0-9A-Za-z]{20,})/,
  ]

  for (const line of lines) {
    for (const pattern of patterns) {
      const match = line.match(pattern)
      if (match) return match[1]
    }
  }

  return ''
}

// 提取机器编号
function extractMachineNumber(lines: string[]): string {
  const patterns = [
    /机器编号[:：\s]*(\d+)/,
    /机号[:：\s]*(\d+)/,
    /[Mm]achine[Nn]o\.?[:：\s]*(\d+)/,
  ]

  for (const line of lines) {
    for (const pattern of patterns) {
      const match = line.match(pattern)
      if (match) return match[1]
    }
  }

  return ''
}

// 提取备注
function extractRemarks(lines: string[]): string {
  const remarkIndex = lines.findIndex((line) => line.includes('备注'))

  if (remarkIndex !== -1 && remarkIndex < lines.length - 1) {
    return lines[remarkIndex + 1].trim()
  }

  return ''
}
