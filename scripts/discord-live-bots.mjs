// Temporary live Discord test: ten bots, no result votes or evidence uploads.
import {PrismaClient} from '@prisma/client';
import {io} from 'socket.io-client';
const db=new PrismaClient();
const secret=process.env.RT_BOT_SECRET;
const until=Number(process.env.RT_BOT_EXPIRES);
if(!secret || secret.length<32 || !Number.isFinite(until) || until<=Date.now()) throw Error('Temporary bot authorization missing or expired');
const ids=Array.from({length:10},(_,i)=>`discord-live-test-${String(i+1).padStart(2,'0')}`);
const sockets=[];
for(const [i,id] of ids.entries()) {
  await db.player.upsert({where:{id},update:{rank:'eternity',rankScore:1300,cooldownUntil:null},create:{id,mosklubId:`MSK-DCTEST${i+1}`,name:`Teste Discord ${i+1}`,nickname:`Bot Teste ${i+1}`,rank:'eternity',rankScore:1300,isBot:true,playRole:'FLEX',playRoles:['FLEX']}});
  const socket=io('http://localhost:4000',{path:'/rt/socket.io',auth:{token:`bot:${secret}:${id}`},transports:['websocket']});
  sockets.push(socket);
  let queued=false; const done=new Set();
  socket.on('connect',()=>{if(!queued){queued=true;socket.emit('queue:join',reply=>console.log(JSON.stringify({bot:id,queue:reply})));}});
  socket.on('connect_error',()=>console.log(JSON.stringify({bot:id,error:'connection-failed'})));
  socket.on('state',state=>{
    const m=state.match; if(!m)return;
    if(m.status==='READY_CHECK'&&!m.readyIds.includes(id))socket.emit('match:accept');
    if(m.status==='MAP_VETO'&&m.teams[m.vetoTurn]?.includes(id)&&m.teams[m.vetoTurn].find(p=>ids.includes(p))===id){
      const key=`${m.id}:${m.vetoes.length}`;
      const map=m.maps.find(map=>!m.vetoes.some(v=>v.map===map));
      if(map&&!done.has(key)){done.add(key);socket.emit('match:veto',map);}
    }
    if(m.status==='LOBBY_CREATING'&&m.hostId===id&&!done.has(m.id)){done.add(m.id);socket.emit('match:code','TESTE DISCORD');}
    if(Date.now()>=until-5000 && ['LOBBY_CREATING','IN_PROGRESS'].includes(m.status))socket.emit('match:cancel');
  });
}
console.log(JSON.stringify({bots:10,rank:'Eternity',expiresAt:new Date(until).toISOString(),resultsDisabled:true}));
await db.$disconnect();
setTimeout(()=>{for(const s of sockets){s.emit('match:cancel');s.emit('queue:leave');}setTimeout(()=>{sockets.forEach(s=>s.disconnect());process.exit(0);},1000);},Math.max(0,until-Date.now()));
