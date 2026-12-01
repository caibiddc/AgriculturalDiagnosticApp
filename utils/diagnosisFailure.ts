import type {DiagnosisHistory} from '@/api/interface/diagnosis';

export function getDiagnosisFailureMessage(
  diagnosis: Pick<DiagnosisHistory, 'status' | 'diagnosisResult'>,
): string | undefined {
  if (diagnosis.status !== 'failed') return;

  if (diagnosis.diagnosisResult?.failureReason === 'crop_mismatch') {
    return '模型判断与所选作物不一致。请核对作物，或选择通用叶片分类再试。';
  }
  return '本次诊断未完成，请稍后重试。';
}
