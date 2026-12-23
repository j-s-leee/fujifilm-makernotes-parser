"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useUser } from "@/hooks/use-user";
import { popIcon } from "@/lib/pop-icon";
import { loadSupabase } from "@/lib/supabase/lazy";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import type { LoginFeature } from "@/components/login-prompt-modal";

const LoginPromptModal = dynamic(
  () => import("@/components/login-prompt-modal").then((m) => m.LoginPromptModal),
  { ssr: false }
);

interface UserInteractionsContextValue {
  bookmarks: Set<number>;
  likes: Set<number>;
  likeCounts: Map<number, number>;
  isLoaded: boolean;
  /** Resolves to true once the change is saved. */
  toggleBookmark: (recipeId: number, e?: React.MouseEvent) => Promise<boolean>;
  toggleLike: (recipeId: number, e?: React.MouseEvent) => Promise<void>;
  /** Seed counts from page data. `isFresh` replaces cached-page values. */
  mergeLikeCounts: (
    recipes: { id: number; like_count: number }[],
    isFresh?: boolean,
  ) => void;
  promptLogin: (feature: LoginFeature) => void;
}

const UserInteractionsContext =
  createContext<UserInteractionsContextValue | null>(null);

export function useUserInteractions() {
  const ctx = useContext(UserInteractionsContext);
  if (!ctx) {
    throw new Error(
      "useUserInteractions must be used within UserInteractionsProvider",
    );
  }
  return ctx;
}

