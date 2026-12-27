export type CardFormat = 'story' | 'square' | 'wide'
export interface VerseShareData {
  surah: string; surahNumber: number; ayahNumber: number
  arabic: string; transliteration: string; meal?: string; status?: 'taslak' | 'incelendi'; url: string
}
type Kind = 'arabic' | 'transliteration' | 'meal'
interface CardSpec { width: number; height: number; margin: number; top: number; bottom: number; arabic: number; latin: number; meal: number; label: number; brand: number; ref: number; logo: number; headerY: number; footerY: number }
export const CARD_FORMATS: Record<CardFormat, CardSpec> = {
  story: { width: 1080, height: 1920, margin: 100, top: 330, bottom: 1650, arabic: 76, latin: 41, meal: 45, label: 27, brand: 35, ref: 58, logo: 76, headerY: 135, footerY: 1685 },
  square: { width: 1080, height: 1080, margin: 80, top: 226, bottom: 900, arabic: 62, latin: 35, meal: 38, label: 24, brand: 27, ref: 45, logo: 56, headerY: 60, footerY: 950 },
  wide: { width: 1600, height: 900, margin: 100, top: 188, bottom: 750, arabic: 62, latin: 34, meal: 38, label: 23, brand: 28, ref: 43, logo: 52, headerY: 47, footerY: 787 },
}
export interface CardText { kind: Kind; text: string }
export interface VerseCard { blob: Blob; sections: CardText[]; width: number; height: number; filename: string }
interface Segment { kind: Kind; label: string; font: string; rtl: boolean; lines: string[]; lineHeight: number; baseline: number }
interface DrawLine { kind: Kind; text: string; font: string; rtl: boolean; height: number; baseline: number; label: boolean; gapBefore?: number }
interface LayoutPage { lines: DrawLine[]; height: number }
const ARABIC_FONT = "'Amiri', 'Noto Naskh Arabic', serif"
const LATIN_FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif"
let assetsPromise: Promise<HTMLImageElement | null> | undefined
function loadAssets() {
  return assetsPromise ??= (async () => {
    // The same locally hosted Quranic font the reader uses. No external API.
    if (document.fonts) {
      await Promise.allSettled([document.fonts.load('76px Amiri'), document.fonts.load('62px "Noto Naskh Arabic"')])
    }
    const img = new Image()
    const ready = new Promise<HTMLImageElement | null>(resolve => { img.onload = () => resolve(img); img.onerror = () => resolve(null) })
    img.src = import.meta.env.BASE_URL + 'icon-192.png'
    return ready
  })()
}
const asWords = (s: string) => s.trim().split(/\s+/u).filter(Boolean)
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const words = asWords(text), lines: string[] = []; let line = ''
  for (const word of words) {
    const candidate = line ? line + ' ' + word : word
    if (line && ctx.measureText(candidate).width > width) { lines.push(line); line = word } else line = candidate
  }
  if (line) lines.push(line)
  return lines
}
function makeSegment(ctx: CanvasRenderingContext2D, kind: Kind, label: string, text: string, size: number, width: number): Segment {
  const rtl = kind === 'arabic', family = rtl ? ARABIC_FONT : LATIN_FONT
  const words = asWords(text)
  ctx.direction = rtl ? 'rtl' : 'ltr'
  ctx.font = (rtl ? '' : '500 ') + size + 'px ' + family
  const widest = Math.max(0, ...words.map(w => ctx.measureText(w).width))
  if (widest > width) { size = Math.max(12, Math.floor(size * width / widest * .96)); ctx.font = (rtl ? '' : '500 ') + size + 'px ' + family }
  const lines = wrap(ctx, text, width)
  const ascent = Math.max(size * .72, ...lines.map(w => ctx.measureText(w).actualBoundingBoxAscent || 0))
  const descent = Math.max(size * .22, ...lines.map(w => ctx.measureText(w).actualBoundingBoxDescent || 0))
  const lineHeight = Math.ceil(Math.max(size * (rtl ? 1.6 : 1.43), ascent + descent + size * .22))
  return { kind, label, font: ctx.font, rtl, lines, lineHeight, baseline: Math.ceil(ascent + (lineHeight - ascent - descent) / 2) }
}
function paginate(ctx: CanvasRenderingContext2D, data: VerseShareData, spec: CardSpec): LayoutPage[] {
  const width = spec.width - 2 * spec.margin, available = spec.bottom - spec.top
  const sections = [
    makeSegment(ctx, 'arabic', 'ARAPÇA', data.arabic, spec.arabic, width),
    makeSegment(ctx, 'transliteration', 'OKUNUŞ', data.transliteration, spec.latin, width),
    ...(data.meal ? [makeSegment(ctx, 'meal', data.status === 'incelendi' ? 'TÜRKÇE MEAL · İNCELENDİ' : 'TÜRKÇE MEAL · TASLAK', data.meal, spec.meal, width)] : []),
  ].filter(x => x.lines.length)
  const pages: LayoutPage[] = [{ lines: [], height: 0 }]
  const page = () => pages[pages.length - 1]
  const fresh = () => pages.push({ lines: [], height: 0 })
  const labelHeight = Math.ceil(spec.label * 1.8), gap = spec.label * .95
  const add = (line: DrawLine) => { page().lines.push(line); page().height += line.height }
  for (const section of sections) {
    let i = 0
    while (i < section.lines.length) {
      const space = page().lines.length ? gap : 0
      if (page().lines.length && page().height + space + labelHeight + section.lineHeight > available) fresh()
      const gapBefore=page().lines.length?gap:0
      page().height+=gapBefore
      add({ kind: section.kind, text: section.label + (i ? ' · DEVAM' : ''), font: '700 '+spec.label+'px '+LATIN_FONT, rtl: false, height: labelHeight, baseline: spec.label, label: true,gapBefore })
      do {
        add({ kind: section.kind, text: section.lines[i++], font: section.font, rtl: section.rtl, height: section.lineHeight, baseline: section.baseline, label: false })
      } while (i < section.lines.length && page().height + section.lineHeight <= available)
      if (i < section.lines.length) fresh()
    }
  }
  return pages.filter(p => p.lines.length)
}
function rounded(ctx: CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number) {
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()
}
function fitted(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number, weight: number, color: string, align: CanvasTextAlign='left') {
  ctx.direction='ltr';ctx.textAlign=align;ctx.fillStyle=color
  ctx.font=weight+' '+size+'px '+LATIN_FONT
  const measured=ctx.measureText(text).width
  if(measured>width)ctx.font=weight+' '+Math.max(15,Math.floor(size*width/measured*.97))+'px '+LATIN_FONT
  ctx.fillText(text,x,y)
}
function draw(ctx: CanvasRenderingContext2D, data: VerseShareData, spec: CardSpec, page: LayoutPage, i: number, total: number, logo: HTMLImageElement | null) {
  const {width:w,height:h,margin:m}=spec
  ctx.clearRect(0,0,w,h)
  const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#16483a');bg.addColorStop(.53,'#113d32');bg.addColorStop(1,'#092a22');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  const light=ctx.createRadialGradient(w*.78,h*.12,0,w*.78,h*.12,w*.73);light.addColorStop(0,'#a5d9a840');light.addColorStop(.48,'#60a77b18');light.addColorStop(1,'#9bdea000');ctx.fillStyle=light;ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#d4c39266';ctx.lineWidth=2;rounded(ctx,m*.42,m*.42,w-m*.84,h-m*.84,28);ctx.stroke()
  // Subtle green light rings; no pattern competes with the source text.
  ctx.save();ctx.strokeStyle='#c4e4b518';ctx.lineWidth=2
  for (const r of [w*.16,w*.2,w*.24]){ctx.beginPath();ctx.arc(w*.96,-h*.015,r,0,Math.PI*2);ctx.stroke()}ctx.restore()
  const ly=spec.headerY
  if(logo){ctx.save();rounded(ctx,m,ly,spec.logo,spec.logo,18);ctx.clip();ctx.drawImage(logo,m,ly,spec.logo,spec.logo);ctx.restore()}
  const x=m+(logo?spec.logo+20:0)
  fitted(ctx,'KUR’AN HAYATIMDA',x,ly+spec.brand+2,w-x-m-spec.margin*.3,spec.brand,750,'#eaf8e5')
  fitted(ctx,'Oku · Anla · Keşfet',x,ly+spec.brand*1.92,w-x-m,spec.label*.87,500,'#bdd8c6')
  const ref=data.surah+' · '+data.surahNumber+':'+data.ayahNumber
  fitted(ctx,ref,m,ly+spec.logo+spec.ref+15,w-2*m,spec.ref,750,'#f7f2dc')
  ctx.strokeStyle='#b6d7af55';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(m,spec.top-20);ctx.lineTo(w-m,spec.top-20);ctx.stroke()
  const available=spec.bottom-spec.top
  let y=spec.top+Math.max(0,(available-page.height)*.33)
  for(const line of page.lines){
    // Preserve each word exactly; spacing is only changed by visual wrapping.
    y+=line.gapBefore||0
    ctx.direction=line.rtl?'rtl':'ltr';ctx.textAlign=line.rtl?'center':'left';ctx.font=line.font
    ctx.fillStyle=line.label?'#c4dfb8':line.kind==='transliteration'?'#e6ede5':'#fffef4'
    ctx.fillText(line.text,line.rtl?w/2:m,y+line.baseline)
    y+=line.height

  }
  const fy=spec.footerY
  ctx.strokeStyle='#b6d7af55';ctx.beginPath();ctx.moveTo(m,fy-26);ctx.lineTo(w-m,fy-26);ctx.stroke()
  fitted(ctx,'kuranhayatimda.com',m,fy+spec.brand*.75,w-2*m,spec.brand*.92,700,'#f4f9ec')
  const source=data.surahNumber+':'+data.ayahNumber+' · '+(total>1?(i+1)+' / '+total+' · ':'')+(data.meal?'Kaynak ayeti oku':'Meal henüz hazır değil')
  fitted(ctx,source,m,fy+spec.brand*1.75,w-2*m,spec.label*.92,500,'#bfd9c9')
  const url=data.url.replace(/^https?:\/\//,'')
  fitted(ctx,url,m,fy+spec.brand*2.63,w-2*m,spec.label*.88,500,'#9ec3ae')
}
export function verseShareText(data: VerseShareData) {
  const ref=data.surah+' '+data.ayahNumber
  return [data.arabic,data.transliteration,data.meal? (data.status==='incelendi'?'Türkçe meal: ':'Türkçe meal (taslak): ')+data.meal:'', '('+ref+' · '+data.surahNumber+':'+data.ayahNumber+')','Kur’an Hayatımda'].filter(Boolean).join('\n\n')
}
export async function createVerseCards(data: VerseShareData, format: CardFormat): Promise<VerseCard[]> {
  const spec=CARD_FORMATS[format],logo=await loadAssets()
  const canvas=document.createElement('canvas');canvas.width=spec.width;canvas.height=spec.height
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Görsel oluşturma desteklenmiyor.')
  const pages=paginate(ctx,data,spec)
  if(!pages.length)throw new Error('Paylaşıma hazır ayet metni yok.')
  const cards:VerseCard[]=[]
  for(let i=0;i<pages.length;i++){
    draw(ctx,data,spec,pages[i],i,pages.length,logo)
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Görsel kaydedilemedi.')),'image/png'))
    const sections:CardText[]=[]
    for(const line of pages[i].lines){if(line.label)continue;const last=sections[sections.length-1];if(last?.kind===line.kind)last.text+=' '+line.text;else sections.push({kind:line.kind,text:line.text})}
    cards.push({blob,sections,width:spec.width,height:spec.height,filename:'kuran-'+data.surahNumber+'-'+data.ayahNumber+'-'+format+(pages.length>1?'-'+(i+1)+'-of-'+pages.length:'')+'.png'})
  }
  return cards
}
