'use client'

import { useState, useRef } from 'react'

interface FileUploadProps {
  onFileUpload?: (file: { url: string; type: string; name: string }) => void
  onError?: (error: string) => void
}

export default function FileUpload({ onFileUpload, onError }: FileUploadProps) {
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        onError?.(data.error || 'Erro ao enviar arquivo')
        return
      }

      onFileUpload?.(data)

      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'Erro ao enviar arquivo')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,application/pdf"
        onChange={handleFileSelect}
        disabled={uploading}
        className="hidden"
        aria-label="Upload file"
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-lg font-medium transition text-sm"
        title="Anexar arquivo (JPG, PNG, PDF)"
      >
        {uploading ? '⏳' : '📎'}
      </button>
    </div>
  )
}
