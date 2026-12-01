import {AxiosError} from 'axios';
import {logSafeError, safeErrorSummary} from '../utils/safeLog';

describe('safe request error diagnostics', () => {
  it('logs only the HTTP category and status, excluding Axios authorization and request/response data', () => {
    const error = new AxiosError('fixture-sensitive-message', 'ERR_BAD_RESPONSE', {
      headers: {Authorization: 'Bearer fixture-sensitive-token'}, data: {password: 'fixture-sensitive-password'},
    } as any, undefined, {status: 500, data: {token: 'fixture-response-token'}} as any);
    const serialize = jest.spyOn(error, 'toJSON');
    const log = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      logSafeError('image upload failed', error);
      expect(log).toHaveBeenCalledWith('image upload failed', {category: 'http', status: 500});
      expect(JSON.stringify(log.mock.calls)).not.toContain('fixture-sensitive');
      expect(serialize).not.toHaveBeenCalled();
    } finally {log.mockRestore(); serialize.mockRestore();}
  });
  it('keeps useful cancellation/network/timeout categories without messages or body data', () => {
    for (const [code, category] of [['ERR_CANCELED', 'cancelled'], ['ERR_NETWORK', 'network'], ['ECONNABORTED', 'timeout']]) {
      expect(safeErrorSummary({code, message: 'fixture-sensitive', config: {password: 'fixture-sensitive'}})).toEqual({category, status: null});
    }
  });
  it('diagnostic failures and arbitrary application error payloads never leak or throw', () => {
    expect(safeErrorSummary({message: 'fixture-sensitive', data: {access_token: 'fixture-sensitive'}})).toEqual({category: 'unknown', status: null});
    expect(safeErrorSummary({get response() {throw new Error('fixture-sensitive');}})).toEqual({category: 'unknown', status: null});
  });
});
