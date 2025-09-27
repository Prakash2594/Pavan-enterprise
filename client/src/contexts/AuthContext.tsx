import { createContext, useContext, useEffect, useState } from "react";
import { User as FirebaseUser, onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { handleRedirectResult } from "@/lib/auth";
import type { AppUser } from "@/lib/auth";

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  appUser: AppUser | null;
  loading: boolean;
  setAppUser: (user: AppUser | null) => void;
  justLoggedIn: boolean;
  setJustLoggedIn: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [justLoggedIn, setJustLoggedIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      
      // Don't clear appUser if we already have one (for backend-only users)
      if (!user && !appUser) {
        setLoading(false);
        return;
      }

      // If Firebase user exists, try to get app user data from backend
      if (user) {
        try {
          // Get user data from our backend using the Firebase user email
          const response = await fetch('/api/users');
          if (response.ok) {
            const users = await response.json();
            const foundAppUser = users.find((u: any) => u.email === user.email);
            if (foundAppUser) {
              setAppUser(foundAppUser);
              setJustLoggedIn(true);
            } else {
              // User exists in Firebase but not in backend
              setAppUser(null);
              console.warn("User exists in Firebase but not in backend");
            }
          }

          // Handle redirect result for Google sign-in
          await handleRedirectResult();
        } catch (error) {
          console.error("Error syncing user data:", error);
          setAppUser(null);
        }
      }

      setLoading(false);
    });

    return unsubscribe;
  }, [appUser]);

  const value = {
    firebaseUser,
    appUser,
    loading,
    setAppUser,
    justLoggedIn,
    setJustLoggedIn,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
