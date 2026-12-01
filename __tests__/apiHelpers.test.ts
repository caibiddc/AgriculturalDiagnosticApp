import {AxiosCanceler} from '../api/helper/axiosCancel';
import {DEFAULT_API_CONFIG, resolveApiBaseURL} from '../api/endpoint';
import globalReducer from '../store/modules/globalSlice';
import type {CustomInternalAxiosRequestConfig} from '../api/interface';

describe('mobile API configuration', () => {
  it('resolves the current server address', () => {
    expect(resolveApiBaseURL({protocol: 'https', baseURL: 'agri.example.edu.cn/api'}))
      .toBe('https://agri.example.edu.cn/api');
    expect(resolveApiBaseURL({protocol: 'http', baseURL: '192.168.0.5:3000/api/'}))
      .toBe('http://192.168.0.5:3000/api');
  });
  it('falls back when configuration has not been loaded', () => {
    expect(resolveApiBaseURL()).toBe('https://plantdiag.nwafu.edu.cn/api');
    expect(resolveApiBaseURL({protocol: 'http', baseURL: ' '})).toBe('https://plantdiag.nwafu.edu.cn/api');
  });
  it('starts Redux with the same verified HTTPS endpoint while retaining custom settings', () => {
    const initial = globalReducer(undefined, {type: 'init'});
    expect(initial.apiConfig).toEqual(DEFAULT_API_CONFIG);
    expect(resolveApiBaseURL(initial.apiConfig)).toBe('https://plantdiag.nwafu.edu.cn/api');
    const custom = {protocol: 'http' as const, baseURL: '10.0.2.2:8180/api'};
    const updated = globalReducer(initial, {type: 'global/setApiConfig', payload: custom});
    expect(updated.apiConfig).toEqual(custom);
    expect(resolveApiBaseURL(updated.apiConfig)).toBe('http://10.0.2.2:8180/api');
  });
});

describe('duplicate request cancellation', () => {
  const makeConfig = () => ({
    method: 'get',
    url: '/api/diagnosis/history',
  } as CustomInternalAxiosRequestConfig);

  it('does not abort a successfully completed request', () => {
    const canceler = new AxiosCanceler();
    const config = makeConfig();
    canceler.addPending(config);
    const signal = config.signal!;
    canceler.removePending(config);
    expect(signal.aborted).toBe(false);
    canceler.removeAllPending();
    expect(signal.aborted).toBe(false);
  });

  it('preserves a caller AbortSignal so navigation can cancel the request', () => {
    const canceler = new AxiosCanceler();
    const caller = new AbortController();
    const config = {...makeConfig(), signal: caller.signal};
    canceler.addPending(config);
    expect(config.signal).toBe(caller.signal);
    caller.abort();
    expect(config.signal.aborted).toBe(true);
    canceler.removePending(config);
  });

  it('cancels only the superseded request, not its replacement', () => {
    const canceler = new AxiosCanceler();
    const oldRequest = makeConfig();
    const newRequest = makeConfig();
    canceler.addPending(oldRequest);
    canceler.addPending(newRequest);
    expect(oldRequest.signal?.aborted).toBe(true);
    expect(newRequest.signal?.aborted).toBe(false);
    canceler.removePending(oldRequest);
    expect(newRequest.signal?.aborted).toBe(false);
    canceler.removeAllPending();
    expect(newRequest.signal?.aborted).toBe(true);
  });
});
