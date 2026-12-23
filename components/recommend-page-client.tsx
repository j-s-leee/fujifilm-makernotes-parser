"use client";

import { useState, useEffect } from "react";
import { Camera, History, ImageIcon, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "@/components/page-header";
import { useUser } from "@/hooks/use-user";
import { RecommendUploader } from "@/components/recommend-uploader";
import { RecommendResults } from "@/components/recommend-results";
import type { RecommendResult } from "@/components/recommend-uploader";
import { useTranslations } from "next-intl";

export function RecommendPageClient() {
  const { user } = useUser();
  const [result, setResult] = useState<RecommendResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [exampleLoading, setExampleLoading] = useState<string | null>(null);
  const t = useTranslations("recommend");

  const handleResult = (
    newResult: RecommendResult,
    newPreviewUrl: string | null,
  ) => {
    setResult(newResult);
    setPreviewUrl(newPreviewUrl);
  };

  const examples = [
    { key: "example1", text: t("example1") },
    { key: "example2", text: t("example2") },
    { key: "example3", text: t("example3") },
    { key: "example4", text: t("example4") },
    { key: "example5", text: t("example5") },
    { key: "example6", text: t("example6") },
  ];

  const steps = [
    {
      Icon: ImageIcon,
      title: t("imageSearch"),
      description: t("imageSearchDescription"),
    },
    {
      Icon: MessageSquareText,
      title: t("textSearch"),
      description: t("textSearchDescription"),
    },
    {
      Icon: Camera,
      title: t("cameraFilter"),
      description: t("cameraFilterDescription"),
    },
  ];

  const handleExampleClick = async (text: string) => {
    setExampleLoading(text);
    try {
      const res = await fetch("/api/recommend/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("Failed");
      const data: RecommendResult = await res.json();
      handleResult(data, null);
    } catch {
      toast.error(t("searchFailed"));
    } finally {
      setExampleLoading(null);
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col gap-6">
        <PageHeader
          title={t("title")}
          subtitle={t("subtitle")}
          actions={
            user && (
              <Button
                label={t("viewHistory")}
                icon={<History className="h-4 w-4" />}
                size="sm"
                href="/recommend/history"
              />
            )
          }
        />

        <RecommendUploader onResult={handleResult} />

        {result ? (
          <RecommendResults
            recipes={result.recipes}
            uploadedImageUrl={previewUrl}
            queryText={result.queryText}
          />
        ) : (
          <div className="flex flex-col gap-6">
            <Heading level={2}>{t("howItWorks")}</Heading>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {steps.map(({ Icon, title, description }) => (
                <Card key={title}>
                  <VStack gap={2}>
                    <Icon className="h-5 w-5" />
                    <Heading level={3}>{title}</Heading>
                    <Text as="p" type="supporting">
                      {description}
                    </Text>
                  </VStack>
                </Card>
              ))}
            </div>

            <Heading level={2}>{t("tryExamples")}</Heading>
            <div className="flex flex-wrap gap-2">
              {examples.map((example) => (
                <Button
                  key={example.key}
                  label={example.text}
                  size="sm"
                  isDisabled={exampleLoading !== null}
                  isLoading={exampleLoading === example.text}
                  onClick={() => void handleExampleClick(example.text)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
