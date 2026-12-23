"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { TextArea } from "@astryxdesign/core/TextArea";
import { AppDialog } from "@/components/app-dialog";

const REASON_KEYS = [
  { value: "inappropriate", key: "reasonInappropriate" },
  { value: "spam", key: "reasonSpam" },
  { value: "copyright", key: "reasonCopyright" },
  { value: "other", key: "reasonOther" },
] as const;

interface ReportRecipeDialogProps {
  recipeId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReportRecipeDialog({
  recipeId,
  open,
  onOpenChange,
}: ReportRecipeDialogProps) {
  const [reason, setReason] = useState<string>("");
  const [detail, setDetail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<"success" | "duplicate" | null>(null);
  const t = useTranslations("dialogs");
  const tCommon = useTranslations("common");

  const reset = () => {
    setReason("");
    setDetail("");
    setResult(null);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSubmit = async () => {
    if (!reason) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/recipes/${recipeId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason,
          detail: reason === "other" ? detail : undefined,
        }),
      });
      if (res.ok) {
        setResult("success");
      } else if (res.status === 409) {
        setResult("duplicate");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t("reportTitle")}
      subtitle={t("reportDescription")}
      purpose="form"
    >
      {result ? (
        <Banner
          status={result === "success" ? "success" : "info"}
          title={
            result === "success" ? t("reportSuccess") : t("reportDuplicate")
          }
        />
      ) : (
        <>
          <RadioList
            label={t("reportDescription")}
            isLabelHidden
            value={reason}
            onChange={setReason}
          >
            {REASON_KEYS.map((r) => (
              <RadioListItem key={r.value} value={r.value} label={t(r.key)} />
            ))}
          </RadioList>
          {reason === "other" && (
            <TextArea
              label={t("detailPlaceholder")}
              isLabelHidden
              value={detail}
              onChange={setDetail}
              placeholder={t("detailPlaceholder")}
            />
          )}
          <HStack gap={2} justify="end">
            <Button
              label={tCommon("cancel")}
              onClick={() => handleOpenChange(false)}
              isDisabled={loading}
            />
            <Button
              label={tCommon("report")}
              variant="destructive"
              onClick={() => void handleSubmit()}
              isDisabled={!reason}
              isLoading={loading}
            />
          </HStack>
        </>
      )}
    </AppDialog>
  );
}
