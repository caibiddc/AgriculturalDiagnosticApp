import {newPasswordSchema} from '../utils/passwordPolicy';

test('mobile registration and reset forms accept 8–11 characters but reject 7',()=>{
 for(const value of ['N7!vQ2$r','N7!vQ2$rL9@']) expect(newPasswordSchema.safeParse(value).success).toBe(true);
 expect(newPasswordSchema.safeParse('N7!vQ2$').success).toBe(false);
});
import {loadRememberedAccount,rememberAccount} from '../utils/rememberAccount';
import {localGet,localSet,localRemove} from '../utils/storage';
jest.mock('../utils/storage',()=>({localGet:jest.fn(),localSet:jest.fn(),localRemove:jest.fn()}));
beforeEach(()=>jest.clearAllMocks());
it('allows long passphrases and rejects short or bcrypt truncated values',()=>{
 expect(newPasswordSchema.safeParse('Use a long passphrase').success).toBe(true);
 for(const p of ['123456','x'.repeat(73),'病'.repeat(25)])expect(newPasswordSchema.safeParse(p).success).toBe(false);
});
it('migrates old plaintext password storage and only remembers the account',async()=>{
 (localGet as jest.Mock).mockResolvedValue('fixture');expect(await loadRememberedAccount()).toBe('fixture');
 await rememberAccount('fixture',true);expect(localRemove).toHaveBeenCalledWith('password');expect(localSet).toHaveBeenCalledWith('login','fixture');expect(localSet).toHaveBeenCalledTimes(1);
 await rememberAccount('fixture',false);expect(localRemove).toHaveBeenCalledWith('login');
});
