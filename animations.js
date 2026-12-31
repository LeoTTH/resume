const byId = id => document.getElementById(id)
const chapters = [
    [2020, 'Porsche Pro', 'porsche-pro', 'porsche.jpg', 'AUTOMOTIVE'],
    [2021, 'Realtor Manager', 'realtor-manager', 'realtor04.jpg', 'REAL ESTATE'],
    [2025, 'Software Development', 'education', 'leo.jpg', 'DEVELOPMENT']
]
const canvas = document.querySelector('.dial canvas')
const dial = document.querySelector('.dial input')
const ctx = canvas.getContext('2d')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const rad = Math.PI / 180
const accent = '#ff8738'

function ring(radius, color, width) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
}

function draw(angle, hover) {
    ctx.setTransform(1, 0, 0, 1, 600, 600)
    const metal = ctx.createLinearGradient(-370, -400, 370, 400)
    ;['#fafafa','#505156','#17191c','#a6aaaf','#242527','#eee'].forEach((c,i) => metal.addColorStop(i/5,c))
    const face = ctx.createRadialGradient(-90,-140,30,0,0,555)
    face.addColorStop(0,'#303237')
    face.addColorStop(.85,'#121315')
    face.addColorStop(1,'#030304')
    ctx.fillStyle = face
    ctx.beginPath()
    ctx.arc(0,0,558,0,Math.PI*2)
    ctx.fill()
    ring(555,metal,15)
    ring(536,'#606267',2)
    ring(448,'#55575a',2)
    ring(330,metal,3)
    ring(317,'#060707',8)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    for(let i=-135;i<=135;i+=1.5){
        ctx.save()
        ctx.rotate(i*rad)
        const major = i%27===0
        const lit = Math.abs(i-hover)<10
        ctx.fillStyle = lit || i>=108 ? accent : major ? '#fff' : '#999da1'
        ctx.fillRect(-3,-516,major?10:4,major?61:i%4.5===0?35:19)
        if(major){
            ctx.translate(0,-396)
            ctx.rotate(-i*rad)
            ctx.font='italic bold 51px Arial'
            ctx.fillText((i+135)/27,0,0)
        }
        ctx.restore()
    }
    ctx.save()
    ctx.rotate(angle*rad)
    ctx.shadowBlur=24
    ctx.shadowColor=accent
    ctx.fillStyle=accent
    ctx.beginPath()
    ctx.moveTo(-16,-324)
    ctx.lineTo(0,-526)
    ctx.lineTo(16,-324)
    ctx.fill()
    ctx.restore()
    const [year,,,,field]=chapters[Number(dial.value)]
    ctx.fillStyle=accent
    ctx.font='bold 28px monospace'
    ctx.fillText('C A R E E R',0,-129)
    ctx.font='bold 176px Arial'
    ctx.fillStyle='#fffaf1'
    ctx.fillText(year,0,0)
    ctx.font='30px monospace'
    ctx.fillText(field,0,131)
    ctx.font='italic bold 48px Arial'
    ctx.fillText('LT //',0,404)
    for(let i=0;i<3;i++){
        ctx.fillStyle=i===Number(dial.value)?accent:'#55585b'
        ctx.fillRect(i*61-86,237,50,8)
    }
}

let audio
byId('sound').onclick = async () => {
    audio ??= new AudioContext()
    await audio.resume()
    const enabled = byId('sound').getAttribute('aria-pressed') !== 'true'
    byId('sound').setAttribute('aria-pressed', String(enabled))
    byId('sound').textContent = enabled ? 'SFX ON' : 'SFX OFF'
}
function tick(){
    if(byId('sound').getAttribute('aria-pressed') !== 'true') return
    const oscillator=audio.createOscillator()
    const gain=audio.createGain()
    oscillator.frequency.value=950
    gain.gain.setValueAtTime(.045,audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.032)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start()
    oscillator.stop(audio.currentTime+.035)
}

