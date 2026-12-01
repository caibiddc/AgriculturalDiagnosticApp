/**
 * Base URL must be computed from the latest Redux config for each request.
 * Do not cache it during app startup: AsyncStorage is loaded asynchronously.
 */
export interface ApiServerConfig {
  protocol: 'http' | 'https';
  baseURL: string;
}
export const DEFAULT_API_CONFIG: ApiServerConfig = {
  protocol: 'https',
  baseURL: 'plantdiag.nwafu.edu.cn/api',
};
export function resolveApiBaseURL(apiConfig?: ApiServerConfig): string {
  if (!apiConfig?.baseURL?.trim()) {
    return `${DEFAULT_API_CONFIG.protocol}://${DEFAULT_API_CONFIG.baseURL}`;
  }
  return `${apiConfig.protocol}://${apiConfig.baseURL.trim().replace(/^\/+|\/+$/g, '')}`;
}
