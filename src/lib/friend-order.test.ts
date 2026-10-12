import {expect,it} from 'vitest';
import {orderFriends} from './friend-order';
it('puts favorites first with newest favorite first, preserves normal friend ordering',()=>{
 const rows=[{id:'normal',friendsSince:'2026-10-12'},{id:'old',friendsSince:'2026-01-01',favoriteAt:'2026-10-10'},{id:'new',friendsSince:'2026-01-02',favoriteAt:'2026-10-12'}];
 expect(orderFriends(rows).map(r=>r.id)).toEqual(['new','old','normal']);
 expect(rows[0].id).toBe('normal');
 expect(orderFriends(rows.map(r=>({...r,favoriteAt:null}))).map(r=>r.id)).toEqual(['normal','new','old']);
});
