import { InvoiceInfo, InvoiceItem } from '@/types/invoice'
import { formatDate, parseAmount } from '@/lib/utils'
import { preprocessOCRText, cleanAmountContext } from './ocr-normalizer'
import {
  extractInvoiceCodeFuzzy,
  extractInvoiceNumberFuzzy,
  extractDateFuzzy,
  extractAmountFuzzy,
  extractBuyerSellerInfoFuzzy,
  extractItemsFuzzy,
  extractCheckCodeFuzzy,
  extractMachineNumberFuzzy,
  extractRemarksFuzzy,
} from './fuzzy-matcher'
import { calculateOverallConfidence, needsManualReview, validateInvoiceInfo } from './validation'

// 从OCR文本中解析发票信息（双路由：PDF文本 vs OCR）
export function parseInvoiceInfo(
  text: string,
  confidence: number,
  sourceType: 'pdf-text' | 'ocr' = 'pdf-text'
): InvoiceInfo {
  console.log(`=== 解析模式: ${sourceType === 'ocr' ? 'OCR模糊匹配' : 'PDF精确匹配'} ===`)

  if (sourceType === 'ocr') {
    // OCR专用处理：预处理→模糊匹配→验证
    return parseInvoiceInfoOCR(text, confidence)
  } else {
    // PDF文本处理：现有精确匹配逻辑
    return parseInvoiceInfoPDF(text, confidence)
  }
}

// OCR专用解析（模糊匹配）
function parseInvoiceInfoOCR(text: string, ocrConfidence: number): InvoiceInfo {
  console.log('=== OCR模糊匹配解析开始 ===')

  // 预处理：归一化+去空格
  const preprocessed = preprocessOCRText(text)

  // 对金额相关文本进行额外清理（移除括号、版权符号等干扰）
  const cleanedForAmount = cleanAmountContext(preprocessed.normalized)

  // 使用去空格版本进行模糊匹配
  const invoice: InvoiceInfo = {
    // 基础信息
    invoiceCode: extractInvoiceCodeFuzzy(preprocessed.noSpace),
    invoiceNumber: extractInvoiceNumberFuzzy(preprocessed.noSpace),
    date: extractDateFuzzy(preprocessed.normalized),
    amount: extractAmountFuzzy(cleanedForAmount, '合计'),
    tax: extractAmountFuzzy(cleanedForAmount, '税额'),
    totalAmount: extractAmountFuzzy(cleanedForAmount, '价税合计'),

    // 购买方信息
    buyerName: extractBuyerSellerInfoFuzzy(preprocessed.noSpace, '购买方', '名称'),
    buyerTaxId: extractBuyerSellerInfoFuzzy(preprocessed.normalized, '购买方', '纳税人识别号'),
    buyerAddress: extractBuyerSellerInfoFuzzy(preprocessed.normalized, '购买方', '地址'),
    buyerBank: extractBuyerSellerInfoFuzzy(preprocessed.normalized, '购买方', '开户行'),

    // 销售方信息
    sellerName: extractBuyerSellerInfoFuzzy(preprocessed.noSpace, '销售方', '名称'),
    sellerTaxId: extractBuyerSellerInfoFuzzy(preprocessed.normalized, '销售方', '纳税人识别号'),
    sellerAddress: extractBuyerSellerInfoFuzzy(preprocessed.normalized, '销售方', '地址'),
    sellerBank: extractBuyerSellerInfoFuzzy(preprocessed.normalized, '销售方', '开户行'),

    // 商品明细
    items: extractItemsFuzzy(preprocessed.normalized),

    // 其他信息
    checkCode: extractCheckCodeFuzzy(preprocessed.noSpace),
    machineNumber: extractMachineNumberFuzzy(preprocessed.noSpace),
    remarks: extractRemarksFuzzy(preprocessed.normalized),
    confidence: ocrConfidence,
  }

  // 计算综合置信度
  const overallConfidence = calculateOverallConfidence(invoice)
  invoice.confidence = Math.round(overallConfidence * 100)

  // 验证
  const validation = validateInvoiceInfo(invoice)
  if (!validation.isValid) {
    console.log('❌ 验证失败:')
    validation.errors.forEach((e) => console.log(`   - ${e}`))
  }
  if (validation.warnings.length > 0) {
    console.log('⚠️  警告:')
    validation.warnings.forEach((w) => console.log(`   - ${w}`))
  }

  // 检查是否需要人工审核
  const review = needsManualReview(invoice)

  console.log('=== OCR字段提取详情 ===')
  console.log('发票代码:', invoice.invoiceCode || '❌ 未提取')
  console.log('发票号码:', invoice.invoiceNumber || '❌ 未提取')
  console.log('开票日期:', invoice.date || '❌ 未提取')
  console.log('合计金额:', invoice.amount || '❌ 未提取')
  console.log('税额:', invoice.tax || '❌ 未提取')
  console.log('价税合计:', invoice.totalAmount || '❌ 未提取')
  console.log('购买方名称:', invoice.buyerName || '❌ 未提取')
  console.log('购买方税号:', invoice.buyerTaxId || '❌ 未提取')
  console.log('销售方名称:', invoice.sellerName || '❌ 未提取')
  console.log('销售方税号:', invoice.sellerTaxId || '❌ 未提取')
  console.log('综合置信度:', invoice.confidence + '%')
  console.log('===================')

  return invoice
}

