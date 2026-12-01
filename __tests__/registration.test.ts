import {registrationError, registrationSchema} from '../utils/registration';

describe('registration', () => {
  const form = (password: string, confirmpassword = password) =>
    registrationSchema.safeParse({
      email: '  plantgrower@example.invalid  ', password, confirmpassword,
    });

  it('normalizes the email and accepts a compliant eight-character password', () => {
    expect(form('N7!vQ2$r')).toEqual({
      success: true,
      data: {email: 'plantgrower@example.invalid', password: 'N7!vQ2$r', confirmpassword: 'N7!vQ2$r'},
    });
  });

  it.each([
    ['He!plant7', '邮箱用户名片段'],
    ['N5!abc!x', '三个连续'],
    ['N5!321!x', '三个连续'],
    ['N5!AAA!x', '三个相同'],
    ['N5!x y!w', '空白'],
    ['abcdefgh', '至少三类'],
  ])('rejects insecure passwords before submission', (password, reason) => {
    const result = form(password);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.password).toContainEqual(expect.stringContaining(reason));
    }
  });

  it('shows confirmation errors next to their field', () => {
    const result = form('N7!vQ2$r', 'N7!vQ2$t');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.confirmpassword).toContain('两次输入的密码不一致');
    }
  });

  it('handles NestJS validation arrays, duplicate email, throttling and network failures', () => {
    expect(registrationError({response: {status: 400, data: {message: ['邮箱格式不正确', '密码须符合要求']}}}))
      .toBe('邮箱格式不正确\n密码须符合要求');
    expect(registrationError({response: {status: 400, data: {message: '邮箱已被注册'}}})).toBe('邮箱已被注册');
    expect(registrationError({response: {status: 429}})).toContain('过于频繁');
    expect(registrationError({code: 'ERR_NETWORK'})).toContain('服务器地址');
    expect(registrationError({code: 'ECONNABORTED'})).toContain('超时');
    expect(registrationError(undefined)).toContain('注册失败');
  });
});
