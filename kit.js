(() => {
  const order = document.querySelector('#order');
  const title = order.querySelector('h2');
  const action = order.querySelector('[value=demo]');
  const note = action.previousElementSibling;
  const initial = [title.textContent,note.textContent,action.textContent];
  document.querySelector('#buy').onclick = () => {
    [title.textContent,note.textContent,action.textContent] = initial;
    order.showModal();
  };
  action.onclick = event => {
    event.preventDefault();
    if (title.textContent !== initial[0]) {
      order.close();
      location.hash = 'routes';
      return;
    }
    title.textContent = 'Заказ в симуляции';
    note.textContent = 'Комплект готов. Деньги не списаны. Выбери маршрут для пробного погружения.';
    action.textContent = 'Выбрать маршрут →';
  };

  const spin = document.querySelector('#spin');
  const status = document.querySelector('#spin-status');
  let stop;
  spin.onclick = async () => {
    if (stop) {
      stop();
      stop = null;
      spin.textContent = 'Вращать в 3D ↻';
      spin.setAttribute('aria-pressed','false');
      return;
    }
    spin.disabled = true;
    spin.textContent = 'Загрузка…';
    status.textContent = '';
    try {
      const THREE = await import('./assets/three.module.js');
      stop = viewer(THREE);
      spin.textContent = 'Вернуть фото';
      spin.setAttribute('aria-pressed','true');
    } catch (error) {
      console.error(error);
      status.textContent = 'Не удалось открыть 3D. Проверь поддержку WebGL.';
      spin.textContent = 'Повторить ↻';
    } finally { spin.disabled = false; }
  };

  function viewer(T) {
    const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label','Колба H₂O. Вращай перетаскиванием или стрелками.');
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-2,2,2,-2,.1,20);
    camera.position.z = 6;
    const flask = new T.Group();
    scene.add(flask);
    const mesh = (geometry,material,y=0) => {
      const obj = new T.Mesh(geometry,material);
      obj.position.y = y;
      flask.add(obj);
      return obj;
    };
    const glass = new T.ShaderMaterial({
      vertexShader:`
        varying vec3 n, pos;
        void main(){
          n=normalMatrix*normal;
          pos=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }`,
      fragmentShader:`
        varying vec3 n, pos;
        void main(){
          vec3 N=normalize(n);
          float rim=1.-abs(N.z);
          float line=pos.y-.31+.065*N.z;
          vec3 water=mix(vec3(.015,.53,.78),vec3(.62,.95,1.),.45-.48*N.y+.12*N.x);
          vec3 c=mix(water,vec3(.91,.97,1.),smoothstep(-.012,.012,line));
          c+=.36*exp(-abs(line+.019)*100.);
          c=mix(c,vec3(.02,.26,.38),smoothstep(.48,.91,rim)*.85);
          c+=.62*exp(-abs(rim-.80)*32.)+.35*exp(-abs(rim-.57)*46.);
          c+=vec3(.88)*pow(max(0.,dot(N,normalize(vec3(-.6,.64,.5)))),55.);
          c+=.56*exp(-abs(N.x+.78)*34.)*smoothstep(-.45,.18,N.y);
          c+=.55*exp(-abs(N.x-.84)*45.)*(1.-abs(N.y));
          gl_FragColor=vec4(c,1.);
        }`
    });
    const body = mesh(new T.SphereGeometry(1,96,64),glass);
    body.scale.z = .47;
    const red = new T.MeshStandardMaterial({color:0x850d30,roughness:.29,metalness:.28});
    const steel = new T.MeshStandardMaterial({color:0xffe6be,metalness:.6,roughness:.22});
    function cylinder(r,h,y,m) {return mesh(new T.CylinderGeometry(r,r,h,64),m,y)}
    cylinder(.19,.21,1.04,glass);
    cylinder(.216,.04,1.08,steel);
    cylinder(.225,.285,1.245,red);
    const rib = new T.BoxGeometry(.016,.25,.016);
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24, ridge=mesh(rib,red,1.245);
      ridge.rotation.y=a;
      ridge.position.x=.226*Math.sin(a);
      ridge.position.z=.226*Math.cos(a);
    }
    cylinder(.078,.028,1.4,steel);
    mesh(new T.TorusGeometry(.064,.012,12,40),steel,1.465);
    scene.add(new T.HemisphereLight(0xffffff,0xaccfe8,1.65));
    for (const x of [-3,3]) {
      const light=new T.DirectionalLight(0xfffaf4,2.4);
      light.position.set(x,4,2);
      scene.add(light);
    }
    const label=document.createElement('canvas');
    label.width=768; label.height=320;
    const ctx=label.getContext('2d');
    ctx.fillStyle='#650826';
    ctx.font='bold 255px Georgia,serif';
    ctx.textAlign='center';
    ctx.fillText('H₂O',384,232);
    const ink=new T.CanvasTexture(label);
    ink.colorSpace=T.SRGBColorSpace;
    const patch=new T.PlaneGeometry(1.19,.5,48,20);
    const v=patch.attributes.position;
    for(let i=0;i<v.count;i++) v.setZ(i,.474*Math.sqrt(1-v.getX(i)**2-v.getY(i)**2));
    mesh(patch,new T.MeshBasicMaterial({map:ink,transparent:true}));
    let yaw=.3, pitch=.12, drag, frame, velocity=0;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    function draw(){
      flask.rotation.set(pitch,yaw,0,'XYZ');
      renderer.render(scene,camera);
    }
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.setSize(w,h,false);
      const half=Math.max(1.66,1.18*h/w);
      camera.top=half;camera.bottom=-half;camera.right=half*w/h;camera.left=-camera.right;
      camera.updateProjectionMatrix();
      draw();
    }
    function glide(){
      yaw+=velocity;
      velocity*=.94;
      draw();
      if(Math.abs(velocity)>.001) frame=requestAnimationFrame(glide);
    }
    canvas.onpointerdown=e=>{
      cancelAnimationFrame(frame);
      canvas.setPointerCapture(e.pointerId);
      drag=e; velocity=0;
    };
    canvas.onpointermove=e=>{
      if(!drag||drag.pointerId!==e.pointerId)return;
      velocity=(e.clientX-drag.clientX)*5/canvas.clientWidth;
      yaw+=velocity;
      pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.clientY)*.008,-.65,.65);
      drag=e;draw();
    };
    canvas.onpointercancel=()=>{drag=null};
    canvas.onpointerup=e=>{
      if(!drag)return;
      if(!reduced.matches && e.timeStamp-drag.timeStamp<90){
        velocity=T.MathUtils.clamp(velocity,-.08,.08);
        glide();
      }
      drag=null;
    };
    canvas.onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();cancelAnimationFrame(frame);
      yaw+=e.key==='ArrowRight'?.2:e.key==='ArrowLeft'?-.2:0;
      pitch=T.MathUtils.clamp(pitch+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0),-.65,.65);
      draw();
    };
    spin.before(canvas);
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    if(!reduced.matches){velocity=-.035;glide()}
    return ()=>{
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.remove();
      flask.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});
      ink.dispose(); renderer.dispose(); renderer.forceContextLoss();
    };
  }
})();
