"use client";

import { useState, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Camera, Search, Upload, X } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { compressImageToThumbnail } from "@/lib/compress-image";
import { ALL_CAMERA_MODELS } from "@/fujifilm/cameras";
import { useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ToggleButtons } from "@/components/toggle-buttons";
import type { GalleryRecipe } from "@/components/gallery-card";

const RecommendTextForm = dynamic(
  () =>
    import("@/components/recommend-text-form").then((m) => m.RecommendTextForm),
  { ssr: false },
);

interface RecommendResult {
  recommendationId: number | null;
  recipes: GalleryRecipe[];
  // Image search fields (optional)
  imagePath?: string;
  blurDataUrl?: string;
  imageWidth?: number | null;
  imageHeight?: number | null;
  // Text search fields (optional)
  queryText?: string;
}

interface RecommendUploaderProps {
  onResult: (result: RecommendResult, previewUrl: string | null) => void;
}

type Mode = "image" | "text";

export function RecommendUploader({ onResult }: RecommendUploaderProps) {
  const [mode, setMode] = useState<Mode>("image");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraModel, setCameraModel] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const t = useTranslations("recommend");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleDrop = (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  };

  const handleClearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setError(null);
  };

  const handleImageSearch = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setError(null);

    try {
      const compressed = await compressImageToThumbnail(selectedFile);

      const formData = new FormData();
      const compressedFile = new File(
        [compressed.blob],
        `recommend.${compressed.extension}`,
        { type: compressed.contentType },
      );
      formData.append("file", compressedFile);
      if (cameraModel) {
        formData.append("cameraModel", cameraModel);
      }

      const res = await fetch("/api/recommend", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? t("searchFailed"));
      }

      const result: RecommendResult = await res.json();
      // The preview URL is revoked when it leaves this component's state, so
      // the results get one of their own
      onResult(result, URL.createObjectURL(selectedFile));
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("searchFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleTextSearch = async (text: string) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/recommend/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, cameraModel: cameraModel || undefined }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? t("searchFailed"));
      }

      const result: RecommendResult = await res.json();
      onResult(result, null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("searchFailed"));
    } finally {
      setLoading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleDrop,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
    multiple: false,
    disabled: loading,
  });

  return (
    <div className="flex flex-col gap-3">
      {/* Mode tabs + camera filter */}
      <div className="flex flex-wrap items-center gap-3">
        <ToggleButtons
          label={t("title")}
          value={mode}
          options={[
            {
              value: "image",
              label: t("image"),
              icon: <Upload className="h-4 w-4" />,
            },
            {
              value: "text",
              label: t("text"),
              icon: <Search className="h-4 w-4" />,
            },
          ]}
          onChange={setMode}
        />

        <div className="relative">
          <Camera className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <select
            aria-label={t("cameraFilter")}
            value={cameraModel}
            onChange={(e) => setCameraModel(e.target.value)}
            className="h-8 appearance-none rounded-lg border border-border bg-background pl-8 pr-8 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">{t("allCameras")}</option>
            {ALL_CAMERA_MODELS.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </div>
      </div>

      {mode === "image" ? (
        selectedFile && previewUrl ? (
          <div className="flex flex-col gap-3">
            <div className="relative overflow-hidden rounded-lg border border-border bg-muted">
              <Image
                src={previewUrl}
                alt="Selected image"
                width={400}
                height={300}
                className="mx-auto max-h-64 w-auto object-contain"
                unoptimized
              />
              <span className="absolute right-2 top-2">
                <IconButton
                  label={t("removePhoto")}
                  icon={<X className="h-4 w-4" />}
                  size="sm"
                  isDisabled={loading}
                  onClick={handleClearImage}
                />
              </span>
            </div>
            <Button
              label={t("searchSimilar")}
              icon={<Search className="h-4 w-4" />}
              variant="primary"
              size="lg"
              width="100%"
              isLoading={loading}
              onClick={() => void handleImageSearch()}
            />
          </div>
        ) : (
          <div
            {...getRootProps()}
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 cursor-pointer transition-all ${
              isDragActive
                ? "border-foreground bg-muted scale-[1.01]"
                : "border-border hover:border-foreground/30 hover:bg-muted/50"
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="h-10 w-10 mb-4 text-muted-foreground" />
            <p className="text-sm text-foreground mb-1">
              {t("uploadPhoto")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("uploaderFormats")}
            </p>
          </div>
        )
      ) : (
        <RecommendTextForm
          isLoading={loading}
          onSearch={(text) => void handleTextSearch(text)}
        />
      )}

      {error && <Banner status="error" title={error} />}
    </div>
  );
}

export type { RecommendResult };
