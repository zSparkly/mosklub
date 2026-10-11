const guild = process.env.DISCORD_GUILD_ID;
async function api(path, method='GET', body) {
  const r = await fetch(`https://discord.com/api/v10${path}`, {method,headers:{Authorization:`Bot ${process.env.DISCORD_BOT_TOKEN}`,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  if (!r.ok) throw new Error(`Discord HTTP ${r.status}`);
  return r.json();
}
const bot = await api('/users/@me');
const member = await api(`/guilds/${guild}/members/${bot.id}`);
const roles = await api(`/guilds/${guild}/roles`);
const channels = await api(`/guilds/${guild}/channels`);
if (process.argv.includes('--grant-ban')) {
  const role = roles.find(r=>r.id==='1558416244053512284');
  if (!role || !member.roles.includes(role.id)) throw new Error('Bot role mismatch');
  const updated = await api(`/guilds/${guild}/roles/${role.id}`,'PATCH',{permissions:(BigInt(role.permissions)|4n).toString()});
  console.log(JSON.stringify({addedPermission:'BanMembers',role:updated.id,permissions:updated.permissions}));
}
console.log(JSON.stringify({bot:bot.id,roles:roles.filter(r=>member.roles.includes(r.id)||r.name.includes('Warning')||r.name.includes('Bolinhas')).map(r=>({id:r.id,name:r.name,position:r.position,permissions:r.permissions})),channels:channels.filter(c=>c.name.includes('advert')).map(c=>({id:c.id,name:c.name,type:c.type}))}));
