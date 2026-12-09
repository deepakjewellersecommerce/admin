import { authAPI } from "../axios/auth-API";
import { adminRbacAPI, normalizeMe } from "../axios/admin-rbac-API";
import { getFirstAllowedPath } from "@/config/nav";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const unwrapAuthPayload = (data: any) =>
  data?.data?.data ?? data?.data ?? data;

const extractToken = (data: any): string | undefined => {
  const innerPayload: any = unwrapAuthPayload(data);
  let token: string | undefined =
    innerPayload?.admin?.token ||
    innerPayload?.token ||
    innerPayload?.accessToken ||
    innerPayload?.authToken;

  if (!token && data?.headers) {
    token =
      data.headers["authorization"] ||
      data.headers["Authorization"] ||
      data.headers["x-access-token"];
    if (typeof token === "string" && token.toLowerCase().startsWith("bearer ")) {
      token = token.split(" ")[1];
    }
  }

  return token;
};

async function finishSignIn(
  data: any,
  queryClient: any,
  navigate: (path: string, options?: any) => void
) {
  const token = extractToken(data);
  if (token) {
    try {
      const { setAuthToken } = await import("@/lib/utils/auth");
      setAuthToken(token);
      const mod = await import("@/lib/axios/instance");
      mod.default.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    } catch (e) {
      console.warn("Could not persist auth token:", e);
    }
  }

  // Resolve the first route this employee is allowed to see.
  let landingPath = "/dashboard";
  try {
    const me = normalizeMe(await adminRbacAPI.getMe());
    landingPath = getFirstAllowedPath(
      me.isSuperAdmin,
      me.permissions.map((permission) => permission.key)
    );
    queryClient.setQueryData(["admin-me"], me);
  } catch (e) {
    console.warn("Could not resolve landing route:", e);
  }

  try {
    await queryClient.invalidateQueries({ queryKey: ["user"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-me"] });
  } catch (e) {
    console.warn("Could not refresh user caches:", e);
  }

  toast.success("Logged in successfully");
  navigate(landingPath, { replace: true });
}

export const useAuthLogin = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: unknown) => {
      // Clear any existing tokens before login attempt
      try {
        const { clearAuthToken } = await import("@/lib/utils/auth");
        clearAuthToken();
      } catch (e) {
        console.warn("Could not clear existing tokens:", e);
      }

      return authAPI.loginUser(payload);
    },
    onSuccess: async (data) => {
      const innerPayload: any = unwrapAuthPayload(data);
      // TOTP challenge: no session yet, the login form collects the code.
      if (innerPayload?.mfaRequired) return;
      await finishSignIn(data, queryClient, navigate);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error?.message ?? "Error logging in");
    },
  });
};

/**
 * Complete a TOTP challenge returned by the password step.
 * POST /api/admin/auth/totp/verify { mfaToken, code }
 */
export const useVerifyLoginTotp = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { mfaToken: string; code: string }) =>
      adminRbacAPI.verifyLoginTotp(payload),
    onSuccess: async (data) => {
      await finishSignIn(data, queryClient, navigate);
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.error?.message ??
          "Invalid authentication code"
      );
    },
  });
};

export { unwrapAuthPayload };

export const useGetUser = () => {
  return useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      console.log('%c🔍 useGetUser: Making API call to /user/current', 'background: #f59e0b; color: white; padding: 2px 4px; border-radius: 4px;');
      try {
        const response = await authAPI.getUser();
        console.log('%c✅ useGetUser: API call successful', 'background: #059669; color: white; padding: 2px 4px; border-radius: 4px;');
        console.log('User data:', response.data);
        return response;
      } catch (error: any) {
        console.log('%c❌ useGetUser: API call failed', 'background: #dc2626; color: white; padding: 2px 4px; border-radius: 4px;');
        console.log('Error details:', error);
        console.log('Error response:', error.response);
        throw error;
      }
    },
    staleTime: 1000 * 60 * 60 * 24,
    retry: 1, // Only retry once
    retryDelay: 1000, // Wait 1 second before retry
  });
};

export const useUploadImage = () => {
  return useMutation({
    mutationFn: async (formData: FormData) =>
      (() => {
        // If upload preset is available, ensure it is appended
        try {
          const preset = (import.meta as any).env?.VITE_CLOUDINARY_UPLOAD_PRESET;
          if (preset && !formData.has("upload_preset")) {
            formData.append("upload_preset", preset);
          }
        } catch (err) {
          // ignore if import.meta is unavailable in some environments
        }
        return axios.post("https://api.cloudinary.com/v1_1/dbu6rwupz/upload", formData);
      })(),
  });
};

export const uploadImage = async (formData: FormData) => {
  try {
    const preset = (import.meta as any).env?.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (preset && !formData.has("upload_preset")) {
      formData.append("upload_preset", preset);
    }
  } catch (e) {
    // ignore
  }
  const response = await axios.post("https://api.cloudinary.com/v1_1/dbu6rwupz/upload", formData);

  return response.data;
};

export const useLogout = () => {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: authAPI.logoutUser,
    onSuccess: async () => {
      // Clear local storage token
      try {
        const { clearAuthToken } = await import('@/lib/utils/auth');
        clearAuthToken();
        console.log('%c🧹 Cleared auth token on logout', 'color: #f59e0b');
      } catch (e) {
        console.warn('Could not clear token on logout:', e);
      }
      
      toast.success("Logged out successfully");
      navigate("/auth/login");
    },
    onError: (error: any) => {
      toast.error(error.response.data.error.message ?? "Error logging out");
    },
  });
};

export const useDashboardData = (params?: { startDate?: string; endDate?: string }) => {
  return useQuery({
    queryKey: ["dashboard-data", params],
    queryFn: () => authAPI.getDashboardData(params),
    staleTime: 60 * 5,
  });
};

export const useGetConstants = () => {
  return useQuery({
    queryKey: ["constants"],
    queryFn: authAPI.getConstants,
    staleTime: 60 * 5,
  });
};

export const useUpdateConstants = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authAPI.updateConstants,
    onSuccess: () => {
      toast.success("Constants updated successfully");
      queryClient.invalidateQueries({
        queryKey: ["constants"],
      });
    },
    onError: (error: any) => {
      toast.error(
        error.response.data.error.message ?? "Error updating constants"
      );
    },
  });
};
