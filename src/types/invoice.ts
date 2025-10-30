// 发票信息接口
export interface InvoiceInfo {
  // 基础信息
  invoiceCode: string // 发票代码
  invoiceNumber: string // 发票号码
  date: string // 开票日期
  amount: number // 金额
  tax: number // 税额
  totalAmount: number // 价税合计

  // 购买方信息
  buyerName: string // 购买方名称
  buyerTaxId: string // 购买方纳税人识别号
  buyerAddress: string // 购买方地址电话
  buyerBank: string // 购买方开户行及账号

  // 销售方信息
  sellerName: string // 销售方名称
  sellerTaxId: string // 销售方纳税人识别号
  sellerAddress: string // 销售方地址电话
  sellerBank: string // 销售方开户行及账号

  // 商品明细
  items: InvoiceItem[]

  // 其他信息
  checkCode: string // 校验码
  machineNumber: string // 机器编号
  remarks: string // 备注
  confidence: number // 识别置信度
}

// 商品明细接口
export interface InvoiceItem {
  name: string // 商品名称
  specification: string // 规格型号
  unit: string // 单位
  quantity: number // 数量
  unitPrice: number // 单价
  amount: number // 金额
  taxRate: string // 税率
  taxAmount: number // 税额
}

// 文件处理状态
export type FileStatus = 'pending' | 'processing' | 'success' | 'error'

// 文件处理结果
export interface FileResult {
  id: string
  file: File
  fileName: string
  status: FileStatus
  invoice?: InvoiceInfo
  error?: string
  progress: number
  processingMethod?: 'pdf-text' | 'ocr' // 处理方式：PDF文本提取 或 OCR识别
}

// 处理进度信息
export interface ProcessProgress {
  total: number
  current: number
  currentFileName: string
  status: 'idle' | 'processing' | 'completed' | 'error'
}

// OCR识别结果
export interface OCRResult {
  text: string
  confidence: number
}
