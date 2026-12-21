// Normaliza arte para o servidor em segundo plano (--headless), que roda sem nativeImage.
// Conecta no servidor local (porta e token nos argumentos) e troca linhas JSON {id,kind,b64} → {id,b64}.
const {app,nativeImage}=require('electron');
const net=require('node:net');
const {artNormalize}=require('../art-normalize.cjs');
const port=Number(process.argv[2])||0,token=process.argv[3]||'';
app.disableHardwareAcceleration();
app.whenReady().then(()=>{
 if(!port)return app.quit();
 const sock=net.connect(port,'127.0.0.1');let buf='';
 sock.setEncoding('utf8');
 sock.on('connect',()=>sock.write(JSON.stringify({token})+'\n'));
 sock.on('data',d=>{
  buf+=d;let i;
  while((i=buf.indexOf('\n'))>=0){
   const line=buf.slice(0,i);buf=buf.slice(i+1);if(!line.trim())continue;let id=null;
   try{const job=JSON.parse(line);id=job.id;const out=artNormalize(nativeImage,Buffer.from(String(job.b64||''),'base64'),job.kind);sock.write(JSON.stringify({id,b64:out.toString('base64')})+'\n');}
   catch(e){sock.write(JSON.stringify({id,error:String(e&&e.message||e)})+'\n');}
  }
 });
 sock.on('close',()=>app.quit());
 sock.on('error',()=>app.quit());
});
