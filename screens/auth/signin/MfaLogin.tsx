import React, {useEffect, useState} from 'react';
import {View, Text, TextInput, Pressable, ScrollView} from 'react-native';
import {mfaSetupApi, mfaVerifyApi} from '@/api/modules/auth';
import {ResLogin} from '@/api/interface/auth';

export default function MfaLogin({challenge, onAuthenticated, onBack}: {
  challenge: ResLogin; onAuthenticated: (token: string) => void; onBack: () => void;
}) {
  const [setup, setSetup] = useState<{secret: string; otpauth_uri: string}>();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [completed, setCompleted] = useState<{token: string; codes: string[]}>();
  useEffect(() => {
    let active = true;
    if (challenge.mfa_setup_required) {
      setBusy(true); setError('');
      mfaSetupApi(challenge.challenge_token!).then(response => {
        if (active) setSetup(response.data);
      }).catch(() => {if (active) setError('绑定信息加载失败，请重试或重新登录');})
        .finally(() => {if (active) setBusy(false);});
    }
    return () => {active = false;};
  }, [challenge, retry]);
  const submit = async () => {
    if (challenge.password_change_required && (!password || password !== confirm)) {setError('请填写新密码，并确认两次输入一致'); return;}
    setBusy(true); setError('');
    try {
      const response = await mfaVerifyApi({challenge_token: challenge.challenge_token!, code: code.trim(), new_password: challenge.password_change_required ? password : undefined});
      if (!response.data?.access_token) throw new Error('认证未完成');
      const codes = response.data.recovery_codes || [];
      setPassword(''); setConfirm(''); setCode('');
      if (codes.length) setCompleted({token: response.data.access_token, codes});
      else onAuthenticated(response.data.access_token);
    } catch (failure: any) {setError(failure?.response?.data?.message || '认证失败，请检查动态口令和密码；登录五分钟后失效');}
    finally {setBusy(false);}
  };
  const button = (label: string, action: () => void, disabled = false) => <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={action} style={{padding:12,backgroundColor:disabled ? '#ccc' : '#e1edff',marginVertical:6}}><Text>{label}</Text></Pressable>;
  if (completed) return <ScrollView><Text>认证器绑定成功，请安全保存以下一次性恢复码，仅本次显示。</Text><Text selectable>{completed.codes.join('\n')}</Text>{button('已安全保存，进入系统', () => onAuthenticated(completed.token))}</ScrollView>;
  return <ScrollView keyboardShouldPersistTaps="handled"><Text style={{fontSize:22,marginBottom:12}}>{challenge.mfa_setup_required ? '首次登录：绑定认证器' : '二次认证'}</Text>
    {challenge.mfa_setup_required && <View><Text>在支持 TOTP 的认证器中手动添加下方密钥。账号发行方 PlantDiag，六位动态口令，每30秒更新。请勿分享密钥。</Text>
      {setup ? <Text selectable accessibilityLabel="认证器密钥" style={{marginVertical:12}}>{setup.secret}</Text> : button('重新加载绑定信息', () => setRetry(value => value + 1), busy)}
    </View>}
    {!!error && <Text accessibilityRole="alert" style={{color:'#b91c1c'}}>{error}</Text>}
    {challenge.password_change_required && <View><Text>原密码需更新：8–72位，大小写字母、数字、符号中至少三类，不含用户名片段、三位连续数字或字母、三个相同字符或空白。</Text>
      <TextInput accessibilityLabel="新密码" placeholder="新密码" secureTextEntry autoCapitalize="none" value={password} onChangeText={setPassword} />
      <TextInput accessibilityLabel="确认新密码" placeholder="确认新密码" secureTextEntry autoCapitalize="none" value={confirm} onChangeText={setConfirm} />
    </View>}
    <TextInput accessibilityLabel="动态口令或恢复码" placeholder="动态口令或一次性恢复码" autoCapitalize="none" autoCorrect={false} textContentType="oneTimeCode" value={code} onChangeText={setCode} maxLength={35} />
    {button(busy ? '正在验证' : '验证并登录', submit, busy || (!!challenge.mfa_setup_required && !setup))}
    {button('返回重新登录', onBack, busy)}
  </ScrollView>;
}
