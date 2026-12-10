import { motion } from "framer-motion";
import { Film, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { formatBytes } from "../services/api";

const ALLOWED_EXTENSIONS = [".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4v"];

interface VideoUploaderProps {
  onFileSelected: (file: File) => void;
  uploading: boolean;
  uploadProgress: number;
  currentFilename?: string | null;
  currentSizeBytes?: number;
  maxUploadMb?: number;
  disabled?: boolean;
}

export function VideoUploader({
  onFileSelected,
  uploading,
  uploadProgress,
  currentFilename,
  currentSizeBytes = 0,
  maxUploadMb = 500,
  disabled = false,
}: VideoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file || disabled || uploading) return;
    const lower = file.name.toLowerCase();
    const validExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      setLocalError(
        `Unsupported format. Please choose ${ALLOWED_EXTENSIONS.join(", ")}.`
      );
      return;
    }
    if (file.size > maxUploadMb * 1024 * 1024) {
      setLocalError(`File exceeds ${maxUploadMb} MB studio limit.`);
      return;
    }
    setLocalError(null);
    onFileSelected(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div>
      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !uploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => !disabled && !uploading && inputRef.current?.click()}
        animate={{
          scale: dragging ? 1.01 : 1,
          borderColor: dragging
            ? "rgba(34, 211, 238, 0.75)"
            : "rgba(248, 250, 252, 0.16)",
        }}
        className={`glass-panel group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
          disabled ? "cursor-not-allowed opacity-60" : "hover:border-[#8B5CF6]/60"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_EXTENSIONS.join(",")}
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6]/30 via-[#EC4899]/20 to-[#22D3EE]/30 ring-1 ring-white/15 transition group-hover:scale-105">
          {currentFilename ? (
            <Film className="h-7 w-7 text-[#22D3EE]" />
          ) : (
            <UploadCloud className="h-7 w-7 text-[#8B5CF6]" />
          )}
        </div>

        {uploading ? (
          <div className="w-full max-w-xs">
            <p className="text-sm font-semibold text-[#F8FAFC]">
              Uploading video... {uploadProgress}%
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        ) : currentFilename ? (
          <div>
            <p className="font-display text-base font-semibold text-[#F8FAFC]">
              {currentFilename}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              {formatBytes(currentSizeBytes)} • Drop or click to replace source video
            </p>
          </div>
        ) : (
          <div>
            <p className="font-display text-base font-semibold text-[#F8FAFC]">
              Drag & drop your video here, or{" "}
              <span className="text-[#22D3EE] underline decoration-[#22D3EE]/40 underline-offset-4">
                browse files
              </span>
            </p>
            <p className="mt-1.5 text-xs text-slate-400">
              Supports MP4, MOV, MKV, WEBM, AVI up to {maxUploadMb} MB
            </p>
          </div>
        )}
      </motion.div>

      {localError && (
        <p className="mt-2 text-xs font-medium text-[#EC4899]">{localError}</p>
      )}
    </div>
  );
}
