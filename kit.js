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
      const {GLTFLoader} = await import('./assets/GLTFLoader.js');
      const model = await new GLTFLoader().loadAsync('./assets/H2O.glb');
      stop = viewer(THREE,model);
      spin.textContent = 'Вернуть фото';
      spin.setAttribute('aria-pressed','true');
    } catch (error) {
      console.error(error);
      status.textContent = 'Не удалось открыть 3D. Проверь поддержку WebGL.';
      spin.textContent = 'Повторить ↻';
    } finally { spin.disabled = false; }
  };

  function viewer(T,model) {
    const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label','Колба H₂O. Вращай перетаскиванием или стрелками.');
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-2,2,2,-2,.1,20);
    camera.position.z = 6;
    const flask = model.scene;
    flask.scale.setScalar(1/.035);
    scene.add(flask);

    // High dynamic range studio with a warm overhead panel and vertical softboxes.
    const W=512,H=256,pixels=new Uint16Array(W*H*4);
    for(let i=0;i<W*H;i++){
      const u=(i%W)/W, v=Math.floor(i/W)/H;
      const panel=(x,w,y,h)=>Math.exp(-(((u-x)/w)**8+((v-y)/h)**8));
      const l=.12+.48*v+9*panel(.34,.026,.55,.215)+4*panel(.15,.012,.51,.28)
        +3*panel(.055,.042,.46,.32)+6*panel(.64,.028,.54,.27)
        +5*panel(.85,.085,.73,.11)+3*panel(.42,.22,.11,.08);
      [l*(.75+.28*v),l*(.91+.1*v),l*1.04,1].forEach((value,k)=>{
        pixels[i*4+k]=T.DataUtils.toHalfFloat(value);
      });
    }
    const studio=new T.DataTexture(pixels,W,H,T.RGBAFormat,T.HalfFloatType);
    studio.mapping=T.EquirectangularReflectionMapping;
    studio.needsUpdate=true;
    const pmrem=new T.PMREMGenerator(renderer);
    const reflections=pmrem.fromEquirectangular(studio);
    scene.environment=reflections.texture;
    pmrem.dispose();studio.dispose();
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=.92;
    const key=new T.DirectionalLight(0xfffaf4,2.1);
    key.position.set(-4,5,3);
    scene.add(key);
    const water=flask.getObjectByName('Water');
    const crystal=flask.getObjectByName('Flacon').material;
    Object.assign(crystal,{transmission:0,transparent:true,opacity:.23,depthWrite:false,
      roughness:.055,envMapIntensity:1.55,side:T.FrontSide});
    crystal.color.set(0x58788e);
    // Keep reflected light bright at grazing angles on both glass surfaces.
    crystal.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4);
        outgoingLight *= .5+1.6*pow(edge,3.);
        diffuseColor.a = clamp(.035+.56*edge+.16*max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b)-.06,.04,.86);
        #include <opaque_fragment>`);
    };
    Object.assign(water.material,{transmission:0,roughness:.085,metalness:.18,envMapIntensity:1.45});
    water.material.color.set(0x44b7ed);
    water.material.onBeforeCompile=shader=>{
      // Resample the upper liquid rings against the horizontal fill plane.
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        if(position.y>-.6){
          vec3 up=vec3(modelMatrix[0].y,modelMatrix[1].y,modelMatrix[2].y);
          float fraction=clamp((position.y+.6)/.913,0.,1.);
          float h=position.y;
          float prev=sqrt(1.-(position.y/.944)*(position.y/.944));
          for(int i=0;i<6;i++){
            float r=sqrt(max(.01,1.-(h/.944)*(h/.944)))/prev;
            transformed.xz=position.xz*vec2(r,pow(r,.63));
            float plane=(.313-dot(up.xz,transformed.xz))/up.y;
            h=mix(position.y,plane+position.y-.313,fraction);
          }
          transformed.y=h;
        }
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 N=normalize(normal);
        float edge=pow(1.-abs(N.z),1.2);
        float depth=clamp(.54-vViewPosition.y*.57,0.,1.);
        vec3 lagoon=mix(vec3(.12,.77,1.38),vec3(.001,.29,.82),depth);
        float caustic=pow(abs(sin(28.*N.x+11.*N.y)*cos(32.*N.y-4.*N.x)),4.);
        outgoingLight=outgoingLight*.29+lagoon*(1.-edge)*(.82+.21*N.x)
          +vec3(.07,.45,.58)*caustic*edge;
        float level=-vViewPosition.y;
        outgoingLight+=vec3(.21,.72,.92)*exp(-abs(level-.312)*180.);
        outgoingLight+=vec3(.11,.45,.52)*smoothstep(.303,.312,level);
        #include <opaque_fragment>`);
    };
    flask.traverse(o=>{
      if(!o.isMesh)return;
      if(o.material.name==='Enamel') {
        o.material.color.set(0x570018);
        o.material.clearcoat=.08;
      }
    });
    let yaw=.3, pitch=.055, drag, frame, velocity=0;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    function draw(){
      flask.rotation.set(pitch,yaw,-.14,'ZXY');
      renderer.render(scene,camera);
    }
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      renderer.setPixelRatio(Math.min(2.5,Math.max(1.6,devicePixelRatio)));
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
      pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.clientY)*.008,-.39,.39);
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
      pitch=T.MathUtils.clamp(pitch+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0),-.39,.39);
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
      flask.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
      reflections.dispose(); renderer.dispose(); renderer.forceContextLoss();
    };
  }
})();
