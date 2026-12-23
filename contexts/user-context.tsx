"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { hasAuthCookie, loadSupabase } from "@/lib/supabase/lazy";
import { getAvatarUrl } from "@/lib/avatar";

export interface UserProfile {
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
  agreedToTerms: boolean;
}

interface UserContextValue {
  user: User | null;
  loading: boolean;
  profile: UserProfile | null;
  profileLoaded: boolean;
  /** Re-read the profile, bypassing the session cache. */
  refreshProfile: () => Promise<UserProfile | null>;
}

const UserContext = createContext<UserContextValue | null>(null);

const PROFILE_CACHE_KEY = "fs:profile";
const PROFILE_CACHE_TTL = 10 * 60 * 1000;

function readCachedProfile(userId: string): UserProfile | null {
  try {
    const raw = sessionStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    if (cached.userId !== userId) return null;
    if (Date.now() - cached.at > PROFILE_CACHE_TTL) return null;
    return cached.profile;
  } catch {
    return null;
  }
}

export function clearCachedProfile() {
  try {
    sessionStorage.removeItem(PROFILE_CACHE_KEY);
  } catch {
    // storage unavailable (private mode): nothing cached either
  }
}

async function fetchProfile(user: User): Promise<UserProfile | null> {
  const supabase = await loadSupabase();
  const { data } = await supabase
    .from("profiles")
    .select("display_name, username, avatar_path, agreed_to_terms_at")
    .eq("id", user.id)
    .maybeSingle();

  let profile: UserProfile;
  if (data) {
    profile = {
      displayName: data.display_name,
      username: data.username,
      avatarUrl: getAvatarUrl(
        data.avatar_path,
        user.user_metadata?.avatar_url ?? null,
      ),
      agreedToTerms: !!data.agreed_to_terms_at,
    };
  } else {
    // No row yet: the API route creates the default profile
    const res = await fetch("/api/profile");
    if (!res.ok) return null;
    const json = await res.json();
    profile = {
      displayName: json.display_name,
      username: json.username,
      avatarUrl: json.avatar_url,
      agreedToTerms: !!json.agreed_to_terms_at,
    };
  }

  try {
    sessionStorage.setItem(
      PROFILE_CACHE_KEY,
      JSON.stringify({ userId: user.id, at: Date.now(), profile }),
    );
  } catch {
    // storage unavailable: refetch next time
  }
  return profile;
}

/** Single auth subscription and profile read, shared by the whole app. */
export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  useEffect(() => {
    // Signing in always goes through a full page load, so no cookie means
    // there is no session to watch.
    if (!hasAuthCookie()) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    loadSupabase()
      .then((supabase) => {
        if (cancelled) return;
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
          const next = session?.user ?? null;
          if (!next) clearCachedProfile();
          // Keep the same object for the same user: token refreshes and tab
          // focus must not re-trigger every query that depends on `user`.
          setUser((prev) => (prev?.id === next?.id ? prev : next));
          setLoading(false);
        });
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setProfileLoaded(false);
      return;
    }

    const cached = readCachedProfile(user.id);
    if (cached) {
      setProfile(cached);
      setProfileLoaded(true);
      return;
    }

    let cancelled = false;
    fetchProfile(user)
      .catch(() => null)
      .then((next) => {
        if (cancelled) return;
        setProfile(next);
        setProfileLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const refreshProfile = useCallback(async () => {
    if (!user) return null;
    const next = await fetchProfile(user).catch(() => null);
    if (next) setProfile(next);
    return next;
  }, [user]);

  const value = useMemo(
    () => ({ user, loading, profile, profileLoaded, refreshProfile }),
    [user, loading, profile, profileLoaded, refreshProfile],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within UserProvider");
  return ctx;
}
