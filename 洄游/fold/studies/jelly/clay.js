// Procedural mesh primitives. Local Y is up, positive Z faces forward.
const ClayTools=(()=>{
  const T=THREE
  const TAU = 2 * Math.PI;
  const v = (x=0, y=0, z=0) => new T.Vector3(x,y,z);
  const up = v(0,1,0);
  const identity = new T.Quaternion();
  const turn = (x=0, y=0, z=0) => new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  const unit = v(1,1,1);
  const palette = new Map();
  function pigment(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const point = v();
  class Clay {
    constructor(matrix) {
      this.p = [];
      this.c = [];
      this.i = [];
      this.mat = matrix || new T.Matrix4();
    }
    place(x,y,z,q,draw,s=unit) {
      const before = this.mat;
      this.mat = new T.Matrix4().compose(v(x,y,z),q || identity,s).premultiply(before);
      draw();
      this.mat = before;
    }
    vertex(x,y,z,color,shade=1) {
      point.set(x,y,z).applyMatrix4(this.mat);
      const {r,g,b} = pigment(color);
      this.p.push(point.x,point.y,point.z);
      this.c.push(r*shade,g*shade,b*shade);
      return this.p.length/3-1;
    }
    face(color,...pts) {
      const i=this.p.length/3;
      pts.forEach(p=>this.vertex(...p,color));
      for(let j=1;j<pts.length-1;j++) this.i.push(i,i+j,i+j+1);
    }
    // Separate cap normals keep bevels smooth and end faces level.
    loft(color, contours, cap=true) {
      const n=contours[0].length;
      let prev;
      for (const ring of contours) {
        const curr=ring.map(([x,y,z,k=1])=>this.vertex(x,y,z,color,k));
        if (prev) for (let j=0; j<n; j++) {
          const l=(j+1)%n;
          this.i.push(prev[j],curr[j],curr[l],prev[j],curr[l],prev[l]);
        }
        prev=curr;
      }
      if (cap) {
        for (const top of [false,true]) {
          const ring=contours[top ? contours.length-1 : 0];
          const k=this.p.length/3;
          ring.forEach(([x,y,z,f=1])=>this.vertex(x,y,z,color,f));
          for (let j=1;j<n-1;j++) {
            if (top) this.i.push(k,k+j+1,k+j);
            else this.i.push(k,k+j,k+j+1);
          }
        }
      }
    }
    layers(color, rings,n=12,cap=true,radial) {
      const profile=Array.from({length:n},(_,j)=>{
        const t=TAU*j/n, r=radial ? radial(t,j):1;
        return [r*Math.cos(t),r*Math.sin(t)];
      });
      this.loft(color,rings.map(([y,rx,rz=rx,f=1,x=0,z=0])=>profile.map(([a,b])=>[x+rx*a,y,z+rz*b,f])),cap);
    }
    box(x,y,z,w,h,d,color,bevel=0,q=identity) {
      this.place(x,y,z,q,()=>{
        const a=w/2,b=h/2,c=d/2;
        if (!bevel) {
          const A=[a,b,c], B=[-a,b,c], C=[-a,b,-c], D=[a,b,-c],
                E=[a,-b,c],F=[-a,-b,c],G=[-a,-b,-c],H=[a,-b,-c];
          this.face(color,A,D,C,B);
          this.face(color,E,F,G,H);
          this.face(color,E,A,B,F);
          this.face(color,F,B,C,G);
          this.face(color,G,C,D,H);
          this.face(color,H,D,A,E);
          return;
        }
        const r=Math.min(bevel,a*.85,b*.85,c*.85);
        function rect(y,t,k) {
          const u=a-t*r, w=c-t*r;
          return [[u,y,c-r,k],[a-r,y,w,k],[r-a,y,w,k],[-u,y,c-r,k],
                  [-u,y,r-c,k],[r-a,y,-w,k],[a-r,y,-w,k],[u,y,r-c,k]];
        }
        this.loft(color,[rect(-b,.85,.65),rect(-b+r,0,.85),rect(b-r,0,1),rect(b,.85,1.05)]);
      });
    }
    pole(a,b,r,color,r2=r,n=7) {
      const delta=v(...b).sub(v(...a)), len=delta.length();
      if (!len) return;
      this.place(...a,new T.Quaternion().setFromUnitVectors(up,delta.normalize()),()=>{
        this.layers(color,[[0,r,r,.8],[len,r2]],n);
      });
    }
    oval(x,y,z,w,h,d,color,n=9,q=identity) {
      this.place(x,y,z,q,()=>{
        this.layers(color,[[-.99*h,.15*w,.15*d,.65],[-.62*h,.79*w,.79*d,.83],[0,w,d],
                           [.62*h,.79*w,.79*d,1.04],[.99*h,.15*w,.15*d,1.08]],n);
      });
    }
    tube(pts,r,color,n=6,closed=false) {
      const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)),closed);
      const geo=new T.TubeGeometry(path,Math.max(5,pts.length*2),r,n,closed);
      const p=geo.attributes.position, k=this.p.length/3;
      for(let i=0;i<p.count;i++) this.vertex(p.getX(i),p.getY(i),p.getZ(i),color);
      for(const i of geo.index.array) this.i.push(k+i);
    }
    finish(material) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
      geo.setIndex(this.i);
      geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,material);
      mesh.receiveShadow=mesh.castShadow=true;
      return mesh;
    }
  }
  return {Clay,turn,v}
})()
