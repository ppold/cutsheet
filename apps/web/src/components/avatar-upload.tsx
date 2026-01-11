import { AVATAR_CONFIG } from "@cutsheet/core/features/avatar/avatar.config"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Camera, RefreshCw, Trash2, Upload } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "#components/ui/button"
import { FormError } from "#components/ui/form-error"
import { LoadingButton } from "#components/ui/loading-button"
import { Skeleton } from "#components/ui/skeleton"
import { UserAvatar } from "#components/ui/user-avatar"
import { SESSION_QUERY_KEY } from "#lib/auth-client"

interface AvatarUploadProps {
  userId: string
  avatarHash: string | null
  avatarPlaceholder: string | null
  avatarOrigin: string | null
  oauthImage: string | null
  name: string | null
}

const ACCEPTED_TYPES = AVATAR_CONFIG.upload.acceptedMimeTypes.join(",")
const MAX_SIZE_MB = AVATAR_CONFIG.upload.maxFileSize / 1024 / 1024

export function AvatarUpload({
  userId,
  avatarHash,
  avatarPlaceholder,
  avatarOrigin,
  oauthImage,
  name,
}: AvatarUploadProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [optimisticDelete, setOptimisticDelete] = useState(false)
  const [uploadFailed, setUploadFailed] = useState(false)
  const [lastFile, setLastFile] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const announcementRef = useRef<HTMLDivElement>(null)
  const prevAvatarHashRef = useRef(avatarHash)

  const announce = (message: string) => {
    if (announcementRef.current) {
      announcementRef.current.textContent = message
    }
  }

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview)
      }
    }
  }, [preview])

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/avatar", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const data = (await response.json()) as {
          message?: string
          data?: { message?: string; retryAfter?: number }
        }

        if (response.status === 429 && data.data?.retryAfter) {
          const minutes = Math.ceil(data.data.retryAfter / 60)
          throw new Error(
            `Too many uploads. Try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`
          )
        }

        throw new Error(data.data?.message || data.message || "Upload failed")
      }

      return response.json()
    },
    onSuccess: () => {
      toast.success("Avatar updated")
      announce("Avatar uploaded successfully")
      setUploadFailed(false)
      setLastFile(null)
      queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to upload avatar")
      announce(`Upload failed: ${error.message}`)
      setUploadFailed(true)
    },
    onSettled: () => {
      if (inputRef.current) {
        inputRef.current.value = ""
      }
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/avatar", {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete avatar")
      }
    },
    onMutate: () => {
      setOptimisticDelete(true)
      setPreview(null)
    },
    onSuccess: async () => {
      toast.success("Avatar removed")
      announce("Avatar removed successfully")
      await queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
      await new Promise((resolve) => setTimeout(resolve, 100))
      setOptimisticDelete(false)
    },
    onError: () => {
      toast.error("Failed to remove avatar")
      announce("Failed to remove avatar")
      setOptimisticDelete(false)
    },
  })

  useEffect(() => {
    if (
      preview &&
      avatarHash &&
      avatarHash !== prevAvatarHashRef.current &&
      !uploadMutation.isPending
    ) {
      setPreview(null)
      setOptimisticDelete(false)
    }

    prevAvatarHashRef.current = avatarHash
  }, [avatarHash, preview, uploadMutation.isPending])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      return
    }

    setFileError(null)
    setUploadFailed(false)

    const acceptedTypes = AVATAR_CONFIG.upload
      .acceptedMimeTypes as readonly string[]
    if (!acceptedTypes.includes(file.type)) {
      setFileError(
        `Invalid file type. Accepted: ${AVATAR_CONFIG.upload.acceptedMimeTypes.join(", ")}`
      )
      return
    }

    if (file.size > AVATAR_CONFIG.upload.maxFileSize) {
      setFileError(`File too large. Maximum: ${MAX_SIZE_MB}MB`)
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setPreview(objectUrl)
    setLastFile(file)
    announce("Uploading avatar...")

    uploadMutation.mutate(file)
  }

  const handleRetry = () => {
    if (lastFile) {
      setUploadFailed(false)
      announce("Retrying upload...")
      uploadMutation.mutate(lastFile)
    }
  }

  const handleCancelUpload = () => {
    setPreview(null)
    setUploadFailed(false)
    setLastFile(null)
  }

  const isLoading = uploadMutation.isPending || deleteMutation.isPending

  const displayAvatarHash = optimisticDelete ? null : avatarHash
  const displayAvatarPlaceholder =
    optimisticDelete || !avatarHash ? null : avatarPlaceholder
  const displayAvatarOrigin =
    optimisticDelete || !avatarHash ? null : avatarOrigin
  const displayOauthImage = optimisticDelete || !avatarHash ? null : oauthImage

  return (
    <div className="flex items-start gap-4">
      <div
        aria-atomic="true"
        aria-live="polite"
        className="sr-only"
        ref={announcementRef}
      />

      <div className="relative">
        {preview ? (
          <div className="size-32 overflow-hidden rounded-full ring-2 ring-border ring-offset-2 ring-offset-background">
            <img
              alt="Preview"
              className="size-full object-cover"
              height={128}
              src={preview}
              width={128}
            />
          </div>
        ) : (
          <UserAvatar
            avatarHash={displayAvatarHash}
            avatarOrigin={displayAvatarOrigin}
            avatarPlaceholder={displayAvatarPlaceholder}
            className="size-32 ring-2 ring-border ring-offset-2 ring-offset-background"
            name={name}
            oauthImage={displayOauthImage}
            size="xl"
            userId={userId}
          />
        )}

        {isLoading && !optimisticDelete && (
          // biome-ignore lint/a11y/useSemanticElements: role="status" is correct for loading overlay, <output> is for form calculations
          <div
            aria-label="Uploading"
            className="absolute inset-0 flex items-center justify-center rounded-full bg-background/80"
            role="status"
          >
            <Skeleton className="size-full rounded-full" shimmer />
            <span className="sr-only">Uploading avatar...</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <input
          accept={ACCEPTED_TYPES}
          aria-describedby="avatar-help"
          aria-label="Upload avatar image"
          className="hidden"
          disabled={isLoading}
          onChange={handleFileSelect}
          ref={inputRef}
          type="file"
        />

        <div className="flex flex-wrap gap-3">
          {uploadFailed ? (
            <>
              <LoadingButton
                isLoading={uploadMutation.isPending}
                onClick={handleRetry}
                type="button"
                variant="outline"
              >
                <RefreshCw className="mr-2 size-4" />
                Retry
              </LoadingButton>
              <Button
                onClick={handleCancelUpload}
                type="button"
                variant="ghost"
              >
                Cancel
              </Button>
            </>
          ) : (
            <>
              <LoadingButton
                isLoading={uploadMutation.isPending}
                onClick={() => inputRef.current?.click()}
                type="button"
                variant="outline"
              >
                {avatarHash ? (
                  <>
                    <Camera className="mr-2 size-4" />
                    Change
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 size-4" />
                    Upload
                  </>
                )}
              </LoadingButton>

              {avatarHash && (
                <LoadingButton
                  isLoading={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate()}
                  type="button"
                  variant="ghost"
                >
                  <Trash2 className="mr-2 size-4" />
                  Remove
                </LoadingButton>
              )}
            </>
          )}
        </div>

        <p className="text-muted-foreground text-xs" id="avatar-help">
          Max {MAX_SIZE_MB}MB
        </p>

        <FormError message={fileError} />
      </div>
    </div>
  )
}
