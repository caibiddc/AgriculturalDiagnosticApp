export interface DictItem {
  key: number;
  value: string;
}

export interface ReqLogin {
  login: string;
  password: string;
}

export interface ReqRegister {
  email: string;
  password: string;
}

export type ResLogin = {
  access_token?: string;
  challenge_token?: string;
  mfa_required?: boolean;
  mfa_setup_required?: boolean;
  password_change_required?: boolean;
  recovery_codes?: string[];
};

export type ResAuthButtons = {
  [propName: string]: any;
};

export type ResAuthDict = Array<DictItem>;
