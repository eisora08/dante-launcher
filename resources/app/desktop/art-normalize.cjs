// Arte injetada na Steam no formato que a página do jogo espera: capa 2:3, banner 920x430, fundo
// 1920x620 e logo sem margens vazias (corte pelo alfa + respiro transparente) para não dominar a tela.
function artNormalize(nativeImage,bytes,kind){
 const img=nativeImage.createFromBuffer(bytes);if(img.isEmpty())return bytes;
 const fit=(w,h,q)=>{const s=img.getSize();
  // Tamanho e proporção já servem: devolve os bytes originais, sem recortar nem re-codificar.
  if(s.width>=w*.9&&s.width<=w*1.1&&s.height>=h*.9&&s.height<=h*1.1&&Math.abs((s.width/s.height)/(w/h)-1)<=.05)return bytes;
  const k=Math.max(w/s.width,h/s.height),rw=Math.max(w,Math.ceil(s.width*k)),rh=Math.max(h,Math.ceil(s.height*k));let out=s.width===rw&&s.height===rh?img:img.resize({width:rw,height:rh,quality:'best'});const z=out.getSize();if(z.width>w||z.height>h)out=out.crop({x:Math.max(0,Math.floor((z.width-w)/2)),y:Math.max(0,Math.floor((z.height-h)/2)),width:Math.min(w,z.width),height:Math.min(h,z.height)});return out.toJPEG(q);};
 if(kind==='cover')return fit(1200,1800,90);
 if(kind==='wide')return fit(920,430,90);
 if(kind==='hero')return fit(1920,620,88);
 if(kind==='logo'){
  const {width:w,height:h}=img.getSize(),bmp=img.toBitmap();if(bmp.length<w*h*4)return bytes;
  let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(bmp[(y*w+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x1<x0||y1<y0)return bytes;
  const cw=x1-x0+1,ch=y1-y0+1;let cut=(cw===w&&ch===h)?img:img.crop({x:x0,y:y0,width:cw,height:ch});
  const k=Math.min(1,800/Math.max(cw,ch));if(k<1)cut=cut.resize({width:Math.max(1,Math.round(cw*k)),height:Math.max(1,Math.round(ch*k)),quality:'best'});
  const s=cut.getSize(),padX=Math.round(s.width*.15),padY=Math.round(s.height*.15),W=s.width+padX*2,H=s.height+padY*2,src=cut.toBitmap(),canvas=Buffer.alloc(W*H*4);
  for(let y=0;y<s.height;y++)src.copy(canvas,((y+padY)*W+padX)*4,y*s.width*4,(y+1)*s.width*4);
  const padded=nativeImage.createFromBitmap(canvas,{width:W,height:H});return padded.isEmpty()?bytes:padded.toPNG();
 }
 return bytes;
}
module.exports={artNormalize};
