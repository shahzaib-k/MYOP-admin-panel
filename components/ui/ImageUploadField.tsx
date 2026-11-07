"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { uploadImage } from "@/services/uploadService";
import { normalizeError } from "@/utils/errorHandler";

export function ImageUploadField({
  value,
  onChange,
  error,
  disabled,
}: {
  value: string;
  onChange: (url: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      onChange(await uploadImage(file));
    } catch (err) {
      setUploadError(normalizeError(err).message);
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-slate-700">Image</span>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
      <Button
        type="button"
        variant="secondary"
        isLoading={isUploading}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {isUploading ? "Uploading..." : value.trim() ? "Replace image" : "Upload image"}
      </Button>

      {(error ?? uploadError) && (
        <p className="text-sm text-red-600" role="alert">
          {error ?? uploadError}
        </p>
      )}

      {value.trim() && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={value.trim()}
          alt="Preview"
          className="h-24 w-24 rounded-lg border border-slate-200 object-cover"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          onLoad={(event) => {
            event.currentTarget.style.display = "";
          }}
        />
      )}
    </div>
  );
}
