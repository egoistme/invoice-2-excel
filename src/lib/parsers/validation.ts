// 验证规则和置信度计算

import { InvoiceInfo } from '@/types/invoice'

/**
 * 验证税号格式
 */
export function isValidTaxId(taxId: string): boolean {
  // 15-20位字母数字组合
  return /^[0-9A-Z]{15,20}$/.test(taxId)
}

/**
 * 验证发票号码格式
 */
export function isValidInvoiceNumber(number: string): boolean {
  // 8-20位数字
  return /^\d{8,20}$/.test(number)
}

/**
 * 验证日期格式和合理性
 */
export function isValidDate(dateStr: string): boolean {
  if (!dateStr) return false

  // 格式验证
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false

  const [year, month, day] = dateStr.split('-').map(Number)

  // 范围验证
  if (year < 2000 || year > 2100) return false
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false

  return true
}

/**
 * 验证金额合理性
 */
export function isValidAmount(amount: number): boolean {
  // 金额应该大于0且小于1亿（合理范围）
  return amount > 0 && amount < 100000000
}

/**
 * 验证公司名称
 */
export function isValidCompanyName(name: string): boolean {
  // 至少2个字符，不全是数字，不以数字开头
  if (name.length < 2 || name.length > 100) return false
  if (/^\d/.test(name) || /^\d+$/.test(name)) return false
  return true
}

/**
 * 验证规则配置
 */
export interface ValidationRule {
  field: string
  validator: (value: any) => boolean
  weight: number // 权重：0-1
  required: boolean // 是否必填
}

const validationRules: ValidationRule[] = [
  {
    field: 'invoiceNumber',
    validator: isValidInvoiceNumber,
    weight: 0.9,
    required: true,
  },
  {
    field: 'date',
    validator: isValidDate,
    weight: 0.9,
    required: true,
  },
  {
    field: 'buyerTaxId',
    validator: isValidTaxId,
    weight: 0.85,
    required: true,
  },
  {
    field: 'sellerTaxId',
    validator: isValidTaxId,
    weight: 0.85,
    required: true,
  },
  {
    field: 'totalAmount',
    validator: isValidAmount,
    weight: 0.8,
    required: true,
  },
  {
    field: 'buyerName',
    validator: isValidCompanyName,
    weight: 0.7,
    required: true,
  },
  {
    field: 'sellerName',
    validator: isValidCompanyName,
    weight: 0.7,
    required: true,
  },
]

/**
 * 计算单个字段的置信度
 */
export function calculateFieldConfidence(
  field: string,
  value: any,
  extractionMethod: 'exact' | 'fuzzy' | 'fallback'
): number {
  const rule = validationRules.find((r) => r.field === field)
  if (!rule) return 0.5 // 默认置信度

  let confidence = 0.5 // 基础置信度

  // 1. 根据提取方法调整
  if (extractionMethod === 'exact') {
    confidence += 0.3 // 精确匹配
  } else if (extractionMethod === 'fuzzy') {
    confidence += 0.2 // 模糊匹配
  } else {
    confidence += 0.1 // fallback
  }

  // 2. 根据验证结果调整
  if (value && rule.validator(value)) {
    confidence += 0.2 // 验证通过
  } else {
    confidence -= 0.3 // 验证失败
  }

  return Math.max(0, Math.min(1, confidence))
}

/**
 * 计算整体置信度
 */
export function calculateOverallConfidence(invoice: InvoiceInfo): number {
  let totalWeight = 0
  let passedWeight = 0

  for (const rule of validationRules) {
    const value = (invoice as any)[rule.field]
    totalWeight += rule.weight

    if (value && rule.validator(value)) {
      // 字段存在且验证通过
      passedWeight += rule.weight
    } else if (!rule.required && !value) {
      // 非必填字段为空，不扣分
      totalWeight -= rule.weight
    }
  }

  if (totalWeight === 0) return 0

  const confidence = passedWeight / totalWeight

  console.log('=== 置信度计算 ===')
  console.log(`通过权重: ${passedWeight.toFixed(2)}`)
  console.log(`总权重: ${totalWeight.toFixed(2)}`)
  console.log(`置信度: ${(confidence * 100).toFixed(1)}%`)

  return confidence
}

/**
 * 检查是否需要人工审核
 */
export function needsManualReview(invoice: InvoiceInfo): {
  needed: boolean
  reasons: string[]
} {
  const reasons: string[] = []

  // 1. 整体置信度低
  if (invoice.confidence < 70) {
    reasons.push(`整体置信度过低 (${invoice.confidence}%)`)
  }

  // 2. 缺少关键字段
  if (!invoice.invoiceNumber) {
    reasons.push('缺少发票号码')
  }
  if (!invoice.buyerTaxId) {
    reasons.push('缺少购买方税号')
  }
  if (!invoice.sellerTaxId) {
    reasons.push('缺少销售方税号')
  }

  // 3. 金额异常
  if (invoice.totalAmount === 0) {
    reasons.push('价税合计为0')
  }
  if (invoice.totalAmount < 0) {
    reasons.push('价税合计为负数')
  }

  // 4. 数据一致性问题
  if (invoice.buyerName === invoice.sellerName && invoice.buyerName !== '') {
    reasons.push('购买方和销售方名称相同')
  }
  if (invoice.buyerTaxId === invoice.sellerTaxId && invoice.buyerTaxId !== '') {
    reasons.push('购买方和销售方税号相同')
  }

  // 5. 金额关系验证
  const calculatedTotal = invoice.amount + invoice.tax
  if (
    invoice.amount > 0 &&
    invoice.tax > 0 &&
    invoice.totalAmount > 0 &&
    Math.abs(calculatedTotal - invoice.totalAmount) > 0.1
  ) {
    reasons.push(`金额计算不匹配 (${invoice.amount} + ${invoice.tax} ≠ ${invoice.totalAmount})`)
  }

  const needed = reasons.length > 0

  if (needed) {
    console.log('⚠️  需要人工审核:')
    reasons.forEach((r) => console.log(`   - ${r}`))
  }

  return { needed, reasons }
}

/**
 * 验证发票信息完整性
 */
export function validateInvoiceInfo(invoice: InvoiceInfo): {
  isValid: boolean
  errors: string[]
  warnings: string[]
} {
  const errors: string[] = []
  const warnings: string[] = []

  // 必填字段检查
  for (const rule of validationRules.filter((r) => r.required)) {
    const value = (invoice as any)[rule.field]

    if (!value) {
      errors.push(`${rule.field} 为空`)
    } else if (!rule.validator(value)) {
      errors.push(`${rule.field} 格式错误: ${value}`)
    }
  }

  // 警告检查
  if (invoice.amount === 0 && invoice.totalAmount > 0) {
    warnings.push('合计金额为0，但价税合计不为0')
  }
  if (invoice.tax === 0 && invoice.totalAmount > 0) {
    warnings.push('税额为0')
  }
  if (!invoice.buyerAddress) {
    warnings.push('购买方地址为空')
  }
  if (!invoice.sellerAddress) {
    warnings.push('销售方地址为空')
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  }
}
