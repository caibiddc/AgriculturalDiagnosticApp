import {z} from 'zod';
export function utf8Bytes(value: string) {
 return [...value].reduce((bytes,char)=>{const code=char.codePointAt(0)!;return bytes+(code<=0x7f?1:code<=0x7ff?2:code<=0xffff?3:4);},0);
}
export const newPasswordSchema=z.string().refine(value=>[...value].length>=8 && utf8Bytes(value)<=72,'新密码至少8个字符，UTF-8编码不超过72字节');
