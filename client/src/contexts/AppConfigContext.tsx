import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface AppConfig {
  id: number;
  key: string;
  value: string;
  description: string | null;
  updatedAt: Date;
  updatedBy: number | null;
}

interface AppConfigContextType {
  appName: string;
  companyName: string;
  isLoading: boolean;
  updateAppName: (newName: string, userId: number) => Promise<void>;
  updateCompanyName: (newName: string, userId: number) => Promise<void>;
}

const AppConfigContext = createContext<AppConfigContextType | null>(null);

interface AppConfigProviderProps {
  children: ReactNode;
}

export function AppConfigProvider({ children }: AppConfigProviderProps) {
  const [appName, setAppName] = useState<string>("PAVAN");
  const [companyName, setCompanyName] = useState<string>("PAVAN Enterprise");
  const queryClient = useQueryClient();

  // Fetch app configuration
  const { data: configs, isLoading } = useQuery({
    queryKey: ['/api/config'],
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Update app name mutation
  const updateAppNameMutation = useMutation({
    mutationFn: async ({ newName, userId }: { newName: string; userId: number }) => {
      return apiRequest('/api/config/app_name', 'PUT', { value: newName, updatedBy: userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/config'] });
    },
  });

  // Update company name mutation
  const updateCompanyNameMutation = useMutation({
    mutationFn: async ({ newName, userId }: { newName: string; userId: number }) => {
      return apiRequest('/api/config/company_name', 'PUT', { value: newName, updatedBy: userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/config'] });
    },
  });

  // Update state when configs are loaded
  useEffect(() => {
    if (configs && Array.isArray(configs)) {
      const appNameConfig = configs.find((config: AppConfig) => config.key === 'app_name');
      const companyNameConfig = configs.find((config: AppConfig) => config.key === 'company_name');
      
      if (appNameConfig) {
        setAppName(appNameConfig.value);
      }
      
      if (companyNameConfig) {
        setCompanyName(companyNameConfig.value);
      }
    }
  }, [configs]);

  const updateAppName = async (newName: string, userId: number) => {
    await updateAppNameMutation.mutateAsync({ newName, userId });
    setAppName(newName);
  };

  const updateCompanyName = async (newName: string, userId: number) => {
    await updateCompanyNameMutation.mutateAsync({ newName, userId });
    setCompanyName(newName);
  };

  const value: AppConfigContextType = {
    appName,
    companyName,
    isLoading,
    updateAppName,
    updateCompanyName,
  };

  return (
    <AppConfigContext.Provider value={value}>
      {children}
    </AppConfigContext.Provider>
  );
}

export function useAppConfig(): AppConfigContextType {
  const context = useContext(AppConfigContext);
  if (!context) {
    throw new Error('useAppConfig must be used within an AppConfigProvider');
  }
  return context;
}