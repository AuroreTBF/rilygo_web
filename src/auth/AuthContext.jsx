import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { apiClient } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [whoAmI, setWhoAmI] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const response = await apiClient.get('/auth/me');
          setWhoAmI(response.data);
        } catch (err) {
          setWhoAmI(null);
        }
      } else {
        setWhoAmI(null);
      }
      setLoading(false);
    });
  }, []);

  async function login(email, password) {
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError("Email ou mot de passe incorrect.");
      throw err;
    }
  }

  async function logout() {
    await signOut(auth);
  }

  const isAdmin = whoAmI?.exists && whoAmI?.role === 'ADMIN';

  return (
    <AuthContext.Provider value={{ firebaseUser, whoAmI, isAdmin, loading, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