export function UserInteractionsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());
  const [likes, setLikes] = useState<Set<number>>(new Set());
  const [likeCounts, setLikeCounts] = useState<Map<number, number>>(
    new Map(),
  );
  const [isLoaded, setIsLoaded] = useState(false);
  const [loginPromptFeature, setLoginPromptFeature] =
    useState<LoginFeature | null>(null);
  const inflightRef = useRef<Set<string>>(new Set());
  const toggledLikesRef = useRef<Set<number>>(new Set());
  const bookmarksRef = useRef(bookmarks);
  bookmarksRef.current = bookmarks;
  const likesRef = useRef(likes);
  likesRef.current = likes;
  const likeCountsRef = useRef(likeCounts);
  likeCountsRef.current = likeCounts;

  const promptLogin = useCallback((feature: LoginFeature) => {
    setLoginPromptFeature(feature);
  }, []);

  useEffect(() => {
    if (!user) {
      setBookmarks(new Set());
      setLikes(new Set());
      setIsLoaded(false);
      return;
    }

    let cancelled = false;
    const userId = user.id;

    async function fetchInteractions() {
      const supabase = await loadSupabase();
      const [{ data: bmarks }, { data: lks }] = await Promise.all([
        supabase
          .from("bookmarks")
          .select("recipe_id")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("likes")
          .select("recipe_id")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
      ]);

      if (cancelled) return;
      setBookmarks(new Set(bmarks?.map((b) => b.recipe_id) ?? []));
      setLikes(new Set(lks?.map((l) => l.recipe_id) ?? []));
      setIsLoaded(true);
    }

    // Defer fetch until after first paint to avoid blocking FCP
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = requestIdleCallback(() => {
        if (!cancelled) fetchInteractions();
      }, { timeout: 500 }); // ad scripts can keep the page busy for seconds
      return () => {
        cancelled = true;
        cancelIdleCallback(id);
      };
    } else {
      const id = setTimeout(() => {
        if (!cancelled) fetchInteractions();
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(id);
      };
    }
  }, [user]);

  const toggleBookmark = useCallback(
    async (recipeId: number, e?: React.MouseEvent) => {
      e?.preventDefault();
      e?.stopPropagation();

      if (!user) {
        promptLogin("bookmarks");
        return false;
      }

      const key = `bookmark:${recipeId}`;
      if (inflightRef.current.has(key)) return false;
      inflightRef.current.add(key);
      popIcon(e);

      const isBookmarked = bookmarksRef.current.has(recipeId);

      // optimistic update
      if (isBookmarked) {
        setBookmarks((prev) => {
          const next = new Set(prev);
          next.delete(recipeId);
          return next;
        });
      } else {
        setBookmarks((prev) => new Set(prev).add(recipeId));
      }

      try {
        const supabase = await loadSupabase();
        const { error } = isBookmarked
          ? await supabase
              .from("bookmarks")
              .delete()
              .match({ user_id: user.id, recipe_id: recipeId })
          : await supabase
              .from("bookmarks")
              .insert({ user_id: user.id, recipe_id: recipeId });

        if (error) throw error;
        return true;
      } catch {
        // rollback
        if (isBookmarked) {
          setBookmarks((prev) => new Set(prev).add(recipeId));
        } else {
          setBookmarks((prev) => {
            const next = new Set(prev);
            next.delete(recipeId);
            return next;
          });
        }
        toast.error("Something went wrong. Please try again.");
        return false;
      } finally {
        inflightRef.current.delete(key);
      }
    },
    [user, promptLogin],
  );

  const toggleLike = useCallback(
    async (recipeId: number, e?: React.MouseEvent) => {
      e?.preventDefault();
      e?.stopPropagation();

      if (!user) {
        promptLogin("likes");
        return;
      }

      const key = `like:${recipeId}`;
      if (inflightRef.current.has(key)) return;
      inflightRef.current.add(key);
      popIcon(e);

      toggledLikesRef.current.add(recipeId);
      const isLiked = likesRef.current.has(recipeId);
      const prevCount = likeCountsRef.current.get(recipeId) ?? 0;

      // optimistic update
      if (isLiked) {
        setLikes((prev) => {
          const next = new Set(prev);
          next.delete(recipeId);
          return next;
        });
        setLikeCounts((prev) => {
          const next = new Map(prev);
          next.set(recipeId, Math.max(0, prevCount - 1));
          return next;
        });
      } else {
        setLikes((prev) => new Set(prev).add(recipeId));
        setLikeCounts((prev) => {
          const next = new Map(prev);
          next.set(recipeId, prevCount + 1);
          return next;
        });
      }

      try {
        const supabase = await loadSupabase();
        const { error } = isLiked
          ? await supabase
              .from("likes")
              .delete()
              .match({ user_id: user.id, recipe_id: recipeId })
          : await supabase
              .from("likes")
              .insert({ user_id: user.id, recipe_id: recipeId });

        if (error) throw error;
      } catch {
        // rollback
        if (isLiked) {
          setLikes((prev) => new Set(prev).add(recipeId));
        } else {
          setLikes((prev) => {
            const next = new Set(prev);
            next.delete(recipeId);
            return next;
          });
        }
        setLikeCounts((prev) => {
          const next = new Map(prev);
          next.set(recipeId, prevCount);
          return next;
        });
        toast.error("Something went wrong. Please try again.");
      } finally {
        inflightRef.current.delete(key);
      }
    },
    [user, promptLogin],
  );

  const mergeLikeCounts = useCallback(
    (recipes: { id: number; like_count: number }[], isFresh = false) => {
      setLikeCounts((prev) => {
        // Never overwrite a count the user just changed
        const canSet = (id: number) =>
          !prev.has(id) || (isFresh && !toggledLikesRef.current.has(id));
        let changed = false;
        for (const r of recipes) {
          if (canSet(r.id)) {
            changed = true;
            break;
          }
        }
        if (!changed) return prev;
        const next = new Map(prev);
        for (const r of recipes) {
          if (canSet(r.id)) next.set(r.id, r.like_count);
        }
        return next;
      });
    },
    [],
  );

  const value = useMemo(
    () => ({
      bookmarks,
      likes,
      likeCounts,
      isLoaded,
      toggleBookmark,
      toggleLike,
      mergeLikeCounts,
      promptLogin,
    }),
    [
      bookmarks,
      likes,
      likeCounts,
      isLoaded,
      toggleBookmark,
      toggleLike,
      mergeLikeCounts,
      promptLogin,
    ],
  );

  return (
    <UserInteractionsContext.Provider value={value}>
      {children}
      {loginPromptFeature && (
        <LoginPromptModal
          open
          onOpenChange={(open) => {
            if (!open) setLoginPromptFeature(null);
          }}
          feature={loginPromptFeature}
        />
      )}
    </UserInteractionsContext.Provider>
  );
}
