import {registerApi} from '@/api/modules/auth';
import {Button, ButtonText} from '@/components/ui/button';
import {
  Checkbox,
  CheckboxIcon,
  CheckboxIndicator,
  CheckboxLabel,
} from '@/components/ui/checkbox';
import {
  FormControl,
  FormControlError,
  FormControlErrorIcon,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import {Heading} from '@/components/ui/heading';
import {HStack} from '@/components/ui/hstack';
import {
  ArrowLeftIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  Icon,
} from '@/components/ui/icon';
import {Input, InputField, InputIcon, InputSlot} from '@/components/ui/input';
import {LinkText} from '@/components/ui/link';
import {Pressable} from '@/components/ui/pressable';
import {Text} from '@/components/ui/text';
import {Toast, ToastTitle, useToast} from '@/components/ui/toast';
import {VStack} from '@/components/ui/vstack';
import {SignUpProps} from '@/routes/types';
import {zodResolver} from '@hookform/resolvers/zod';
import {Link} from '@react-navigation/native';
import {AlertTriangle} from 'lucide-react-native';
import React, {useState} from 'react';
import {Controller, useForm} from 'react-hook-form';
import {AuthLayout} from '../../../components/layout/AuthLayout';

import {RegistrationForm, registrationError, registrationSchema} from '../../../utils/registration';

const SignUpWithLeftBackground: React.FC<SignUpProps> = ({navigation}) => {
  const {
    control,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<RegistrationForm>({
    resolver: zodResolver(registrationSchema),
  });
  const toast = useToast();

  const [submitError, setSubmitError] = useState('');

  const onSubmit = async ({email, password}: RegistrationForm) => {
    setSubmitError('');
    try {
      const response = await registerApi({email, password});
      if (response.code !== 201) {
        setSubmitError(registrationError(response));
        return;
      }
      toast.show({
        placement: 'top',
        render: ({id}) => (
          <Toast nativeID={id} variant="solid" action="success">
            <ToastTitle>{response.message || '注册成功，请登录'}</ToastTitle>
          </Toast>
        ),
      });
      reset();
      navigation.popTo('SignIn');
    } catch (error) {
      setSubmitError(registrationError(error));
    }
  };
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleState = () => {
    setShowPassword(showState => {
      return !showState;
    });
  };

  const handleConfirmPwState = () => {
    setShowConfirmPassword(showState => {
      return !showState;
    });
  };

  return (
    <VStack className="max-w-[440px] w-full" space="md">
      <VStack className="md:items-center" space="md">
        <Pressable
          onPress={() => {
            navigation.goBack();
          }}>
          <Icon
            as={ArrowLeftIcon}
            className="md:hidden stroke-background-800"
            size="xl"
          />
        </Pressable>
        <VStack>
          <Heading className="md:text-center" size="3xl">
            注册
          </Heading>
          <Text>注册并开始使用“病害智能诊断系统”</Text>
        </VStack>
      </VStack>
      <VStack className="w-full">
        <VStack space="xl" className="w-full">
          <FormControl isInvalid={!!errors.email}>
            <FormControlLabel>
              <FormControlLabelText>邮箱</FormControlLabelText>
            </FormControlLabel>
            <Controller
              name="email"
              defaultValue=""
              control={control}
              render={({field: {onChange, onBlur, value}}) => (
                <Input>
                  <InputField
                    className="text-sm"
                    placeholder="请输入邮箱"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    type="text"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    returnKeyType="done"
                  />
                </Input>
              )}
            />
            <FormControlError>
              <FormControlErrorIcon size="md" as={AlertTriangle} />
              <FormControlErrorText>
                {errors?.email?.message}
              </FormControlErrorText>
            </FormControlError>
          </FormControl>
          <FormControl isInvalid={!!errors.password}>
            <FormControlLabel>
              <FormControlLabelText>密码</FormControlLabelText>
            </FormControlLabel>
            <Controller
              defaultValue=""
              name="password"
              control={control}
              render={({field: {onChange, onBlur, value}}) => (
                <Input>
                  <InputField
                    className="text-sm"
                    placeholder="请输入密码"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    returnKeyType="done"
                    type={showPassword ? 'text' : 'password'}
                  />
                  <InputSlot onPress={handleState} className="pr-3">
                    <InputIcon as={showPassword ? EyeIcon : EyeOffIcon} />
                  </InputSlot>
                </Input>
              )}
            />
            <FormControlError>
              <FormControlErrorIcon size="sm" as={AlertTriangle} />
              <FormControlErrorText>
                {errors?.password?.message}
              </FormControlErrorText>
            </FormControlError>
          </FormControl>
          <FormControl isInvalid={!!errors.confirmpassword}>
            <FormControlLabel>
              <FormControlLabelText>确认密码</FormControlLabelText>
            </FormControlLabel>
            <Controller
              defaultValue=""
              name="confirmpassword"
              control={control}
              render={({field: {onChange, onBlur, value}}) => (
                <Input>
                  <InputField
                    placeholder="确认密码"
                    className="text-sm"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    returnKeyType="done"
                    type={showConfirmPassword ? 'text' : 'password'}
                  />
                  <InputSlot onPress={handleConfirmPwState} className="pr-3">
                    <InputIcon
                      as={showConfirmPassword ? EyeIcon : EyeOffIcon}
                    />
                  </InputSlot>
                </Input>
              )}
            />
            <FormControlError>
              <FormControlErrorIcon size="sm" as={AlertTriangle} />
              <FormControlErrorText>
                {errors?.confirmpassword?.message}
              </FormControlErrorText>
            </FormControlError>
          </FormControl>

          <Controller
            name="acceptTerms"
            defaultValue={false}
            control={control}
            render={({field: {onChange, value}}) => (
              <Checkbox
                size="sm"
                value="同意使用条款和隐私政策"
                isChecked={value}
                onChange={onChange}
                accessibilityLabel="我接受使用条款和隐私政策">
                <CheckboxIndicator>
                  <CheckboxIcon as={CheckIcon} />
                </CheckboxIndicator>
                <CheckboxLabel>我接受使用条款和隐私政策</CheckboxLabel>
              </Checkbox>
            )}
          />
        </VStack>

        <VStack className="w-full my-7" space="lg">
          {!!submitError && <Text accessibilityRole="alert" className="text-error-700">{submitError}</Text>}
          <Button className="w-full" isDisabled={isSubmitting} onPress={handleSubmit(onSubmit, () => setSubmitError(''))}>
            <ButtonText className="font-medium">{isSubmitting ? '正在注册' : '注册'}</ButtonText>
          </Button>
        </VStack>
        <HStack className="self-center" space="sm">
          <Text size="md">已经有账号了?</Text>
          <Link screen={'SignIn'}>
            <LinkText
              className="font-medium text-primary-700 group-hover/link:text-primary-600 group-hover/pressed:text-primary-700"
              size="md">
              登录
            </LinkText>
          </Link>
        </HStack>
      </VStack>
    </VStack>
  );
};

export const SignUp: React.FC<SignUpProps> = props => {
  return (
    <AuthLayout>
      <SignUpWithLeftBackground {...props} />
    </AuthLayout>
  );
};
