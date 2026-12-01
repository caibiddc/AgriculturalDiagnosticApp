import {z} from 'zod';
import {newPasswordSchema} from './passwordPolicy';

export const registrationSchema = z.object({
  email: z.string().trim().min(1, '请输入邮箱')
    .max(100, '邮箱长度不能超过100个字符').email('请输入有效的邮箱地址'),
  password: newPasswordSchema,
  confirmpassword: z.string().min(1, '请确认密码'),
  acceptTerms: z.boolean().optional(),
}).superRefine(({email, password, confirmpassword}, context) => {
  const normalized = password.normalize('NFKC').toLowerCase();
  const characterTypes = [/[A-Z]/, /[a-z]/, /[0-9]/, /[^\p{L}\p{N}\s]/u];
  const name = [...email.normalize('NFKC').toLowerCase().split('@')[0]];
  const fragmentLength = Math.min(3, name.length);
  const containsName = fragmentLength > 0 && name.some((_, index) =>
    index <= name.length - fragmentLength &&
    normalized.includes(name.slice(index, index + fragmentLength).join('')),
  );
  const containsSequence = ['0123456789', 'abcdefghijklmnopqrstuvwxyz'].some(alphabet =>
    [...alphabet].slice(0, -2).some((_, index) => {
      const part = alphabet.slice(index, index + 3);
      return normalized.includes(part) || normalized.includes([...part].reverse().join(''));
    }),
  );
  let message = '';
  if (/\s/u.test(password)) message = '密码不能含有空白字符';
  else if (characterTypes.filter(pattern => pattern.test(password)).length < 3) {
    message = '密码须包含大小写字母、数字、符号中的至少三类';
  } else if (containsName) message = '密码不能包含邮箱用户名片段';
  else if (containsSequence) message = '密码不能包含三个连续的数字或字母';
  else if (/(.)\1\1/u.test(normalized)) message = '密码不能包含三个相同的连续字符';
  if (message) context.addIssue({code: 'custom', path: ['password'], message});
  if (password !== confirmpassword) {
    context.addIssue({code: 'custom', path: ['confirmpassword'], message: '两次输入的密码不一致'});
  }
});

export type RegistrationForm = z.infer<typeof registrationSchema>;

export function registrationError(failure: unknown): string {
  const error = failure as {
    code?: string | number;
    message?: unknown;
    response?: {status?: number; data?: {message?: unknown}};
  } | null | undefined;
  const status = error?.response?.status ?? error?.code;
  if (status === 429) return '注册请求过于频繁，请稍后再试。';
  const message = error?.response?.data?.message ?? (typeof status === 'number' ? error?.message : undefined);
  const messages = Array.isArray(message) ? message : [message];
  const details = [...new Set(messages.filter((item): item is string =>
    typeof item === 'string' && !!item.trim(),
  ))].join('\n');
  if (details) return details;
  if (status === 'ECONNABORTED' || status === 'ETIMEDOUT') return '注册请求超时，请稍后再试。';
  if (status === 'ERR_NETWORK' || error?.message === 'No internet connection') {
    return '连接不到服务器，请检查网络和 App 的服务器地址。';
  }
  return '注册失败，请稍后再试。';
}
