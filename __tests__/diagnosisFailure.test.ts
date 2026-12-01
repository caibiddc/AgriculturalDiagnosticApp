import {getDiagnosisFailureMessage} from '@/utils/diagnosisFailure';

it('gives actionable instructions for a stored crop mismatch', () => {
  expect(getDiagnosisFailureMessage({
    status: 'failed',
    diagnosisResult: {status: 'failed', failureReason: 'crop_mismatch'},
  })).toContain('通用叶片分类');
});

it('uses a generic instruction for older failures and ignores stale results while processing', () => {
  expect(getDiagnosisFailureMessage({status: 'failed', diagnosisResult: null}))
    .toBe('本次诊断未完成，请稍后重试。');
  expect(getDiagnosisFailureMessage({
    status: 'processing',
    diagnosisResult: {status: 'failed', failureReason: 'crop_mismatch'},
  })).toBeUndefined();
});
