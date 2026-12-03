// Local illustrations of a low-profile molded lens and a diffusing film stack.
// UV pitch and sheet offsets are illustrative and independent of product dimensions.
(() => {
  'use strict';
  const vertex = `
    attribute vec4 corner;
    attribute vec2 uv;
    varying vec2 surface;
    void main(){ surface = uv; gl_Position = corner; }`;
  const fragment = `
    precision highp float;
    varying vec2 surface;
    uniform vec2 eye;
    uniform float lit, macroView, film;
    float gauss(float x){ return exp(-x*x); }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453); }
    void main(){
      vec2 uv = surface;
      // Oblique crop of the same surface, with receding rows toward the left.
      vec2 sampleUV = (uv-.5)/(.83+.56*uv.x);
      vec2 crop = vec2(sampleUV.x*9.4, sampleUV.y*4.4+.65*sampleUV.x)+vec2(8.2,4.7);
      vec2 grid = mix(uv*vec2(44.,25.),crop,macroView);
      vec2 cell = floor(grid), local = fract(grid)-.5;
      float seed = hash(cell);
      vec2 p = local/mix(.161,.214,lit);
      float r = length(p), aa = mix(.075,.017,macroView);
      vec3 paper = mix(vec3(.88,.875,.846),vec3(.70,.72,.73),.5*uv.x+.4*uv.y);
      vec3 board = mix(paper,vec3(.065,.072,.285),lit);
      board += (.025*gauss((uv.x-.30*uv.y-.23)*3.) + .011*(hash(floor(grid*125.))-.5));
      // Apertures between packages have a recessed wall and a narrow stamped lip.
      vec2 slot = vec2(mod(grid.x+1.,5.)-2.,mod(grid.y+1.,4.)-2.);
      float cut = length(vec2(max(abs(slot.x)-.067,0.),slot.y));
      board = mix(board,mix(vec3(.20,.20,.19),vec3(.09,.08,.19),lit),
                  1.-smoothstep(.064,.074,cut));
      board += (.13+.08*lit)*gauss((cut-.084)*70.);
      vec2 witness = local-vec2(.025,.27);
      float pad = length(witness*vec2(.8,1.4));
      board -= (.055+.04*seed)*gauss((pad-.035)*130.);
      board += lit*vec3(.065,.078,.48)*exp(-1.9*r*r);
      board *= 1.-.21*exp(-2.4*dot(p-vec2(.085,.16),p-vec2(.085,.16)));
      // Shallow spherical cap. Sample two area lights and the reflected dark room
      // on its normal field; offset the visible die under the curved surface.
      float z = sqrt(max(.002,1.-r*r));
      vec3 normal = normalize(vec3(.46*p,z+.15));
      vec3 view = normalize(vec3(eye + .21*(uv-.5) + .035*(seed-.5),1.));
      vec3 refl = reflect(-view,normal);
      float fresnel = .045+.62*pow(1.-max(0.,dot(normal,view)),3.);
      float strip = gauss((refl.y+.46-.19*refl.x)*8.)*smoothstep(-.9,.2,-refl.x);
      float rim = gauss((r-.89)*13.);
      float dark = gauss((refl.x-.58)*3.8);
      vec2 dieUV = p + eye*.24 + normal.xy*.15;
      float die = max(abs(dieUV.x)*1.35,abs(dieUV.y));
      vec3 glass = mix(board,vec3(.38,.43,.44),.10+.21*dark);
      glass *= 1.-.17*gauss((r-.73)*12.);
      glass += vec3(.68,.74,.79)*(strip*(.23+fresnel)+rim*(.12+.08*normal.y));
      glass = mix(glass,vec3(.63,.58,.43),1.-smoothstep(.12,.16,die));
      vec3 emission = vec3(.23,.28,.96)*(.30+.18*rim*(1.+normal.y)+.25*strip);
      emission += vec3(.65,.74,1.)*exp(-6.*length(dieUV));
      emission += vec3(.82,.90,1.)*(1.-smoothstep(.055,.10,die));
      glass = mix(glass,vec3(.11,.12,.38)+emission,lit);
      vec3 color = mix(board,glass,1.-smoothstep(1.-aa,1.+aa,r));
      if(film>.5){
        // Illustration of continuous diffusion over an illuminated backing.
        float bow = .022*sin(uv.y*3.8+.35);
        float first = smoothstep(.13,.136,uv.x-bow);
        float second = smoothstep(.49,.496,uv.x+bow*.8);
        vec3 spill = mix(vec3(.31,.31,.46),vec3(.83,.79,.74),uv.x*.7+.25*uv.y);
        spill += vec3(.17,.13,.21)*gauss((uv.y-.79)*2.);
        color = mix(color,spill,first*.96);
        color = mix(color,vec3(.76,.76,.78)+.12*gauss((uv.x+.20*uv.y-.81)*6.),second*.85);
        color += .11*gauss((uv.x-bow-.136)*185.)+.09*gauss((uv.x+bow*.8-.496)*170.);
      }
      gl_FragColor=vec4(color,1.);
    }`;
  let device;
  function initialize(){
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', {alpha:true, antialias:true, depth:false});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [key,size,offset] of [['corner',4,0],['uv',2,16]]){
      const loc=gl.getAttribLocation(program,key);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,size,gl.FLOAT,false,24,offset);
    }
    const uniforms = Object.fromEntries(['eye','lit','macroView','film'].map(key=>[key,gl.getUniformLocation(program,key)]));
    canvas.addEventListener('webglcontextrestored',()=>{device=undefined;});
    canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
    return {canvas,gl,uniforms};
  }

  function render(ctx,width,height,{points,eye=[0,0],lit=false,macro=false,film=false}={}){
    if(device===undefined) device=initialize();
    if(!device || device.gl.isContextLost()) return false;
    const {canvas,gl,uniforms}=device;
    const scale=Math.min(1.5,1400/width);
    const w=Math.round(width*scale), h=Math.round(height*scale);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const quad=points || [{x:0,y:0},{x:width,y:0},{x:width,y:height},{x:0,y:height}];
    const data=[];
    for(const i of [0,1,3,2]){
      const {x,y,depth=0}=quad[i], weight=1-depth/1600;
      data.push((2*x/width-1)*weight,(1-2*y/height)*weight,0,weight,
                Number(i===1||i===2),Number(i>=2));
    }
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STREAM_DRAW);
    gl.uniform2fv(uniforms.eye,eye);
    gl.uniform1f(uniforms.lit,Number(lit));
    gl.uniform1f(uniforms.macroView,Number(macro));
    gl.uniform1f(uniforms.film,Number(film));
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    ctx.drawImage(canvas,0,0,width,height);
    return true;
  }
  window.TVOpticalRenderer={render};
})();
