"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { AuthPrompt } from "@/components/auth-prompt";
import { LoadError } from "@/components/load-error";
import { PageSpinner } from "@/components/page-spinner";
import {
  type ImageItem,
  RecommendHistory,
  type TextItem,
} from "@/components/recommend-history";
import { useUser } from "@/hooks/use-user";
import { loadSupabase } from "@/lib/supabase/lazy";
import { unwrap } from "@/lib/supabase/unwrap";

const LIMIT = 30;

async function fetchHistory(userId: string) {
  const supabase = await loadSupabase();
  const [texts, images] = await Promise.all([
    supabase
      .from("recommendations")
      .select("id, query_text, created_at")
      .eq("user_id", userId)
      .not("query_text", "is", null)
      .is("image_path", null)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    supabase
      .from("recommendations")
      .select(
        "id, image_path, image_width, image_height, blur_data_url, created_at",
      )
      .eq("user_id", userId)
      .not("image_path", "is", null)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
  ]);
  return {
    textItems: (unwrap(texts) ?? []).map(
      (i): TextItem => ({
        id: i.id,
        queryText: i.query_text,
        createdAt: i.created_at,
      }),
    ),
    imageItems: (unwrap(images) ?? []).map(
      (i): ImageItem => ({
        id: i.id,
        imagePath: i.image_path,
        imageWidth: i.image_width,
        imageHeight: i.image_height,
        blurDataUrl: i.blur_data_url,
        createdAt: i.created_at,
      }),
    ),
  };
}

/** The signed-in user's past recommendation searches. */
export function RecommendHistoryView() {
  const t = useTranslations("recommend");
  const { user, loading } = useUser();
  const [history, setHistory] = useState<Awaited<
    ReturnType<typeof fetchHistory>
  > | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    setHasFailed(false);
    try {
      setHistory(await fetchHistory(userId));
    } catch (error) {
      console.error("Failed to load history:", error);
      setHasFailed(true);
    }
  }, [userId]);

  useEffect(() => void load(), [load]);

  if (!loading && !user) {
    return (
      <AuthPrompt
        title={t("historyAuthTitle")}
        description={t("historyAuthDescription")}
        next="/recommend/history"
      />
    );
  }
  if (hasFailed) return <LoadError onRetry={() => void load()} />;
  if (!history) return <PageSpinner />;
  return <RecommendHistory {...history} />;
}
