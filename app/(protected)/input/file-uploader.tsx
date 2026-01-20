"use client"

import { useState, useCallback, useEffect } from "react"
import { Upload, FileSpreadsheet, X, CheckCircle2, AlertCircle, Clock, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { recordUpload, getUploadStatus } from "./actions"

type DocumentType = "monthly_trend" | "journal" | "trial_balance" | "subsidiary"

type FileUploaderProps = {
  documentType: DocumentType
  title: string
  description: string
  clientId: string | null
  fiscalYear: number
}

type UploadStatus = "idle" | "uploading" | "pending" | "processing" | "completed" | "error"

type UploadedFile = {
  name: string
  size: number
  status: UploadStatus
  progress: number
  uploadId?: string
  recordCount?: number
  error?: string
}

export function FileUploader({
  documentType,
  title,
  description,
  clientId,
  fiscalYear,
}: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [files, setFiles] = useState<UploadedFile[]>([])

  // Poll for status updates on pending/processing files
  useEffect(() => {
    const pendingFiles = files.filter(
      (f) => f.uploadId && (f.status === "pending" || f.status === "processing")
    )

    if (pendingFiles.length === 0) return

    const interval = setInterval(async () => {
      for (const file of pendingFiles) {
        if (!file.uploadId) continue

        const status = await getUploadStatus(file.uploadId)
        if (!status) continue

        if (status.processingStatus === "completed") {
          setFiles((prev) =>
            prev.map((f) =>
              f.uploadId === file.uploadId
                ? { ...f, status: "completed", recordCount: status.recordCount ?? undefined }
                : f
            )
          )
        } else if (status.processingStatus === "error") {
          setFiles((prev) =>
            prev.map((f) =>
              f.uploadId === file.uploadId
                ? { ...f, status: "error", error: status.errorMessage ?? "処理中にエラーが発生しました" }
                : f
            )
          )
        } else if (status.processingStatus === "processing") {
          setFiles((prev) =>
            prev.map((f) =>
              f.uploadId === file.uploadId ? { ...f, status: "processing" } : f
            )
          )
        }
      }
    }, 3000) // Poll every 3 seconds

    return () => clearInterval(interval)
  }, [files])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const processFile = async (file: File) => {
    if (!clientId) {
      alert("クライアントを選択してください")
      return
    }

    const uploadedFile: UploadedFile = {
      name: file.name,
      size: file.size,
      status: "uploading",
      progress: 0,
    }

    setFiles((prev) => [...prev, uploadedFile])

    try {
      const supabase = createClient()

      // Generate unique storage path with sanitized filename
      const timestamp = Date.now()
      const fileExtension = file.name.split(".").pop() || "xlsx"
      const sanitizedName = `${timestamp}.${fileExtension}`
      const storagePath = `${clientId}/${fiscalYear}/${documentType}/${sanitizedName}`

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("uploads")
        .upload(storagePath, file, {
          cacheControl: "3600",
          upsert: false,
        })

      if (uploadError) {
        throw new Error(`ストレージへのアップロードに失敗しました: ${uploadError.message}`)
      }

      // Update progress
      setFiles((prev) =>
        prev.map((f) =>
          f.name === file.name ? { ...f, progress: 100 } : f
        )
      )

      // Record upload in DB and trigger processing
      const result = await recordUpload(
        clientId,
        fiscalYear,
        documentType,
        file.name,
        file.size,
        storagePath
      )

      if (result.success && result.uploadId) {
        setFiles((prev) =>
          prev.map((f) =>
            f.name === file.name
              ? { ...f, status: "pending", uploadId: result.uploadId }
              : f
          )
        )
      } else {
        throw new Error(result.error || "アップロードの記録に失敗しました")
      }
    } catch (error) {
      setFiles((prev) =>
        prev.map((f) =>
          f.name === file.name
            ? {
                ...f,
                status: "error",
                error: error instanceof Error ? error.message : "エラーが発生しました",
              }
            : f
        )
      )
    }
  }

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)

      const droppedFiles = Array.from(e.dataTransfer.files).filter(
        (file) =>
          file.name.endsWith(".csv") ||
          file.name.endsWith(".xlsx") ||
          file.name.endsWith(".xls")
      )

      for (const file of droppedFiles) {
        await processFile(file)
      }
    },
    [clientId, fiscalYear, documentType]
  )

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = e.target.files
      if (!selectedFiles) return

      const validFiles = Array.from(selectedFiles).filter(
        (file) =>
          file.name.endsWith(".csv") ||
          file.name.endsWith(".xlsx") ||
          file.name.endsWith(".xls")
      )

      for (const file of validFiles) {
        await processFile(file)
      }

      // Reset input
      e.target.value = ""
    },
    [clientId, fiscalYear, documentType]
  )

  const removeFile = (fileName: string) => {
    setFiles((prev) => prev.filter((f) => f.name !== fileName))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const getStatusIcon = (status: UploadStatus) => {
    switch (status) {
      case "uploading":
        return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-600" />
      case "processing":
        return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />
      case "error":
        return <AlertCircle className="h-4 w-4 text-red-600" />
      default:
        return null
    }
  }

  const getStatusText = (file: UploadedFile) => {
    switch (file.status) {
      case "uploading":
        return `アップロード中... ${file.progress}%`
      case "pending":
        return "処理待ち..."
      case "processing":
        return "データを処理中..."
      case "completed":
        return `${file.recordCount?.toLocaleString()}件のレコードを登録しました`
      case "error":
        return file.error || "エラーが発生しました"
      default:
        return ""
    }
  }

  const isDisabled = !clientId

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground">{description}</div>

      {isDisabled && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
          アップロードするには、まずクライアントを選択してください
        </div>
      )}

      {/* Drop Zone */}
      <div
        onDragOver={!isDisabled ? handleDragOver : undefined}
        onDragLeave={!isDisabled ? handleDragLeave : undefined}
        onDrop={!isDisabled ? handleDrop : undefined}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors",
          isDisabled
            ? "border-muted bg-muted/50 cursor-not-allowed"
            : isDragging
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25 hover:border-muted-foreground/50"
        )}
      >
        <Upload
          className={cn(
            "mb-4 h-10 w-10",
            isDisabled ? "text-muted-foreground/50" : "text-muted-foreground"
          )}
        />
        <p className="mb-2 text-sm font-medium">
          ファイルをドラッグ&ドロップ
        </p>
        <p className="mb-4 text-xs text-muted-foreground">または</p>
        <Button variant="outline" asChild disabled={isDisabled}>
          <label className={cn(isDisabled ? "cursor-not-allowed" : "cursor-pointer")}>
            ファイルを選択
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              disabled={isDisabled}
            />
          </label>
        </Button>
        <p className="mt-4 text-xs text-muted-foreground">
          対応形式: CSV, Excel (.xlsx, .xls)
        </p>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">アップロードファイル</h4>
          {files.map((file) => (
            <Card key={file.name}>
              <CardContent className="flex items-center gap-4 p-4">
                <FileSpreadsheet className="h-8 w-8 shrink-0 text-green-600" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium">{file.name}</p>
                    <span className="text-xs text-muted-foreground">
                      ({formatFileSize(file.size)})
                    </span>
                  </div>
                  {file.status === "uploading" && (
                    <div className="mt-2">
                      <Progress value={file.progress} className="h-1" />
                    </div>
                  )}
                  <p
                    className={cn(
                      "mt-1 flex items-center gap-1 text-xs",
                      file.status === "completed" && "text-green-600",
                      file.status === "error" && "text-red-600",
                      file.status === "pending" && "text-yellow-600",
                      file.status === "processing" && "text-blue-600",
                      file.status === "uploading" && "text-blue-600"
                    )}
                  >
                    {getStatusIcon(file.status)}
                    {getStatusText(file)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(file.name)}
                  className="shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
