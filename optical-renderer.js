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
    uniform float lit, macroView, film, filmShift, relief, casing;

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

    // Relative source power over the cutaway. The same row and column gains
    // illuminate the exposed emitters and both scattering surfaces.
    vec2 sourceGain(vec2 center) {
      float col = .62 + .38*gaussian((center.x-17.)*.065);
      float row = .08 + .52*smoothstep(16.,21.,center.y)
                      + .40*gaussian((center.y-21.)*.29);
      return vec2(col,row);
    }

    // Convolve the lattice of point emitters with two unit-energy Gaussian
    // kernels. The separable source profile permits two 1D sums per kernel.
    vec2 transmittedField(vec2 grid, float narrowWidth, float broadWidth) {
      vec2 center = floor(grid)+.5;
      vec2 offset = grid-center;
      vec2 narrow = vec2(0.), broad = vec2(0.);
      for (int i=-2; i<=2; ++i) {
        float stepIndex = float(i);
        vec2 delta = offset-stepIndex;
        vec2 power = sourceGain(center+stepIndex);
        narrow += power*exp(-.5*delta*delta/(narrowWidth*narrowWidth));
        broad += power*exp(-.5*delta*delta/(broadWidth*broadWidth));
      }
      return vec2(narrow.x*narrow.y/(narrowWidth*narrowWidth),
                   broad.x*broad.y/(broadWidth*broadWidth))*.159155;
    }

    vec3 filmStack(vec2 uv) {
      // Full-stack reference is much wider than the lens close-up. Fix the
      // grid to the backing while the two illustrated films slide across it.
      vec2 grid = vec2(uv.x*45.+.48*uv.y, uv.y*25.-.34*uv.x);
      vec3 bare = backlight(uv,grid,.092);
      float firstOffset = .46*filmShift;
      float secondOffset = .27*filmShift;
      float bow = sin(uv.y*3.2+.20);
      float firstEdge = uv.x-firstOffset-(.177+.020*bow+.025*uv.y);
      float secondEdge = uv.x-secondOffset-(.415+.014*bow-.012*uv.y);
      float coverEdge = uv.x-(.669+.018*(1.-uv.y));
      vec2 gain = sourceGain(grid);
      float power = gain.x*gain.y;
      vec3 result = bare*(.40+.78*power)+vec3(.045,.013,.118)*power;
      float radianceFalloff = exp(-max(0.,firstEdge)*23.);
      float lift = .335+.12*(1.-radianceFalloff)+.026*bow;
      vec2 energy = transmittedField(grid,lift,.73);
      float room = .94+.055*uv.y-.17*gaussian((uv.y+.15*uv.x-.04)*5.);
      float grain = hash(floor(uv*vec2(1180.,745.)))-.5;

      // Diffuse venue light on the coating is neutral. The cooler transmitted
      // contribution comes from the underlying local group of emitters.
      vec3 pearl = vec3(.472,.438,.532)*room;
      pearl += vec3(.236,.167,.379)*sqrt(energy.x);
      pearl += .009*grain+vec3(.035,.012,.105)*radianceFalloff;
      float direct = .09*exp(-max(0.,firstEdge)*26.);
      float firstBottom = .928+.020*(uv.x-firstOffset)+.005*sin((uv.x-firstOffset)*5.)-uv.y;
      float onFirst = smoothstep(-.001,.001,firstEdge)*smoothstep(-.001,.001,firstBottom);
      result = mix(result,mix(pearl,result,direct),onFirst);

      vec3 overlap = vec3(.616,.548,.578)*room;
      overlap += vec3(.271,.224,.297)*sqrt(energy.y);
      overlap += .008*grain + .045*gaussian((uv.x-secondOffset+.13*uv.y-.55)*8.);
      float secondBottom = .945+.012*(uv.x-secondOffset)-uv.y;
      float onSecond = smoothstep(-.001,.001,secondEdge)*smoothstep(-.001,.001,secondBottom);
      result = mix(result,overlap,onSecond);
      result *= 1.-.16*gaussian((firstEdge+.008)*105.)*smoothstep(0.,.01,firstBottom)
                  -.09*gaussian((secondEdge+.004)*155.)*smoothstep(0.,.01,secondBottom);
      result += onFirst*(.055*gaussian(firstEdge*390.)+.06*gaussian(firstBottom*410.));
      result += onSecond*(.040*gaussian(secondEdge*430.)+.06*gaussian(secondBottom*410.));

      // Oblique room light reflected in the dark cover. The broad soft panes
      // are reflected surroundings, independent of the lamp grid below it.
      float horizon = uv.y+.46*uv.x;
      float panes = smoothstep(.46,.49,horizon)*(1.-smoothstep(.91,.95,horizon));
      float frames = smoothstep(.015,.070,abs(fract(6.5*uv.x-.33*uv.y)-.50));
      vec3 cover = vec3(.098,.084,.135)*room;
      cover += panes*frames*mix(vec3(.095,.112,.125),vec3(.145,.18,.185),uv.x)*smoothstep(-.12,.24,coverEdge);
      cover += vec3(.10,.055,.145)*energy.y*exp(-max(0.,coverEdge)*9.);
      result = mix(result,cover,smoothstep(-.001,.002,coverEdge));
      result += .041*gaussian(coverEdge*440.);
      float backingEdge = .968+.008*uv.x-uv.y;
      vec3 rim = mix(vec3(.12,.115,.145),vec3(.27,.225,.31),gaussian((backingEdge+.012)*63.));
      return mix(rim,result,smoothstep(-.001,.001,backingEdge));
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
      if (film>.5) {
        gl_FragColor=vec4(filmStack(uv),1.);
        return;
      }
      vec2 study = (uv-.5)/(.81+.78*uv.x);
      vec2 crop = vec2(study.x*11.7,study.y*6.3+.56*study.x)+vec2(8.22,4.74);
      vec2 grid = mix(uv*vec2(44.,25.),crop,macroView);
      if (relief>.5) grid=uv*vec2(7.,4.);
      float aa = mix(.080,.018,max(macroView,relief));
      vec3 color = backlight(uv,grid,aa);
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
    const uniforms = Object.fromEntries(['projection','eye','lit','macroView','film','filmShift','relief','casing']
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

  function render(ctx,width,height,{points,raised,eye=[0,0],lit=false,macro=false,film=false,filmShift=0,moving=false,maxPixelWidth=1400}={}) {
    if (device===undefined) device=initialize();
    if (!device || device.gl.isContextLost()) return false;
    const {canvas,gl,uniforms,position,quadBuffer}=device;
    // Keep the settled surface supersampled; use one sample per CSS pixel while orbiting.
    const scale=Math.min(moving ? 1 : 1.5,maxPixelWidth/width);
    const w=Math.round(width*scale), h=Math.round(height*scale);
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2fv(uniforms.eye,eye);
    gl.uniform1f(uniforms.lit,Number(lit));
    gl.uniform1f(uniforms.macroView,Number(macro));
    gl.uniform1f(uniforms.film,Number(film));
    gl.uniform1f(uniforms.filmShift,filmShift);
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
