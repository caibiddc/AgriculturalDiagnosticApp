import {localGet,localSet,localRemove} from './storage';
export async function loadRememberedAccount() {
 await localRemove('password'); // Migrate away from legacy cleartext password storage.
 return localGet('login');
}
export async function rememberAccount(login: string, enabled: boolean) {
 await localRemove('password');
 if(enabled) await localSet('login',login);else await localRemove('login');
}
