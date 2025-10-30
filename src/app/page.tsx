'use client'

import { useState } from 'react'
import { Download, FileSpreadsheet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { FileUploader } from '@/components/FileUploader'
import { ProcessProgress } from '@/components/ProcessProgress'
import { useInvoiceStore } from '@/store/invoice-store'
import { recognizeImage } from '@/lib/ocr/tesseract'
import { isPDF, pdfToImages, extractPdfText } from '@/lib/ocr/pdf-processor'
import { fileToDataURL } from '@/lib/ocr/image-processor'
import { parseInvoiceInfo } from '@/lib/parsers/invoice-parser'
import { exportToExcel } from '@/lib/excel/generator'
import { InvoiceInfo } from '@/types/invoice'

export default function Home() {
  const { files, updateFileStatus, updateProgress, clearFiles } = useInvoiceStore()
  const [isProcessing, setIsProcessing] = useState(false)
  const [invoices, setInvoices] = useState<InvoiceInfo[]>([])

  // 开始处理所有文件
  const handleProcess = async () => {
    if (files.length === 0) {
      alert('请先上传发票文件')
      return
    }

    setIsProcessing(true)
    setInvoices([])
    updateProgress({ status: 'processing', total: files.length, current: 0 })

    const results: InvoiceInfo[] = []

    for (let i = 0; i < files.length; i++) {
      const fileResult = files[i]

      try {
        // 更新进度
        updateProgress({
          current: i + 1,
          currentFileName: fileResult.fileName,
        })

        // 更新文件状态为处理中
        updateFileStatus(fileResult.id, { status: 'processing', progress: 0 })

        // 处理文件
        let invoice: InvoiceInfo | null = null

        if (isPDF(fileResult.file)) {
          // PDF文件：先尝试直接提取文本
          updateFileStatus(fileResult.id, { status: 'processing', progress: 30 })
          const pdfText = await extractPdfText(fileResult.file)

          if (pdfText) {
            // PDF有文本层 → 直接使用正则提取（快速+准确）
            console.log(`✅ PDF文本提取成功，跳过OCR识别: ${fileResult.fileName}`)
            updateFileStatus(fileResult.id, { processingMethod: 'pdf-text' })
            invoice = parseInvoiceInfo(pdfText, 100) // 文本提取置信度100%

            // 打印解析结果
            console.log('=== 发票解析结果 ===')
            console.log('发票号码:', invoice.invoiceNumber)
            console.log('开票日期:', invoice.date)
            console.log('购买方:', invoice.buyerName)
            console.log('销售方:', invoice.sellerName)
            console.log('金额:', invoice.amount)
            console.log('税额:', invoice.tax)
            console.log('价税合计:', invoice.totalAmount)
            console.log('置信度:', invoice.confidence + '%')
            console.log('===================')
          }
        }

        // 如果需要OCR识别（图片文件 或 PDF无文本层）
        if (!invoice) {
          let images: string[] = []

          if (isPDF(fileResult.file)) {
            // PDF扫描件 → 转图片
            updateFileStatus(fileResult.id, { status: 'processing', progress: 40, processingMethod: 'ocr' })
            images = await pdfToImages(fileResult.file)
          } else {
            // 图片文件 → 直接转换
            updateFileStatus(fileResult.id, { status: 'processing', progress: 30, processingMethod: 'ocr' })
            const imageData = await fileToDataURL(fileResult.file)
            images = [imageData]
          }

          // OCR识别第一张图片
          updateFileStatus(fileResult.id, { status: 'processing', progress: 60 })
          const ocrResult = await recognizeImage(images[0])

          // 解析发票信息
          updateFileStatus(fileResult.id, { status: 'processing', progress: 80 })
          invoice = parseInvoiceInfo(ocrResult.text, ocrResult.confidence)
        }

        // 更新文件状态为成功
        if (invoice) {
          updateFileStatus(fileResult.id, {
            status: 'success',
            invoice,
            progress: 100,
          })

          results.push(invoice)
        }
      } catch (error) {
        console.error(`处理文件 ${fileResult.fileName} 失败:`, error)

        // 更新文件状态为失败
        updateFileStatus(fileResult.id, {
          status: 'error',
          error: error instanceof Error ? error.message : '未知错误',
          progress: 0,
        })
      }
    }

    // 完成处理
    updateProgress({ status: 'completed' })
    setInvoices(results)
    setIsProcessing(false)
  }

  // 导出Excel
  const handleExport = () => {
    if (invoices.length === 0) {
      alert('没有可导出的发票数据')
      return
    }

    try {
      exportToExcel(invoices)
    } catch (error) {
      console.error('导出Excel失败:', error)
      alert('导出Excel失败，请重试')
    }
  }

  // 重置
  const handleReset = () => {
    clearFiles()
    setInvoices([])
    setIsProcessing(false)
  }

  const successCount = files.filter((f) => f.status === 'success').length
  const canExport = successCount > 0 && !isProcessing

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">发票识别转Excel</h1>
          <p className="text-muted-foreground">
            批量上传发票，使用OCR识别，自动生成Excel文件
          </p>
        </div>

        {/* 使用说明 */}
        <Alert>
          <FileSpreadsheet className="h-4 w-4" />
          <AlertTitle>使用说明</AlertTitle>
          <AlertDescription>
            1. 上传发票文件（最多10张，支持JPG、PNG、PDF）<br />
            2. 点击"开始识别"按钮进行OCR识别<br />
            3. 识别完成后点击"导出Excel"下载结果
          </AlertDescription>
        </Alert>

        {/* 文件上传区域 */}
        <Card>
          <CardHeader>
            <CardTitle>上传发票</CardTitle>
            <CardDescription>
              拖拽或点击选择发票文件，支持图片和PDF格式
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FileUploader />
          </CardContent>
        </Card>

        {/* 进度展示 */}
        {files.length > 0 && <ProcessProgress />}

        {/* 操作按钮 */}
        {files.length > 0 && (
          <div className="flex gap-3 justify-center">
            {!isProcessing && successCount === 0 && (
              <Button size="lg" onClick={handleProcess} disabled={isProcessing}>
                开始识别
              </Button>
            )}

            {canExport && (
              <Button size="lg" onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" />
                导出Excel ({successCount}条数据)
              </Button>
            )}

            {!isProcessing && (
              <Button size="lg" variant="outline" onClick={handleReset}>
                重置
              </Button>
            )}
          </div>
        )}

        {/* 结果统计 */}
        {invoices.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>识别结果</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>成功识别：</span>
                  <span className="font-medium text-green-600">
                    {successCount} 条
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>识别失败：</span>
                  <span className="font-medium text-red-600">
                    {files.filter((f) => f.status === 'error').length} 条
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>平均置信度：</span>
                  <span className="font-medium">
                    {Math.round(
                      invoices.reduce((sum, inv) => sum + inv.confidence, 0) /
                        invoices.length
                    )}
                    %
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>纯前端处理，数据不会上传到服务器，请放心使用</p>
        </div>
      </div>
    </main>
  )
}
