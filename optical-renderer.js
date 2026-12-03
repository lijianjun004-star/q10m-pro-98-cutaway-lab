// Local illustrations of a low-profile molded lens and a diffusing film stack.
// UV pitch and sheet offsets are illustrative and independent of product dimensions.
(() => {
  'use strict';
  const vertex = `
    attribute vec3 position;
    uniform mat4 projection;
    varying vec2 surface;
    void main(){ surface = position.xy; gl_Position = projection * vec4(position,1.); }`;
  const fragment = `
    precision highp float;
    varying vec2 surface;
    uniform vec2 eye;
    uniform float lit, macroView, film, relief, casing;

    float gaussian(float x) { return exp(-x*x); }
    float hash(vec2 p) {
      vec3 a = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
      a += dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float boxDistance(vec2 p, vec2 halfSize) {
      vec2 d = abs(p)-halfSize;
      return length(max(d,0.))+min(max(d.x,d.y),0.);
    }
    float coverage(float distance, float feather) {
      return 1.-smoothstep(-feather,feather,distance);
    }

    vec3 reflector(vec2 uv, vec2 grid, float aa) {
      // Coated white stock picks up broad room illumination. Its finish has
      // small variations that stay fixed to the sheet as the camera moves.
      vec2 local = fract(grid)-.5;
      float grain = hash(floor(grid*95.))-.5;
      float light = gaussian((uv.x+.27*uv.y-.31)*2.);
      vec3 unlit = mix(vec3(.744,.75,.755),vec3(.896,.892,.873),light);
      vec3 blue = mix(vec3(.063,.052,.295),vec3(.116,.106,.47),light);
      vec3 color = mix(unlit,blue,lit)+grain*mix(.028,.018,lit)*max(macroView,relief);

      // A few punched cutouts interrupt the reflector. The lip catches the
      // area light on one face only; the inner wall remains recessed.
      vec2 slot = mod(grid+vec2(.4,.2),vec2(8.,6.))-vec2(4.,3.);
      vec2 rounded = vec2(max(abs(slot.x)-.065,0.),slot.y);
      float dist = length(rounded)-.062;
      color *= 1.-.18*coverage(dist-.021,aa*.2);
      color += .11*coverage(dist-.014,aa*.2)*smoothstep(-.02,.046,slot.y);
      color = mix(color,mix(vec3(.18,.18,.169),vec3(.06,.045,.19),lit),coverage(dist,aa*.19));

      // The X11L close-up resolves small pale board markings between lenses.
      // Keep these schematic and sparsely distributed.
      vec2 mark = mod(grid,vec2(4.,3.))-vec2(1.08,.98);
      float outline = abs(boxDistance(mark,vec2(.078,.052))-.022)-.010;
      color = mix(color,mix(vec3(.72,.71,.69),vec3(.41,.40,.78),lit),
                  coverage(outline,aa*.19)*.75);
      // The oblique reference shows pale marks between some packages. Their
      // geometry here only suggests their appearance and spacing.
      vec2 between = fract(grid+.5)-.5;
      vec2 land = between+vec2(.055,-.055);
      float b = length(land);
      float lobes = abs(land.x*land.y)/max(.001,b*b);
      float outlineRadius = .074+.045*lobes;
      float landMask = coverage(b-outlineRadius,.19*aa)*
                       smoothstep(.64,.67,hash(floor(grid+.5)));
      float bore = coverage(length(land-vec2(.010,-.008))-.022,.19*aa);
      vec3 stamping = mix(vec3(.80,.79,.75),vec3(.30,.29,.61),lit);
      color = mix(color,stamping*(1.-.34*bore),landMask*mix(.36,.77,lit));
      float radius = length(local);
      return color + lit*vec3(.042,.036,.13)*gaussian(radius/.34);
    }

    vec3 packageColor(vec2 p, vec3 base, float aa) {
      // A small rectangular carrier and two exposed contacts show through the
      // clear molding. Their refracted positions vary with the surface normal.
      float carrier = boxDistance(p,vec2(.255,.175))-.023;
      float contacts = boxDistance(vec2(abs(p.x)-.31,p.y),vec2(.042,.102));
      vec3 result = mix(base,vec3(.74,.73,.67),coverage(carrier,aa));
      result = mix(result,vec3(.50,.52,.50)+.15*smoothstep(-.08,.08,p.y),coverage(contacts,aa));
      float die = boxDistance(p,vec2(.071,.094));
      return mix(result,mix(vec3(.67,.60,.44),vec3(.95,.96,1.),lit),coverage(die,aa));
    }

    vec3 backlight(vec2 uv, vec2 grid, float aa) {
      vec2 cell = floor(grid);
      vec2 p = (fract(grid)-.5)/.19;
      float radius = length(p);
      float seed = hash(cell);
      vec3 base = reflector(uv,grid,aa);
      // Soft contact and transmitted light at the foot, offset from the crown.
      float contact = gaussian((length(p-vec2(.038,.084))-1.)*8.);
      base *= 1.-(.10-.04*lit)*contact;
      float glassMask = coverage(radius-1.,aa);
      if (glassMask <= 0.) return base;

      // A shallow cap on an annular flange. A rounded shoulder has a much
      // steeper tangent than the center. This breaks up a uniform glowing rim.
      float shoulder = smoothstep(.50,.86,radius)*(1.-smoothstep(.87,1.,radius));
      vec3 normal = normalize(vec3(p*(.17+.89*shoulder),1.));
      vec3 view = normalize(vec3(eye+.12*(uv-.5),sqrt(max(.006,1.-dot(eye,eye)))));
      vec3 ray = reflect(-view,normal);
      float fresnel = .04+.68*pow(1.-max(0.,dot(view,normal)),5.);
      float crownHeight = .25*(1.-smoothstep(.43,.93,radius));
      // Trace from the shallow air/polymer interface to the carrier plane.
      // The index models clear plastic generally, not a measured TCL resin.
      vec3 transmittedRay = refract(-view,normal,1./1.49);
      vec2 substrate = p+crownHeight*transmittedRay.xy/max(.20,-transmittedRay.z);
      vec3 transmitted = packageColor(substrate,base,aa);
      float shoulderShadow = shoulder*(.21+.78*max(0.,normal.x-.32*normal.y));
      vec3 clear = transmitted*(1.-.23*shoulderShadow);
      // The clear surface increasingly reflects the darker surroundings at
      // grazing incidence, partially hiding the carrier beneath the shoulder.
      clear = mix(clear,vec3(.37,.39,.40),fresnel*.69);
      // Reflection of a long area light across the shoulder.
      float windowLight = gaussian((ray.y+.29+.15*ray.x)*9.)*
                          (1.-smoothstep(-.55,.75,ray.x));
      float caustic = gaussian((radius-.91)*25.)*smoothstep(-.28,.9,p.y-.52*p.x);
      clear += vec3(.70,.75,.78)*(windowLight*(.10+fresnel)+.155*caustic);
      float edge = gaussian((radius-.98)*30.)*smoothstep(.25,.96,p.x-.60*p.y);
      clear -= .16*edge;

      // A luminous die seen through the optic: a tiny core, broader internal
      // scatter, then directional edge escape. No change to the molded radius.
      float center = length(substrate*vec2(1.02,.92));
      float scatter = gaussian(length(p-.075*view.xy)*1.24);
      float rimLight = shoulder*(.54+.48*p.y-.25*p.x);
      vec3 blue = mix(base,vec3(.28,.26,.71),.35)+
                  vec3(.155,.145,.33)*scatter + vec3(.23,.21,.39)*rimLight;
      blue += vec3(.46,.49,.51)*gaussian(center*6.)+
              vec3(.34,.35,.28)*coverage(boxDistance(substrate,vec2(.044,.065)),aa);
      blue += vec3(.15,.16,.26)*(caustic+windowLight*.20);
      blue *= .93+.12*seed;
      return mix(base,mix(clear,blue,lit),glassMask);
    }

    vec3 filmStack(vec2 uv, vec2 grid, vec3 bare) {
      // Bowed sheets in front of a common emitter field. Blur grows with the
      // sheet overlap; low frequencies and edge spill survive the diffusion.
      float bow = .025*sin(uv.y*3.15+.38);
      float firstEdge = uv.x-(.19+bow-.038*uv.y);
      float secondEdge = uv.x-(.48-.55*bow+.038*uv.y);
      float coverEdge = uv.x-(.79+.04*(1.-uv.y));
      float lightPool = gaussian((uv.y-.84)*2.4)*gaussian((uv.x-.43)*2.2);
      vec2 emitter = fract(grid)-.5;
      float mottling = exp(-dot(emitter,emitter)*8.)*exp(-max(0.,firstEdge)*8.);
      float fiber = hash(floor(uv*vec2(1300.,840.)))-.5;
      vec3 diffuse = mix(vec3(.48,.47,.60),vec3(.69,.64,.73),uv.y);
      diffuse += vec3(.24,.16,.23)*lightPool + .018*(mottling-.37) + .010*fiber;
      diffuse += vec3(.025,.018,.12)*exp(-max(0.,firstEdge)*19.);
      vec3 result = mix(bare,diffuse,smoothstep(-.001,.002,firstEdge));
      vec3 overlap = mix(vec3(.61,.56,.62),vec3(.84,.78,.80),uv.y)+.085*lightPool;
      overlap += .013*fiber+.045*gaussian((uv.x+.13*uv.y-.60)*9.);
      result = mix(result,overlap,smoothstep(-.001,.002,secondEdge));
      result *= 1.-.14*gaussian((firstEdge+.007)*86.)-.10*gaussian((secondEdge+.006)*100.);
      result += .10*gaussian(firstEdge*360.)+.073*gaussian(secondEdge*340.);
      // Dark display cover on the right picks up a broad reflected light card.
      float reflection = smoothstep(.54,.58,uv.y+.52*uv.x)*
                         (1.-smoothstep(.84,.89,uv.y+.52*uv.x));
      vec3 cover = vec3(.135,.123,.156)+vec3(.10,.11,.12)*reflection+
                   vec3(.09,.052,.12)*lightPool;
      result = mix(result,cover,smoothstep(-.001,.002,coverEdge));
      return result+.06*gaussian(coverEdge*360.);
    }

    void main() {
      vec2 uv = surface;
      if (casing > .5) {
        vec3 face = mix(vec3(.56,.58,.59),vec3(.78,.79,.78),.24+.49*uv.y);
        if (casing < 1.5) {
          face *= .76+.12*uv.y;
          face += .075*gaussian((uv.y-.84)*13.);
        }
        gl_FragColor=vec4(face,1.);
        return;
      }
      vec2 study = (uv-.5)/(.81+.78*uv.x);
      vec2 crop = vec2(study.x*11.7,study.y*6.3+.56*study.x)+vec2(8.22,4.74);
      vec2 grid = mix(uv*vec2(44.,25.),crop,macroView);
      if (relief>.5) grid=uv*vec2(7.,4.);
      float aa = mix(.080,.018,max(macroView,relief));
      vec3 color = backlight(uv,grid,aa);
      if (film>.5) color=filmStack(uv,grid,color);
      gl_FragColor=vec4(color,1.);
    }`;
  // A continuous surface from board to lens avoids a second, flat copy of the
  // die showing through as the camera crosses the edge of the sample.
  function makeReliefMesh(gl) {
    const vertices = [], indices = [];
    const segments = 24;
    const columns = 7, rows = 4;
    function vertex(u, v, height) {
      vertices.push(u, v, height);
      return vertices.length / 3 - 1;
    }
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const center = vertex((col + .5) / columns, (row + .5) / rows, .056);
        let inner;
        // Height and radius are fractions of the illustrative pitch.
        for (const [radius, height] of [[.07,.053],[.13,.041],[.17,.023],[.185,.011],[.19,0],[.5,0]]) {
          const ring = [];
          for (let i = 0; i < segments; i++) {
            const angle = i * 2 * Math.PI / segments;
            const x = Math.cos(angle), y = Math.sin(angle);
            const distance = radius === .5 ? .5 / Math.max(Math.abs(x), Math.abs(y)) : radius;
            ring.push(vertex((col + .5 + distance*x)/columns, (row + .5 + distance*y)/rows, height));
          }
          for (let i = 0; i < segments; i++) {
            const j = (i+1) % segments;
            if (!inner) indices.push(center, ring[i], ring[j]);
            else indices.push(inner[i], ring[i], ring[j], inner[i], ring[j], inner[j]);
          }
          inner = ring;
        }
      }
    }
    const surfaceCount = indices.length;
    const corners = [[0,0],[1,0],[1,1],[0,1]];
    const top = corners.map(([u,v]) => vertex(u,v,0));
    const base = corners.map(([u,v]) => vertex(u,v,-.065));
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      indices.push(top[i],base[i],base[j],top[i],base[j],top[j]);
    }
    indices.push(base[0],base[1],base[2],base[0],base[2],base[3]);
    const vertexBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    return {vertexBuffer,indexBuffer,surfaceCount};
  }

  let device;
  function initialize() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl',{alpha:true,antialias:true,depth:true});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const position = gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(position);
    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,0, 1,0,0, 0,1,0, 1,1,0]),gl.STATIC_DRAW);
    const uniforms = Object.fromEntries(['projection','eye','lit','macroView','film','relief','casing']
      .map(key => [key,gl.getUniformLocation(program,key)]));
    canvas.addEventListener('webglcontextrestored',() => { device=undefined; });
    canvas.addEventListener('webglcontextlost',event => event.preventDefault());
    return {canvas,gl,position,quadBuffer,uniforms};
  }

  // Project local (u,v,height) with the same homogeneous camera used by the
  // Canvas stage. Interpolation and depth testing then agree at grazing angles.
  function surfaceProjection(width,height,points,raised) {
    if (!points) return [2,0,0,0, 0,-2,0,0, 0,0,0,0, -1,1,0,1];
    function clip({x,y,depth}) {
      const w=1-depth/1600;
      return [(2*x/width-1)*w,(1-2*y/height)*w,-depth/1600,w];
    }
    const origin=clip(points[0]);
    const axis=point => clip(point).map((value,i) => value-origin[i]);
    return [...axis(points[1]),...axis(points[3]),...axis(raised || points[0]),...origin];
  }

  function render(ctx,width,height,{points,raised,eye=[0,0],lit=false,macro=false,film=false,moving=false}={}) {
    if (device===undefined) device=initialize();
    if (!device || device.gl.isContextLost()) return false;
    const {canvas,gl,uniforms,position,quadBuffer}=device;
    // Keep the settled surface supersampled; use one sample per CSS pixel while orbiting.
    const scale=Math.min(moving ? 1 : 1.5,1400/width);
    const w=Math.round(width*scale), h=Math.round(height*scale);
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2fv(uniforms.eye,eye);
    gl.uniform1f(uniforms.lit,Number(lit));
    gl.uniform1f(uniforms.macroView,Number(macro));
    gl.uniform1f(uniforms.film,Number(film));
    gl.uniform1f(uniforms.relief,Number(Boolean(raised)));
    gl.uniform1f(uniforms.casing,0);
    gl.uniformMatrix4fv(uniforms.projection,false,surfaceProjection(width,height,points,raised));
    if (raised) {
      if (!device.mesh) device.mesh=makeReliefMesh(gl);
      const mesh=device.mesh;
      gl.enable(gl.DEPTH_TEST);
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vertexBuffer);
      gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indexBuffer);
      gl.drawElements(gl.TRIANGLES,mesh.surfaceCount,gl.UNSIGNED_SHORT,0);
      gl.uniform1f(uniforms.casing,1);
      gl.drawElements(gl.TRIANGLES,24,gl.UNSIGNED_SHORT,2*mesh.surfaceCount);
      gl.uniform1f(uniforms.casing,2);
      gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,2*(mesh.surfaceCount+24));
    } else {
      gl.disable(gl.DEPTH_TEST);
      gl.bindBuffer(gl.ARRAY_BUFFER,quadBuffer);
      gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    ctx.drawImage(canvas,0,0,width,height);
    return true;
  }
  window.TVOpticalRenderer={render};
})();
