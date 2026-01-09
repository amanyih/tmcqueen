import { useEffect, useState } from "react";
import type { User } from "@/types";
import { get } from "@/lib/api-client";

export const useAuth = () => {
  const [user, setUser] = useState<User | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      try {
        const user = await get<User>("/auth/me");
        setUser(user);
      } catch (_error) {
        setUser(undefined);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  return { user, loading, isAuthenticated: !!user };
};
