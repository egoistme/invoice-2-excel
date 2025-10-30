import * as XLSX from 'xlsx'
import { InvoiceInfo } from '@/types/invoice'

// 生成Excel并下载
export function exportToExcel(invoices: InvoiceInfo[]): void {
  if (invoices.length === 0) {
    throw new Error('没有可导出的发票数据')
  }

  // 转换为表格数据
  const data = invoices.map((invoice, index) => ({
    '序号': index + 1,
    '发票代码': invoice.invoiceCode,
    '发票号码': invoice.invoiceNumber,
    '开票日期': invoice.date,
    '购买方名称': invoice.buyerName,
    '购买方税号': invoice.buyerTaxId,
    '销售方名称': invoice.sellerName,
    '销售方税号': invoice.sellerTaxId,
    '金额': invoice.amount,
    '税额': invoice.tax,
    '价税合计': invoice.totalAmount,
    '校验码': invoice.checkCode,
    '备注': invoice.remarks,
    '识别置信度': `${Math.round(invoice.confidence)}%`,
  }))

  // 创建工作表
  const worksheet = XLSX.utils.json_to_sheet(data)

  // 设置列宽
  worksheet['!cols'] = [
    { wch: 6 },  // 序号
    { wch: 15 }, // 发票代码
    { wch: 12 }, // 发票号码
    { wch: 12 }, // 开票日期
    { wch: 30 }, // 购买方名称
    { wch: 20 }, // 购买方税号
    { wch: 30 }, // 销售方名称
    { wch: 20 }, // 销售方税号
    { wch: 12 }, // 金额
    { wch: 12 }, // 税额
    { wch: 12 }, // 价税合计
    { wch: 25 }, // 校验码
    { wch: 20 }, // 备注
    { wch: 12 }, // 识别置信度
  ]

  // 创建工作簿
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '发票信息')

  // 生成文件名
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const filename = `发票汇总_${timestamp}.xlsx`

  // 导出文件
  XLSX.writeFile(workbook, filename)
}

// 生成Excel Blob（用于预览或其他用途）
export function generateExcelBlob(invoices: InvoiceInfo[]): Blob {
  if (invoices.length === 0) {
    throw new Error('没有可导出的发票数据')
  }

  // 转换为表格数据
  const data = invoices.map((invoice, index) => ({
    '序号': index + 1,
    '发票代码': invoice.invoiceCode,
    '发票号码': invoice.invoiceNumber,
    '开票日期': invoice.date,
    '购买方名称': invoice.buyerName,
    '购买方税号': invoice.buyerTaxId,
    '销售方名称': invoice.sellerName,
    '销售方税号': invoice.sellerTaxId,
    '金额': invoice.amount,
    '税额': invoice.tax,
    '价税合计': invoice.totalAmount,
    '校验码': invoice.checkCode,
    '备注': invoice.remarks,
    '识别置信度': `${Math.round(invoice.confidence)}%`,
  }))

  // 创建工作表
  const worksheet = XLSX.utils.json_to_sheet(data)

  // 设置列宽
  worksheet['!cols'] = [
    { wch: 6 },  // 序号
    { wch: 15 }, // 发票代码
    { wch: 12 }, // 发票号码
    { wch: 12 }, // 开票日期
    { wch: 30 }, // 购买方名称
    { wch: 20 }, // 购买方税号
    { wch: 30 }, // 销售方名称
    { wch: 20 }, // 销售方税号
    { wch: 12 }, // 金额
    { wch: 12 }, // 税额
    { wch: 12 }, // 价税合计
    { wch: 25 }, // 校验码
    { wch: 20 }, // 备注
    { wch: 12 }, // 识别置信度
  ]

  // 创建工作簿
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '发票信息')

  // 生成Blob
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  return new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

// 生成详细的Excel（包含商品明细）
export function exportDetailedExcel(invoices: InvoiceInfo[]): void {
  if (invoices.length === 0) {
    throw new Error('没有可导出的发票数据')
  }

  const workbook = XLSX.utils.book_new()

  // 主表：发票汇总
  const summaryData = invoices.map((invoice, index) => ({
    '序号': index + 1,
    '发票代码': invoice.invoiceCode,
    '发票号码': invoice.invoiceNumber,
    '开票日期': invoice.date,
    '购买方名称': invoice.buyerName,
    '购买方税号': invoice.buyerTaxId,
    '销售方名称': invoice.sellerName,
    '销售方税号': invoice.sellerTaxId,
    '金额': invoice.amount,
    '税额': invoice.tax,
    '价税合计': invoice.totalAmount,
    '识别置信度': `${Math.round(invoice.confidence)}%`,
  }))

  const summarySheet = XLSX.utils.json_to_sheet(summaryData)
  summarySheet['!cols'] = [
    { wch: 6 }, { wch: 15 }, { wch: 12 }, { wch: 12 },
    { wch: 30 }, { wch: 20 }, { wch: 30 }, { wch: 20 },
    { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
  ]
  XLSX.utils.book_append_sheet(workbook, summarySheet, '发票汇总')

  // 商品明细表
  const itemsData: any[] = []
  invoices.forEach((invoice, invoiceIndex) => {
    invoice.items.forEach((item, itemIndex) => {
      itemsData.push({
        '发票序号': invoiceIndex + 1,
        '发票号码': invoice.invoiceNumber,
        '商品序号': itemIndex + 1,
        '商品名称': item.name,
        '规格型号': item.specification,
        '单位': item.unit,
        '数量': item.quantity,
        '单价': item.unitPrice,
        '金额': item.amount,
        '税率': item.taxRate,
        '税额': item.taxAmount,
      })
    })
  })

  if (itemsData.length > 0) {
    const itemsSheet = XLSX.utils.json_to_sheet(itemsData)
    itemsSheet['!cols'] = [
      { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 30 },
      { wch: 15 }, { wch: 8 }, { wch: 10 }, { wch: 10 },
      { wch: 12 }, { wch: 10 }, { wch: 12 },
    ]
    XLSX.utils.book_append_sheet(workbook, itemsSheet, '商品明细')
  }

  // 生成文件名
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const filename = `发票详细信息_${timestamp}.xlsx`

  // 导出文件
  XLSX.writeFile(workbook, filename)
}
