import {WebGLRenderer,Scene,OrthographicCamera,InstancedMesh,MeshBasicMaterial,Object3D,Color,SRGBColorSpace} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export function createCubes(host){
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!context)return null;
 const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
 renderer.outputColorSpace=SRGBColorSpace;renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 const scene=new Scene(),cam=new OrthographicCamera(0,1,1,0,.1,1000);cam.position.z=500;
 const geo=new RoundedBoxGeometry(1,1,1,1,.14),mat=new MeshBasicMaterial(),mesh=new InstancedMesh(geo,mat,4096);
 mesh.frustumCulled=false;scene.add(mesh);host.append(canvas);
 const tmp=new Object3D(),color=new Color();let height;
 return {resize(w,h){height=h;cam.right=w;cam.top=h;cam.updateProjectionMatrix();renderer.setSize(w,h,false)},
 paint(tiles){mesh.count=Math.min(tiles.length,4096);for(let i=0;i<mesh.count;i++){
 const [x,y,s,c,z]=tiles[i];tmp.position.set(x,height-y,z*10);tmp.scale.set(s,s,s*.5);tmp.rotation.set(z,z*.75,0);tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color.set(c))}
 mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;renderer.render(scene,cam)},
 destroy(){mesh.dispose();geo.dispose();mat.dispose();renderer.dispose();canvas.remove()}}
}
