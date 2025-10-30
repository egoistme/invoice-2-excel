'use client'

import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useInvoiceStore } from '@/store/invoice-store'
import { cn, formatFileSize } from '@/lib/utils'

const MAX_FILES = 10
const ACCEPTED_FILE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/pdf': ['.pdf'],
}

export function FileUploader() {
  const { files, addFiles, removeFile } = useInvoiceStore()

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      // 检查文件数量限制
      if (files.length + acceptedFiles.length > MAX_FILES) {
        alert(`最多只能上传${MAX_FILES}个文件`)
        return
      }

      addFiles(acceptedFiles)
    },
    [files.length, addFiles]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
    maxFiles: MAX_FILES,
    disabled: files.length >= MAX_FILES,
  })

  return (
    <div className="space-y-4">
      <Card
        {...getRootProps()}
        className={cn(
          'border-2 border-dashed p-8 text-center cursor-pointer transition-colors',
          isDragActive && 'border-primary bg-primary/5',
          files.length >= MAX_FILES && 'opacity-50 cursor-not-allowed'
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-2">
          <Upload className="w-12 h-12 text-muted-foreground" />
          <div className="space-y-1">
            <p className="text-sm font-medium">
              {isDragActive
                ? '松开鼠标上传文件'
                : '拖拽文件到这里，或点击选择文件'}
            </p>
            <p className="text-xs text-muted-foreground">
              支持 JPG、PNG、PDF 格式，最多 {MAX_FILES} 个文件
            </p>
          </div>
        </div>
      </Card>

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">
              已选择 {files.length} / {MAX_FILES} 个文件
            </p>
          </div>

          <div className="grid gap-2">
            {files.map((file) => (
              <Card
                key={file.id}
                className="flex items-center justify-between p-3"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <FileText className="w-8 h-8 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {file.fileName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.file.size)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(file.id)}
                  className="flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