// PDF文本专用解析（精确匹配）
function parseInvoiceInfoPDF(text: string, confidence: number): InvoiceInfo {
  // 创建两个版本的文本：
  // 1. 去掉所有空格的版本（用于关键词匹配）
  const noSpaceText = text.replace(/\s+/g, '')
  // 2. 保留单个空格的版本（用于提取结果值）
  const normalizedText = text.replace(/\s+/g, ' ')

  console.log('=== 开始解析发票信息 ===')
  console.log('原始文本长度:', text.length)
  console.log('去空格后长度:', noSpaceText.length)

  const result = {
    // 基础信息
    invoiceCode: extractInvoiceCode(noSpaceText),
    invoiceNumber: extractInvoiceNumber(noSpaceText),
    date: extractDate(noSpaceText),
    amount: extractAmount(noSpaceText, '合计'),
    tax: extractAmount(noSpaceText, '税额'),
    totalAmount: extractAmount(noSpaceText, '价税合计'),

    // 购买方信息
    buyerName: extractBuyerSellerInfo(noSpaceText, '购买方', '名称'),
    buyerTaxId: extractBuyerSellerInfo(noSpaceText, '购买方', '纳税人识别号'),
    buyerAddress: extractBuyerSellerInfo(noSpaceText, '购买方', '地址'),
    buyerBank: extractBuyerSellerInfo(noSpaceText, '购买方', '开户行'),

    // 销售方信息
    sellerName: extractBuyerSellerInfo(noSpaceText, '销售方', '名称'),
    sellerTaxId: extractBuyerSellerInfo(noSpaceText, '销售方', '纳税人识别号'),
    sellerAddress: extractBuyerSellerInfo(noSpaceText, '销售方', '地址'),
    sellerBank: extractBuyerSellerInfo(noSpaceText, '销售方', '开户行'),

    // 商品明细
    items: extractItems(normalizedText),

    // 其他信息
    checkCode: extractCheckCode(noSpaceText),
    machineNumber: extractMachineNumber(noSpaceText),
    remarks: extractRemarks(normalizedText),
    confidence,
  }

  console.log('=== 字段提取详情 ===')
  console.log('发票代码:', result.invoiceCode || '❌ 未提取')
  console.log('发票号码:', result.invoiceNumber || '❌ 未提取')
  console.log('开票日期:', result.date || '❌ 未提取')
  console.log('合计金额:', result.amount || '❌ 未提取')
  console.log('税额:', result.tax || '❌ 未提取')
  console.log('价税合计:', result.totalAmount || '❌ 未提取')
  console.log('购买方名称:', result.buyerName || '❌ 未提取')
  console.log('购买方税号:', result.buyerTaxId || '❌ 未提取')
  console.log('销售方名称:', result.sellerName || '❌ 未提取')
  console.log('销售方税号:', result.sellerTaxId || '❌ 未提取')
  console.log('===================')

  return result
}

// 提取发票代码
function extractInvoiceCode(text: string): string {
  const patterns = [
    /发票代码[:：]?(\d{10,12})/,
    /代码[:：]?(\d{10,12})/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return match[1]
  }

  return ''
}

// 提取发票号码
function extractInvoiceNumber(text: string): string {
  const patterns = [
    /发票号码[:：]?(\d{8,20})/,  // 支持8-20位数字
    /号码[:：]?(\d{8,20})/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return match[1]
  }

  return ''
}

// 提取日期
function extractDate(text: string): string {
  const patterns = [
    /开票日期[:：]?(\d{4}年\d{1,2}月\d{1,2}日)/,
    /日期[:：]?(\d{4}年\d{1,2}月\d{1,2}日)/,
    /开票日期[:：]?(\d{4}-\d{1,2}-\d{1,2})/,
    /日期[:：]?(\d{4}-\d{1,2}-\d{1,2})/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return formatDate(match[1])
  }

  return ''
}