let render3D
let angle=-108
let hover=Infinity
let frame
let visible=true
function render(){
    frame=0
    const target=Number(dial.value)*108-108
    angle = reduced.matches || Math.abs(target-angle)<.4 ? target : angle+(target-angle)*.16
    draw(angle,hover)
    render3D?.(hover)
    if(angle!==target) schedule()
}
function schedule(){
    if(visible && !frame) frame=requestAnimationFrame(render)
}
new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(visible) schedule()
}).observe(dial)
function selectChapter(i){
    dial.value=i
    const [year,title,id,image]=chapters[i]
    dial.setAttribute('aria-valuetext',year+' '+title)
    const card=byId('chapter')
    card.href='#'+id
    card.querySelector('img').src='images/'+image
    card.querySelector('small').textContent=year+' / 0'+(i+1)
    card.querySelector('strong').textContent=title
    tick()
    schedule()
}
dial.oninput=()=>selectChapter(Number(dial.value))
byId('prev').onclick=()=>selectChapter((Number(dial.value)+2)%3)
byId('next').onclick=()=>selectChapter((Number(dial.value)+1)%3)
dial.onpointermove=e=>{
    if(e.pointerType!=='mouse'||reduced.matches) return
    hover=Math.atan2(e.offsetX-dial.clientWidth/2,dial.clientHeight/2-e.offsetY)/rad
    schedule()
}
dial.onpointerleave=()=>{
    hover=Infinity
    schedule()
}
selectChapter(0)

const radio=byId('radio')
const player=byId('player')
radio.onclick=()=>{
    player.hidden=!player.hidden
    radio.setAttribute('aria-expanded',String(!player.hidden))
    if(!player.hidden && !player.querySelector('iframe')){
        const embed=document.createElement('iframe')
        embed.title='Apple Music — 日本遛狗神曲'
        embed.allow='encrypted-media; fullscreen'
        embed.src=player.querySelector('a').href.replace('music.apple.com','embed.music.apple.com')
        player.append(embed)
    }
}
document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!player.hidden){
        radio.click()
        radio.focus()
    }
})
window.addEventListener('scroll',()=>{
    byId('scroll-progress-fill').style.width=100*scrollY/(document.documentElement.scrollHeight-innerHeight)+'%'
},{passive:true})

// Keep the readable canvas face when WebGL is unavailable.
async function addBezel(){
    if(reduced.matches) return
    const layer=document.createElement('canvas')
    const gl=layer.getContext('webgl2',{alpha:true,antialias:true})
    if(!gl) return
    const THREE=await import('./vendor/three.module.min.js')
    const renderer=new THREE.WebGLRenderer({canvas:layer,context:gl,alpha:true,antialias:true})
    const scene=new THREE.Scene()
    const camera=new THREE.PerspectiveCamera(36,1,.1,20)
    camera.position.z=3.12
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.95,.032,24,180),
        new THREE.MeshPhongMaterial({color:0x65676c,specular:0xffffff,shininess:42}))
    const light=new THREE.DirectionalLight(0xffffff,3)
    const warm=new THREE.PointLight(0xff8833,2)
    warm.position.set(-.8,-.6,.45)
    scene.add(rim,light,warm,new THREE.AmbientLight(0xffffff,.35))
    layer.setAttribute('aria-hidden','true')
    layer.style.pointerEvents='none'
    canvas.after(layer)
    layer.onwebglcontextlost=()=>layer.remove()
    new ResizeObserver(()=>{
        const size=Math.min(1400,Math.round(canvas.clientWidth*devicePixelRatio))
        renderer.setSize(size,size,false)
        schedule()
    }).observe(canvas)
    render3D=degrees=>{
        const theta=Number.isFinite(degrees)?degrees*rad:-.7
        light.position.set(Math.sin(theta),Math.cos(theta),.68)
        rim.rotation.y=Math.sin(theta)*.105
        rim.rotation.x=Math.cos(theta)*.105
        renderer.render(scene,camera)
    }
    schedule()
}
addBezel().catch(()=>console.warn('Static instrument mode'))

// Use horizontal travel instead of the native slider's absolute tap position.
let drag
dial.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return
    e.preventDefault()
    dial.focus({preventScroll:true})
    dial.setPointerCapture(e.pointerId)
    drag={x:e.clientX,start:Number(dial.value)}
}
dial.addEventListener('pointermove',e=>{
    if(!drag || !dial.hasPointerCapture(e.pointerId)) return
    const step=Math.round((e.clientX-drag.x)/(dial.clientWidth*.28))
    const index=Math.max(0,Math.min(2,drag.start+step))
    if(index!==Number(dial.value)) selectChapter(index)
})
dial.onlostpointercapture=()=>{drag=null}
