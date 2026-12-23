"use client";

import { useState, useCallback, useEffect } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { AppDialog } from "@/components/app-dialog";
import { ImageDropzone } from "@/components/image-dropzone";
import { RecipeSettings } from "@/components/recipe-settings";
import { useUserInteractions } from "@/contexts/user-interactions-context";
import { toast } from "sonner";
import { useUser } from "@/hooks/use-user";
import { isRafFile, extractJpegFromRaf } from "@/lib/raf-parser";
import { shareRecipe } from "@/lib/share-recipe";
import { compressImageToThumbnail } from "@/lib/compress-image";
import { generateRecipeSlug } from "@/lib/slug";
import { Upload, X, Star } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { FujifilmRecipe } from "@/fujifilm/recipe";
import type { FujifilmSimulation } from "@/fujifilm/simulation";
import type { RecipeSettingsRecipe } from "@/components/recipe-settings";

interface PhotoEntry {
  id: string;
  file: File | Blob;
  previewUrl: string;
  isPrimary: boolean;
}

interface UploadRecipeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadRecipeModal({
  open,
  onOpenChange,
}: UploadRecipeModalProps) {
  const router = useRouter();
  const { user, profile, refreshProfile } = useUser();
  const { promptLogin } = useUserInteractions();
  const t = useTranslations("upload");
  const [photos, setPhotos] = useState<PhotoEntry[]>([]);
  const [recipe, setRecipe] = useState<FujifilmRecipe | null>(null);
  const [uploading, setUploading] = useState(false);
  const [simulation, setSimulation] = useState<FujifilmSimulation | null>(
    null,
  );
  const [cameraModel, setCameraModel] = useState<string | null>(null);
  const [lensModel, setLensModel] = useState<string | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState<boolean | null>(null);
  const [termsChecked, setTermsChecked] = useState(false);
  const [agreeingToTerms, setAgreeingToTerms] = useState(false);

  const MAX_PHOTOS = 5;

  const resetState = useCallback(() => {
    photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPhotos([]);
    setRecipe(null);
    setSimulation(null);
    setCameraModel(null);
    setLensModel(null);
  }, [photos]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        resetState();
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange, resetState],
  );

  const checkTermsAgreement = useCallback(async () => {
    if (agreedToTerms !== null) return agreedToTerms;
    const latest = profile?.agreedToTerms ? profile : await refreshProfile();
    if (!latest) {
      toast.error(t("uploadFailed"));
      return false;
    }
    setAgreedToTerms(latest.agreedToTerms);
    return latest.agreedToTerms;
  }, [agreedToTerms, profile, refreshProfile, t]);

  const handleAgreeToTerms = useCallback(async () => {
    setAgreeingToTerms(true);
    try {
      const formData = new FormData();
      formData.set("agreed_to_terms", "true");
      const res = await fetch("/api/profile", { method: "PUT", body: formData });
      if (res.ok) {
        setAgreedToTerms(true);
        setTermsChecked(false);
        void refreshProfile();
      } else {
        toast.error(t("failedToSaveAgreement"));
      }
    } catch {
      toast.error(t("failedToSaveAgreement"));
    } finally {
      setAgreeingToTerms(false);
    }
  }, [t, refreshProfile]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const currentCount = photos.length;
      const slotsAvailable = MAX_PHOTOS - currentCount;

      if (slotsAvailable <= 0) {
        toast.error(t("maxPhotosReached"));
        return;
      }

      const filesToProcess = acceptedFiles.slice(0, slotsAvailable);
      if (acceptedFiles.length > slotsAvailable) {
        toast.error(t("maxPhotosReached"));
      }

      const newEntries: PhotoEntry[] = [];

      for (const file of filesToProcess) {
        let parseTarget: File | Blob = file;

        if (isRafFile(file)) {
          try {
            const jpegBlob = await extractJpegFromRaf(file);
            parseTarget = jpegBlob;
          } catch (error) {
            console.error("RAF parsing error:", error);
            toast.error(
              error instanceof Error ? error.message : t("rafExtractFailed"),
            );
            continue;
          }
        }

        try {
          const exifr = await import("exifr");
          const exifrData = await exifr.parse(parseTarget, {
            tiff: true,
            exif: true,
            makerNote: true,
          });

          if (!exifrData?.Make || !exifrData.Make.toUpperCase().includes("FUJIFILM")) {
            toast.error(t("notFujifilmExtra"));
            continue;
          }

          newEntries.push({
            id: crypto.randomUUID(),
            file: parseTarget,
            previewUrl: URL.createObjectURL(parseTarget),
            isPrimary: false,
          });
        } catch {
          toast.error(t("extractFailed"));
          continue;
        }
      }

      if (newEntries.length === 0) return;

      setPhotos((prev) => {
        const updated = [...prev, ...newEntries];
        if (!updated.some((p) => p.isPrimary)) {
          updated[0].isPrimary = true;
        }
        return updated;
      });
    },
    [photos.length, t],
  );

  const primaryPhoto = photos.find((p) => p.isPrimary);
  const primaryPhotoId = primaryPhoto?.id;

  useEffect(() => {
    if (!primaryPhoto) {
      setRecipe(null);
      setSimulation(null);
      setCameraModel(null);
      setLensModel(null);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const exifr = await import("exifr");
        const exifrData = await exifr.parse(primaryPhoto.file, {
          tiff: true,
          exif: true,
          makerNote: true,
        });

        if (cancelled) return;

        if (exifrData.Make && exifrData.Model) {
          setCameraModel(`${exifrData.Make} ${exifrData.Model}`.trim());
        }
        setLensModel(exifrData.LensModel ?? null);

        if (exifrData.makerNote) {
          const { getFujifilmRecipeFromMakerNote } = await import("@/fujifilm/recipe");
          const { getFujifilmSimulationFromMakerNote } = await import("@/fujifilm/simulation");
          const makerNoteBytes = new Uint8Array(Object.values(exifrData.makerNote));

          try {
            setRecipe(getFujifilmRecipeFromMakerNote(makerNoteBytes));
            const parsedSim = getFujifilmSimulationFromMakerNote(makerNoteBytes);
            if (parsedSim) setSimulation(parsedSim);
          } catch (error) {
            console.error("Error parsing Fujifilm MakerNote:", error);
            toast.error(t("makerNoteParseFailed"));
          }
        } else {
          toast.error(t("notFujifilm"));
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Error extracting Fujifilm metadata:", error);
          toast.error(t("extractFailed"));
        }
      }
    })();

    return () => { cancelled = true; };
  }, [primaryPhotoId]); // eslint-disable-line react-hooks/exhaustive-deps

  const setPrimaryPhoto = useCallback((id: string) => {
    setPhotos((prev) =>
      prev.map((p) => ({ ...p, isPrimary: p.id === id })),
    );
  }, []);

  const removePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const photo = prev.find((p) => p.id === id);
      if (photo) URL.revokeObjectURL(photo.previewUrl);
      const updated = prev.filter((p) => p.id !== id);
      if (photo?.isPrimary && updated.length > 0) {
        updated[0].isPrimary = true;
      }
      return updated;
    });
  }, []);

  const handleUpload = useCallback(async () => {
    if (!recipe || photos.length === 0 || !user) return;

    const agreed = await checkTermsAgreement();
    if (!agreed) return;

    setUploading(true);
    try {
      const primary = photos.find((p) => p.isPrimary)!;
      const extras = photos.filter((p) => !p.isPrimary);

      const [primaryThumbnail, ...extraThumbnails] = await Promise.all(
        [primary, ...extras].map((p) => compressImageToThumbnail(p.file)),
      );

      const result = await shareRecipe(
        recipe,
        simulation,
        primaryThumbnail,
        cameraModel,
        lensModel,
        extraThumbnails.length > 0 ? extraThumbnails : undefined,
      );

      if (result.success) {
        toast.success(t("uploadSuccess"));
        handleOpenChange(false);
        router.push(`/recipes/${result.slugId}`);
      } else {
        toast.error(result.error ?? t("uploadFailed"));
      }
    } catch (err) {
      console.error(err);
      toast.error(t("uploadFailed"));
    } finally {
      setUploading(false);
    }
  }, [recipe, simulation, photos, cameraModel, lensModel, user, handleOpenChange, router, checkTermsAgreement, t]);

  const settingsRecipe: RecipeSettingsRecipe | null = recipe
    ? {
        id: 0,
        simulation: simulation ?? null,
        slug: generateRecipeSlug(simulation ?? null, cameraModel, lensModel),
        sensor_generation: null,
        dynamic_range_development: recipe.dynamicRange?.development ?? null,
        grain_roughness: recipe.grainEffect?.roughness ?? null,
        grain_size: recipe.grainEffect?.size ?? null,
        color_chrome: recipe.colorChromeEffect ?? null,
        color_chrome_fx_blue: recipe.colorChromeFXBlue ?? null,
        wb_type: recipe.whiteBalance?.type ?? null,
        wb_color_temperature: recipe.whiteBalance?.colorTemperature ?? null,
        wb_red: recipe.whiteBalance?.red ?? null,
        wb_blue: recipe.whiteBalance?.blue ?? null,
        highlight: recipe.highlight ?? null,
        shadow: recipe.shadow ?? null,
        color: recipe.color ?? null,
        sharpness: recipe.sharpness ?? null,
        noise_reduction: recipe.highISONoiseReduction ?? null,
        clarity: recipe.clarity ?? null,
        bw_adjustment: recipe.bwAdjustment ?? null,
        bw_magenta_green: recipe.bwMagentaGreen ?? null,
      }
    : null;

  const hasPhotos = photos.length > 0;

  const body = (
    <div className="flex flex-col gap-6">
      <ImageDropzone
        onFileDrop={onDrop}
        hasImage={hasPhotos}
        multiple
        maxFiles={MAX_PHOTOS}
      />

      {hasPhotos && (
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            {primaryPhoto && (
              <img
                src={primaryPhoto.previewUrl}
                alt="Primary photo"
                className="h-auto max-h-[50vh] w-full rounded-lg object-contain shadow-sm animate-in fade-in duration-300"
              />
            )}
            {photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((photo) => (
                  <div key={photo.id} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setPrimaryPhoto(photo.id)}
                      className={`relative h-16 w-16 overflow-hidden rounded-md border-2 transition-all ${
                        photo.isPrimary
                          ? "border-primary ring-2 ring-primary/20"
                          : "border-transparent hover:border-border"
                      }`}
                    >
                      <img
                        src={photo.previewUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      {photo.isPrimary && (
                        <div className="absolute bottom-0 left-0 right-0 bg-primary/90 py-0.5 text-center">
                          <Star className="mx-auto h-3 w-3 fill-primary-foreground text-primary-foreground" />
                        </div>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {settingsRecipe && (
            <Card width="100%">
              <div className="flex flex-col gap-4">
                <RecipeSettings recipe={settingsRecipe} hasLink={false} />
                {user && agreedToTerms === false ? (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">
                      {t("termsAgreement")}{" "}
                      <Link
                        href="/terms"
                        target="_blank"
                        className="text-foreground underline hover:text-foreground/80"
                      >
                        {t("termsOfService")}
                      </Link>
                    </p>
                    <CheckboxInput
                      label={t("agreeToTerms")}
                      value={termsChecked}
                      onChange={(checked) => setTermsChecked(checked === true)}
                    />
                    <Button
                      label={
                        agreeingToTerms
                          ? t("savingAgreement")
                          : t("agreeAndContinue")
                      }
                      variant="primary"
                      width="100%"
                      onClick={handleAgreeToTerms}
                      isDisabled={!termsChecked}
                      isLoading={agreeingToTerms}
                    />
                  </div>
                ) : (
                  <Button
                    label={uploading ? t("uploading") : t("upload")}
                    icon={<Upload className="h-4 w-4" />}
                    variant="primary"
                    width="100%"
                    onClick={() => {
                      if (user) void handleUpload();
                      else promptLogin("upload");
                    }}
                    isLoading={uploading}
                  />
                )}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );

  return (
    <AppDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t("title")}
      subtitle={t("description")}
      width={768}
    >
      {body}
    </AppDialog>
  );
}
