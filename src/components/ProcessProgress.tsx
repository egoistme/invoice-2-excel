'use client'

import { CheckCircle2, XCircle, Loader2, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useInvoiceStore } from '@/store/invoice-store'
import { cn } from '@/lib/utils'

export function ProcessProgress() {
  const { files, progress } = useInvoiceStore()

  if (files.length === 0) {
    return null
  }

  const progressPercentage =
    progress.total > 0 ? (progress.current / progress.total) * 100 : 0

  const successCount = files.filter((f) => f.status === 'success').length
  const errorCount = files.filter((f) => f.status === 'error').length

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">识别进度</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 总体进度 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">
              {progress.status === 'processing' && progress.currentFileName && (
                <>正在处理：{progress.currentFileName}</>
              )}
              {progress.status === 'completed' && <>识别完成</>}
              {progress.status === 'idle' && <>等待开始</>}
            </span>
            <span className="text-muted-foreground">
              {progress.current} / {progress.total}
            </span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>成功：{successCount}</span>
            <span>失败：{errorCount}</span>
          </div>
        </div>

        {/* 文件列表 */}
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {files.map((file) => (
            <div
              key={file.id}
              className={cn(
                'flex items-center gap-3 p-2 rounded-lg',
                file.status === 'processing' && 'bg-primary/5',
                file.status === 'success' && 'bg-green-50',
                file.status === 'error' && 'bg-red-50'
              )}
            >
              {/* 状态图标 */}
              {file.status === 'pending' && (
                <FileText className="w-5 h-5 text-muted-foreground" />
              )}
              {file.status === 'processing' && (
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              )}
              {file.status === 'success' && (
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              )}
              {file.status === 'error' && (
                <XCircle className="w-5 h-5 text-red-600" />
              )}

              {/* 文件信息 */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.fileName}</p>
                {file.status === 'processing' && (
                  <p className="text-xs text-muted-foreground">
                    {file.processingMethod === 'pdf-text' && 'PDF文本提取中...'}
                    {file.processingMethod === 'ocr' && 'OCR识别中...'}
                    {!file.processingMethod && '处理中...'}
                  </p>
                )}
                {file.status === 'success' && file.invoice && (
                  <p className="text-xs text-green-600">
                    识别成功 - 置信度 {Math.round(file.invoice.confidence)}%
                    {file.processingMethod === 'pdf-text' && ' (文本提取)'}
                    {file.processingMethod === 'ocr' && ' (OCR识别)'}
                  </p>
                )}
                {file.status === 'error' && (
                  <p className="text-xs text-red-600">
                    {file.error || '识别失败'}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 错误提示 */}
        {errorCount > 0 && progress.status === 'completed' && (
          <Alert variant="destructive">
            <AlertDescription>
              有 {errorCount} 个文件识别失败，已自动跳过
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
