// One orthographic depth pass shared by the grass, structures and all actors.
// Sample paired directions to reject constant slopes (the road and ramps).
// Focus blur is only used for the title and the optional portrait view.
let film,screenPass
const finishScene=new T.Scene(),orthographic=new T.OrthographicCamera(-1,1,1,-1,0,1)
function finishFrame(portrait=false){
  const {width,height}=canvas
  if(view.low||!jellyGL||!renderer.capabilities.isWebGL2){
    renderer.render(world3,camera3)
    return
  }
  if(!film){
    film=new T.WebGLRenderTarget(width,height,{
      depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType),
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,
      samples:Math.min(renderer.capabilities.maxSamples,4)
    })
    screenPass=new T.ShaderMaterial({
      uniforms:{
        colorImage:{value:film.texture},
        distanceMap:{value:film.depthTexture},
        pixel:{value:new T.Vector2()},units:{value:new T.Vector2()},
        portrait:{value:0},nearFar:{value:new T.Vector2(camera3.near,camera3.far-camera3.near)}
      },
      depthTest:false,depthWrite:false,
      vertexShader:[
        'varying vec2 samplePoint;',
        'void main(){samplePoint=uv;gl_Position=vec4(position.xy,0.,1.);}'
      ].join('\n'),
      fragmentShader:[
        'uniform sampler2D colorImage,distanceMap;',
        'uniform vec2 pixel,units,nearFar;',
        'uniform float portrait;',
        'varying vec2 samplePoint;',
        'float heightAt(vec2 p){return nearFar.x+texture2D(distanceMap,p).r*nearFar.y;}',
        'float maskAt(float a,float b,float d){',
        ' float slope = max(min(abs(a),abs(b))*.82,.028);',
        ' vec2 h = vec2(a,b) - slope;',
        ' vec2 contact = smoothstep(vec2(.006),vec2(.118*d+.095),h);',
        ' return dot(contact,1.-smoothstep(vec2(.51),vec2(1.67+d*2.48),h));',
        '}',
        'void main(){',
        ' vec2 p=samplePoint;',
        ' float z=heightAt(p);',
        ' vec3 pigment=texture2D(colorImage,p).rgb;',
        ' float cover=0.;',
        ' vec2 dir=vec2(.982,.189);',
        ' mat2 spin=mat2(.637,.771,-.771,.637);',
        ' for(int i=0;i<8;i++){',
        '   float d=.042+.308*pow(float(i+1)/8.,1.551);',
        '   vec2 off=dir*units*d;',
        '   cover+=maskAt(z-heightAt(p+off),z-heightAt(p-off),d);',
        '   dir=spin*dir;',
        ' }',
        ' pigment*=vec3(1.)-vec3(.066,.071,.079)*min(cover,7.3);',
        ' if(portrait>.0){',
        '   float amount=smoothstep(1.31,6.1,abs(z-221.));',
        '   if(amount>.002){',
        '     vec3 blur=pigment;float n=1.;',
        '     for(int j=0;j<14;j++){',
        '       vec2 sampleAt=p+dir*pixel*amount*sqrt(float(j+1))*.0021/pixel.y;',
        '       float weight=1.-smoothstep(.94,2.86,abs(heightAt(sampleAt)-z));',
        '       blur+=texture2D(colorImage,sampleAt).rgb*weight;n+=weight;dir=spin*dir;',
        '     }',
        '     pigment=mix(pigment,blur/n,.91);',
        '   }',
        ' }',
        ' vec2 edge=p-.5;',
        ' float falloff=smoothstep(.06,.56,dot(edge,edge));',
        ' pigment*=1.-falloff*mix(.145,.265,portrait);',
        ' gl_FragColor=vec4(pigment,1.);',
        ' #include <colorspace_fragment>',
        '}'
      ].join('\n')
    })
    const pass=new T.Mesh(new T.PlaneGeometry(2,2),screenPass)
    pass.frustumCulled=false
    finishScene.add(pass)
  }
  film.setSize(width,height)
  screenPass.uniforms.pixel.value.set(1/width,1/height)
  screenPass.uniforms.units.value.set(1/(camera3.right-camera3.left),1/(camera3.top-camera3.bottom))
  screenPass.uniforms.portrait.value=portrait?1:0
  renderer.setRenderTarget(film)
  renderer.render(world3,camera3)
  renderer.setRenderTarget(null)
  renderer.render(finishScene,orthographic)
}
