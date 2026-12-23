"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useUser } from "@/hooks/use-user";
import { loadSupabase } from "@/lib/supabase/lazy";
import { revalidateOnCollectionChanged } from "@/lib/actions/revalidate";
import { toast } from "sonner";

export interface Collection {
  id: number;
  name: string;
  description: string | null;
  is_public: boolean;
  item_count: number;
  created_at: string;
  updated_at: string;
}

interface CollectionsContextValue {
  collections: Collection[];
  isLoaded: boolean;
  refreshCollections: () => Promise<void>;
  createCollection: (
    name: string,
    description?: string,
    isPublic?: boolean,
  ) => Promise<Collection | null>;
  deleteCollection: (id: number) => Promise<boolean>;
}

const CollectionsContext = createContext<CollectionsContextValue | null>(null);

export function useCollections() {
  const ctx = useContext(CollectionsContext);
  if (!ctx) {
    throw new Error(
      "useCollections must be used within CollectionsProvider",
    );
  }
  return ctx;
}

export function CollectionsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const fetchCollections = useCallback(async () => {
    if (!user) return;
    const supabase = await loadSupabase();
    const { data, error } = await supabase
      .from("collections")
      .select("id, name, description, is_public, item_count, created_at, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch collections:", error);
      return;
    }
    setCollections(data ?? []);
    setIsLoaded(true);
  }, [user]);

  useEffect(() => {
    if (!user) {
      setCollections([]);
      setIsLoaded(false);
      return;
    }

    let cancelled = false;

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = requestIdleCallback(() => {
        if (!cancelled) fetchCollections();
      });
      return () => {
        cancelled = true;
        cancelIdleCallback(id);
      };
    } else {
      const id = setTimeout(() => {
        if (!cancelled) fetchCollections();
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(id);
      };
    }
  }, [user, fetchCollections]);

  const refreshCollections = useCallback(async () => {
    await fetchCollections();
  }, [fetchCollections]);

  const createCollection = useCallback(
    async (
      name: string,
      description?: string,
      isPublic: boolean = true,
    ): Promise<Collection | null> => {
      if (!user) return null;
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("collections")
        .insert({
          user_id: user.id,
          name,
          description: description || null,
          is_public: isPublic,
        })
        .select("id, name, description, is_public, item_count, created_at, updated_at")
        .single();

      if (error) {
        toast.error("Failed to create collection. Please try again.");
        return null;
      }

      setCollections((prev) => [data, ...prev]);
      if (data.is_public) revalidateOnCollectionChanged(data.id).catch(() => {});
      return data;
    },
    [user],
  );

  const deleteCollection = useCallback(
    async (id: number): Promise<boolean> => {
      if (!user) return false;
      const supabase = await loadSupabase();
      const { error } = await supabase
        .from("collections")
        .delete()
        .eq("id", id);

      if (error) {
        toast.error("Failed to delete collection. Please try again.");
        return false;
      }

      setCollections((prev) => prev.filter((c) => c.id !== id));
      revalidateOnCollectionChanged(id).catch(() => {});
      return true;
    },
    [user],
  );

  const value = useMemo(
    () => ({
      collections,
      isLoaded,
      refreshCollections,
      createCollection,
      deleteCollection,
    }),
    [collections, isLoaded, refreshCollections, createCollection, deleteCollection],
  );

  return (
    <CollectionsContext.Provider value={value}>
      {children}
    </CollectionsContext.Provider>
  );
}
