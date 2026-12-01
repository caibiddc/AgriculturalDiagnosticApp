import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Pressable, Text, TextInput} from 'react-native';
import MfaLogin from '../screens/auth/signin/MfaLogin';
import {mfaSetupApi,mfaVerifyApi} from '../api/modules/auth';
jest.mock('../api/modules/auth',()=>({mfaSetupApi:jest.fn(),mfaVerifyApi:jest.fn()}));
const text=(tree:renderer.ReactTestRenderer)=>tree.root.findAllByType(Text).map(node=>node.props.children).flat().filter(value=>typeof value==='string').join(' ');
const press=(tree:renderer.ReactTestRenderer,label:string)=>tree.root.findAllByType(Pressable).find(node=>node.props.accessibilityLabel===label)!.props.onPress();
describe('mobile MFA login',()=>{
 beforeEach(()=>jest.resetAllMocks());
 it('does not authenticate on setup; requires OTP and acknowledgement of recovery codes',async()=>{
  (mfaSetupApi as jest.Mock).mockResolvedValue({data:{secret:'fixture-manual-key',otpauth_uri:'otpauth://fixture'}});
  (mfaVerifyApi as jest.Mock).mockResolvedValue({data:{access_token:'fixture-completed-token',recovery_codes:['fixture-recovery-code']}});
  const complete=jest.fn();let tree:renderer.ReactTestRenderer;
  await act(async()=>{tree=renderer.create(<MfaLogin challenge={{challenge_token:'fixture',mfa_required:true,mfa_setup_required:true}} onAuthenticated={complete} onBack={()=>{}}/>);});
  expect(text(tree!)).toContain('fixture-manual-key');expect(complete).not.toHaveBeenCalled();
  act(()=>tree!.root.findByType(TextInput).props.onChangeText('654321'));
  await act(async()=>{press(tree!,'验证并登录');});
  expect(mfaVerifyApi).toHaveBeenCalledWith({challenge_token:'fixture',code:'654321',new_password:undefined});expect(complete).not.toHaveBeenCalled();expect(text(tree!)).toContain('fixture-recovery-code');
  act(()=>press(tree!,'已安全保存，进入系统'));expect(complete).toHaveBeenCalledWith('fixture-completed-token');act(()=>tree!.unmount());
 });
 it('keeps session unauthenticated on verification errors and supports retry',async()=>{
  const complete=jest.fn();let tree:renderer.ReactTestRenderer;
  (mfaVerifyApi as jest.Mock).mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({data:{access_token:'new-token'}});
  await act(async()=>{tree=renderer.create(<MfaLogin challenge={{challenge_token:'fixture',mfa_required:true}} onAuthenticated={complete} onBack={()=>{}}/>);});
  act(()=>tree!.root.findByType(TextInput).props.onChangeText('654321'));
  await act(async()=>{press(tree!,'验证并登录');});expect(complete).not.toHaveBeenCalled();expect(text(tree!)).toContain('认证失败');
  await act(async()=>{press(tree!,'验证并登录');});expect(complete).toHaveBeenCalledWith('new-token');act(()=>tree!.unmount());
 });
 it('blocks incomplete password migration before sending verification',async()=>{
  const complete=jest.fn();let tree:renderer.ReactTestRenderer;
  await act(async()=>{tree=renderer.create(<MfaLogin challenge={{challenge_token:'fixture',mfa_required:true,password_change_required:true}} onAuthenticated={complete} onBack={()=>{}}/>);});
  await act(async()=>{press(tree!,'验证并登录');});expect(mfaVerifyApi).not.toHaveBeenCalled();expect(text(tree!)).toContain('确认两次输入一致');act(()=>tree!.unmount());
 });
});
