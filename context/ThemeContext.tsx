import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

const THEME_MODE_KEY = 'app_theme_mode';

type ThemeMode = 'light' | 'dark' | 'system';

type ThemeContextType = {
  mode: ThemeMode;
  theme: 'light' | 'dark';
  loading: boolean;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextType>({
  mode: 'system',
  theme: 'light',
  loading: true,
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [mode, setMode] = useState<ThemeMode>('system');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadSavedMode = async () => {
      try {
        const savedMode = await SecureStore.getItemAsync(THEME_MODE_KEY);
        if (isMounted && (savedMode === 'light' || savedMode === 'dark' || savedMode === 'system')) {
          setMode(savedMode);
        }
      } catch (error) {
        console.warn('Erreur lecture thème :', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadSavedMode();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loading) {
      SecureStore.setItemAsync(THEME_MODE_KEY, mode).catch(error => {
        console.warn('Erreur sauvegarde thème :', error);
      });
    }
  }, [mode, loading]);

  const theme = useMemo<'light' | 'dark'>(() => {
    if (mode === 'system') {
      return systemScheme === 'dark' ? 'dark' : 'light';
    }
    return mode;
  }, [mode, systemScheme]);

  return (
    <ThemeContext.Provider value={{ mode, theme, loading, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
