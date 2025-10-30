import { create } from 'zustand'
import { FileResult, ProcessProgress } from '@/types/invoice'

interface InvoiceStore {
  // 文件列表
  files: FileResult[]

  // 处理进度
  progress: ProcessProgress

  // 操作方法
  addFiles: (files: File[]) => void
  removeFile: (id: string) => void
  clearFiles: () => void

  // 更新文件状态
  updateFileStatus: (id: string, updates: Partial<FileResult>) => void

  // 更新进度
  updateProgress: (updates: Partial<ProcessProgress>) => void

  // 重置状态
  reset: () => void
}

const initialProgress: ProcessProgress = {
  total: 0,
  current: 0,
  currentFileName: '',
  status: 'idle',
}

export const useInvoiceStore = create<InvoiceStore>((set) => ({
  files: [],
  progress: initialProgress,

  addFiles: (newFiles) =>
    set((state) => {
      const existingIds = new Set(state.files.map(f => f.id))
      const uniqueFiles = newFiles
        .filter(file => !Array.from(existingIds).some(id =>
          state.files.find(f => f.id === id)?.fileName === file.name
        ))
        .map((file) => ({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          fileName: file.name,
          status: 'pending' as const,
          progress: 0,
        }))

      return {
        files: [...state.files, ...uniqueFiles],
        progress: {
          ...state.progress,
          total: state.files.length + uniqueFiles.length,
        },
      }
    }),

  removeFile: (id) =>
    set((state) => ({
      files: state.files.filter((f) => f.id !== id),
      progress: {
        ...state.progress,
        total: state.files.filter((f) => f.id !== id).length,
      },
    })),

  clearFiles: () =>
    set({
      files: [],
      progress: initialProgress,
    }),

  updateFileStatus: (id, updates) =>
    set((state) => ({
      files: state.files.map((f) =>
        f.id === id ? { ...f, ...updates } : f
      ),
    })),

  updateProgress: (updates) =>
    set((state) => ({
      progress: { ...state.progress, ...updates },
    })),

  reset: () =>
    set({
      files: [],
      progress: initialProgress,
    }),
}))
