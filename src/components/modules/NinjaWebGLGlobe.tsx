import { useEffect, useRef } from "react";
import type { MarketOpportunity } from "../../services/ninja-market-opportunity";

type Props = { opportunities: MarketOpportunity[]; onSelect?: (item: MarketOpportunity) => void };

type Point = { x:number; y:number; z:number; item:MarketOpportunity };

function spherePoints(items: MarketOpportunity[]): Point[] {
  return items.map((item, i) => {
    const t = (i + 0.5) / Math.max(1, items.length);
    const y = 1 - 2 * t;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = Math.PI * (3 - Math.sqrt(5)) * i;
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, item };
  });
}

export function NinjaWebGLGlobe({ opportunities, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemsRef = useRef(opportunities);
  const rotationRef = useRef({ x: -0.15, y: 0.55 });
  const zoomRef = useRef(1);
  const draggingRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);

  useEffect(() => { itemsRef.current = opportunities; }, [opportunities]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "high-performance" });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("WebGL shader allocation failed");
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "WebGL shader compilation failed");
      return shader;
    };
    const program = gl.createProgram();
    if (!program) throw new Error("WebGL program allocation failed");
    gl.attachShader(program, compile(gl.VERTEX_SHADER, "attribute vec3 a_position; uniform mat4 u_matrix; uniform float u_pointSize; varying float v_depth; void main(){ gl_Position=u_matrix*vec4(a_position,1.0); v_depth=a_position.z; gl_PointSize=u_pointSize; }"));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, "precision mediump float; varying float v_depth; uniform vec3 u_color; void main(){ vec2 p=gl_PointCoord-.5; float glow=1.0-smoothstep(.05,.5,length(p)); gl_FragColor=vec4(u_color*(.65+.35*max(v_depth,0.0)),glow); }"));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "WebGL link failed");

    const position = gl.getAttribLocation(program, "a_position");
    const matrix = gl.getUniformLocation(program, "u_matrix");
    const pointSize = gl.getUniformLocation(program, "u_pointSize");
    const color = gl.getUniformLocation(program, "u_color");
    const buffer = gl.createBuffer();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    };

    const rotationMatrix = (x:number, y:number) => {
      const cx=Math.cos(x), sx=Math.sin(x), cy=Math.cos(y), sy=Math.sin(y);
      return new Float32Array([cy,cx*sy,-sx*sy,0, 0,cx,sx,0, sy,-sx*cy,cx*cy,0, 0,0,0,1]);
    };

    const project = (p: Point) => {
      const r=rotationMatrix(rotationRef.current.x,rotationRef.current.y);
      const x=p.x*r[0]+p.y*r[4]+p.z*r[8];
      const y=p.x*r[1]+p.y*r[5]+p.z*r[9];
      const z=p.x*r[2]+p.y*r[6]+p.z*r[10];
      const s=(Math.min(canvas.clientWidth,canvas.clientHeight)*.36*zoomRef.current);
      return { x:canvas.clientWidth/2+x*s, y:canvas.clientHeight/2-y*s, z };
    };

    const draw = (time:number) => {
      resize();
      gl.clearColor(0.01,0.015,0.025,0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
      gl.useProgram(program);
      const aspect=canvas.width/Math.max(1,canvas.height);
      const matrixValue=new Float32Array([1/aspect,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
      gl.uniformMatrix4fv(matrix,false,matrixValue);
      const points=spherePoints(itemsRef.current);
      const positions:number[]=[];
      for(let i=0;i<220;i++){
        const t=(i+.5)/220, yy=1-2*t, rr=Math.sqrt(Math.max(0,1-yy*yy)), aa=Math.PI*(3-Math.sqrt(5))*i;
        positions.push(Math.cos(aa)*rr,yy,Math.sin(aa)*rr);
      }
      for(const p of points) positions.push(p.x,p.y,p.z);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);
      gl.uniform1f(pointSize,2.2); gl.uniform3f(color,.08,.55,.62);
      gl.drawArrays(gl.POINTS,0,220);
      gl.uniform1f(pointSize,7);
      gl.uniform3f(color,.22,1,.08);
      gl.drawArrays(gl.POINTS,220,points.length);
      gl.uniform1f(pointSize,3);
      gl.uniform3f(color,0,.94,1);
      gl.drawArrays(gl.POINTS,0,220);
      if(!draggingRef.current && points.length===0) rotationRef.current.y += .00035;
      rafRef.current=requestAnimationFrame(draw);
    };
    const onDown=(e:PointerEvent)=>{draggingRef.current=true;lastRef.current={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);};
    const onMove=(e:PointerEvent)=>{if(!draggingRef.current)return;rotationRef.current.y+=(e.clientX-lastRef.current.x)*.008;rotationRef.current.x+=(e.clientY-lastRef.current.y)*.006;rotationRef.current.x=Math.max(-1.2,Math.min(1.2,rotationRef.current.x));lastRef.current={x:e.clientX,y:e.clientY};};
    const onUp=()=>{draggingRef.current=false;};
    const onWheel=(e:WheelEvent)=>{e.preventDefault();zoomRef.current=Math.max(.75,Math.min(1.45,zoomRef.current-e.deltaY*.0008));};
    const onClick=(e:MouseEvent)=>{if(!onSelect)return;const rect=canvas.getBoundingClientRect();const tx=e.clientX-rect.left,ty=e.clientY-rect.top;let hit:MarketOpportunity|undefined,best=24;for(const p of spherePoints(itemsRef.current)){const q=project(p),d=Math.hypot(q.x-tx,q.y-ty);if(q.z>-.15&&d<best){best=d;hit=p.item;}}if(hit)onSelect(hit);};
    canvas.addEventListener("pointerdown",onDown);canvas.addEventListener("pointermove",onMove);canvas.addEventListener("pointerup",onUp);canvas.addEventListener("pointercancel",onUp);canvas.addEventListener("wheel",onWheel,{passive:false});canvas.addEventListener("click",onClick);
    rafRef.current=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(rafRef.current);canvas.removeEventListener("pointerdown",onDown);canvas.removeEventListener("pointermove",onMove);canvas.removeEventListener("pointerup",onUp);canvas.removeEventListener("pointercancel",onUp);canvas.removeEventListener("wheel",onWheel);canvas.removeEventListener("click",onClick);gl.deleteBuffer(buffer);gl.deleteProgram(program);};
  }, [onSelect]);

  return <canvas ref={canvasRef} aria-label="Globo NINJA PROMAX em WebGL; arraste para girar, role para zoom e toque em um sinal para abrir detalhes" className="h-full w-full touch-none" />;
}