// 提取金额
function extractAmount(text: string, keyword: string): number {
  // 特殊处理：合计XXX¥YYY¥ 格式（第1个=合计金额，第2个=税额）
  if (keyword === '合计' || keyword === '税额') {
    const specialPattern = /合计[^¥]*?(\d+\.\d{2})¥[^¥]*?(\d+\.\d{2})¥/
    const match = text.match(specialPattern)

    if (match) {
      const amount1 = parseAmount(match[1])
      const amount2 = parseAmount(match[2])

      if (keyword === '合计') {
        console.log(`[合计金额] 特殊格式: ${amount1}`)
        return amount1
      } else if (keyword === '税额') {
        console.log(`[税额] 特殊格式: ${amount2}`)
        return amount2
      }
    }
  }

  // 通用模式
  const patterns = [
    // 格式1: 关键词 + 数字 + ¥ (如: 合计945.29¥)
    new RegExp(`${keyword}[^\\d]*?([\\d,]+\\.\\d{2})[¥￥]`),
    // 格式2: 关键词 + ¥ + 数字 (如: 价税合计¥973.65)
    new RegExp(`${keyword}[:：]?[¥￥]?([\\d,]+\\.\\d{2})`),
    // 格式3: 关键词 + 数字 (如: 税额28.36)
    new RegExp(`${keyword}[:：]?([\\d,]+\\.\\d{2})`),
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      const amount = parseAmount(match[1])
      if (amount > 0) {
        console.log(`[${keyword}] 通用格式: ${amount}`)
        return amount
      }
    }
  }

  console.log(`[${keyword}] ❌ 未匹配`)
  return 0
}

// 提取购买方/销售方信息（全局匹配策略）
function extractBuyerSellerInfo(text: string, party: string, field: string): string {
  // 策略：提取所有匹配，按出现顺序分配
  // 通常：第1个 = 购买方，第2个 = 销售方

  if (field === '名称') {
    // 提取所有"名称："后的内容
    const pattern = /名称[:：]([^名统地开备销购项]+?)(?=名称|统一|地址|开户|备注|销售方|购买方|项目|$)/g
    const matches = [...text.matchAll(pattern)]

    console.log(`[名称提取] 找到 ${matches.length} 个匹配`)

    if (matches.length === 0) return ''

    // 根据party参数选择
    const index = party === '购买方' ? 0 : 1

    if (matches[index]) {
      let result = matches[index][1].trim()
      result = result.replace(/[:：、，,]+$/, '')

      // 验证：名称不能以数字开头或全是数字
      if (result.length > 0 && result.length < 100 && !/^\d/.test(result) && !/^\d+$/.test(result)) {
        console.log(`[${party}名称] 第${index + 1}个匹配: ${result}`)
        return result
      }
    }
  } else if (field.includes('识别号')) {
    // 提取所有税号（15-20位字母数字）
    const patterns = [
      /统一社会信用代码\/纳税人识别号[:：]([0-9A-Z]{15,20})/gi,
      /纳税人识别号[:：]([0-9A-Z]{15,20})/gi,
      /识别号[:：]([0-9A-Z]{15,20})/gi,
      /([0-9A-Z]{15,20})/g,  // fallback: 直接匹配15-20位
    ]

    for (const pattern of patterns) {
      const matches = [...text.matchAll(pattern)]

      if (matches.length >= 2) {
        console.log(`[税号提取] 找到 ${matches.length} 个匹配`)

        // 根据party参数选择
        const index = party === '购买方' ? 0 : 1

        if (matches[index]) {
          const result = matches[index][1].trim()

          // 验证：15-20位
          if (result.length >= 15 && result.length <= 20) {
            console.log(`[${party}税号] 第${index + 1}个匹配: ${result}`)
            return result
          }
        }
      }
    }
  }

  return ''
}

// 提取商品明细
function extractItems(text: string): InvoiceItem[] {
  const items: InvoiceItem[] = []

  // 查找商品明细区域
  const itemMarkers = ['项目名称', '货物', '服务名称']
  let itemsStartIndex = -1

  for (const marker of itemMarkers) {
    itemsStartIndex = text.indexOf(marker)
    if (itemsStartIndex !== -1) break
  }

  if (itemsStartIndex === -1) return items

  // 提取明细区域（到"合计"为止）
  const totalIndex = text.indexOf('合计', itemsStartIndex)
  const itemsArea = totalIndex !== -1
    ? text.substring(itemsStartIndex, totalIndex)
    : text.substring(itemsStartIndex, itemsStartIndex + 500)

  // 简单提取：查找所有金额模式
  const amountPattern = /([\\d,]+\\.\\d{2})/g
  let match
  while ((match = amountPattern.exec(itemsArea)) !== null && items.length < 5) {
    const amount = parseAmount(match[1])
    if (amount > 0) {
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

// 提取校验码
function extractCheckCode(text: string): string {
  const pattern = /校验码[:：]?([0-9A-Za-z]{20,})/
  const match = text.match(pattern)
  return match ? match[1] : ''
}

// 提取机器编号
function extractMachineNumber(text: string): string {
  const patterns = [
    /机器编号[:：]?(\d+)/,
    /机号[:：]?(\d+)/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return match[1]
  }

  return ''
}

// 提取备注
function extractRemarks(text: string): string {
  const remarkPattern = /备注[:：]?([^\n备销购]{2,100})/
  const match = text.match(remarkPattern)
  return match ? match[1].trim() : ''
}
