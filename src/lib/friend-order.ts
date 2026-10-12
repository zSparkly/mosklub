export function orderFriends<T extends {favoriteAt?:string|null;friendsSince:string}>(friends:readonly T[]):T[]{
  return [...friends].sort((a,b)=>{
    const fa=a.favoriteAt?Date.parse(a.favoriteAt):0,fb=b.favoriteAt?Date.parse(b.favoriteAt):0;
    return fb-fa || Date.parse(b.friendsSince)-Date.parse(a.friendsSince);
  });
}
