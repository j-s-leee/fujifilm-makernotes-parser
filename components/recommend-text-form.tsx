"use client";

import { type FormEvent, useState } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";

interface RecommendTextFormProps {
  isLoading: boolean;
  onSearch: (text: string) => void;
}

export function RecommendTextForm({
  isLoading,
  onSearch,
}: RecommendTextFormProps) {
  const t = useTranslations("recommend");
  const [query, setQuery] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = query.trim();
    if (text && !isLoading) onSearch(text);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextInput
        label={t("searchLabel")}
        description={t("textHint")}
        value={query}
        onChange={(value) => setQuery(value.slice(0, 500))}
        placeholder={t("textPlaceholder")}
        startIcon={<Search className="h-4 w-4" />}
        size="lg"
        hasClear
        width="100%"
      />
      <Button
        label={t("searchSimilar")}
        variant="primary"
        size="lg"
        type="submit"
        width="100%"
        isDisabled={!query.trim()}
        isLoading={isLoading}
      />
    </form>
  );
}
