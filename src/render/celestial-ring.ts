/** Analytic tilted ring plane: continuous optical density and ray-cast mutual shadows.
 * Coordinates are local to the unit-radius planet; +Z faces the viewer.
 * No screen/depth texture, shadow map, polygonal ring silhouette or gameplay state.
 */
export const RING_GLSL=`
const float RING_TILT=-.43;
const float RING_OPEN=.34;
vec3 ringNormal(){return vec3(sin(-RING_TILT),cos(RING_TILT),0.)*sqrt(1.-RING_OPEN*RING_OPEN)+vec3(0.,0.,RING_OPEN);}

float ringDensity(float r){
 float inner=smoothstep(1.10,1.25,r),outer=1.-smoothstep(1.82,1.94,r);
 float cRing=.075*inner;
 float bRing=.34*smoothstep(1.28,1.39,r)*(1.-smoothstep(1.52,1.565,r));
 float aRing=.22*smoothstep(1.605,1.65,r)*(1.-smoothstep(1.80,1.94,r));
 float aa=max(fwidth(r),.0001);
 float grain=sin(r*171.)*.08*exp(-pow(aa*171.,2.)*.2)+sin(r*319.+.7)*.035*exp(-pow(aa*319.,2.)*.2);
 float gap=1.-.82*exp(-pow((r-1.585)/.018,2.));
 return max(0.,(cRing+bRing+aRing)*(1.+grain)*gap*outer);
}

// Soft solar visibility along the ray from a ring particle towards the sun.
float ringSunlight(vec3 point,vec3 sun){
 float along=-dot(point,sun);
 float distance=length(point+sun*max(0.,along));
 float eclipse=(1.-smoothstep(.94,1.075,distance))*smoothstep(0.,.12,along);
 return 1.-eclipse*.82;
}

float ringShadowOnPlanet(vec3 point,vec3 sun,vec3 axis){
 float denom=dot(axis,sun);
 float travel=-dot(axis,point)/(abs(denom)<.001?.001:denom);
 vec3 hit=point+sun*travel;
 float density=ringDensity(length(hit));
 return (1.-exp(-density/max(abs(denom),.18)))*smoothstep(0.,.08,travel);
}

vec4 composeRings(vec2 p,vec3 sphereColor,float disc,vec3 sun){
 vec3 axis=ringNormal();
 float z=-dot(axis.xy,p)/axis.z;
 vec3 point=vec3(p,z);float radius=length(point);
 float density=ringDensity(radius);
 float optical=1.-exp(-density/RING_OPEN);
 float c=cos(RING_TILT),s=sin(RING_TILT);
 vec2 q=mat2(c,-s,s,c)*p;
 float azimuth=atan(q.y/RING_OPEN,q.x);
 // Grain is subtle and advected around a genuinely tilted plane, not straight stripes.
 float dust=.96+.04*sin(azimuth*23.+radius*63.);
 vec3 warm=vec3(.43,.37,.28),silver=vec3(.42,.46,.51);
 vec3 ringColor=mix(warm,silver,smoothstep(1.50,1.94,radius)*.65);
 ringColor*=dust*(.38+.62*ringSunlight(point,sun));
 float edge=exp(-pow((radius-1.87)/.045,2.))*.045;
 ringColor+=vec3(.32,.39,.50)*edge;
 float sphereZ=sqrt(max(0.,1.-dot(p,p)));
 // The ring's actual depth, relative to the front hemisphere, decides occlusion.
 float front=smoothstep(-.006,.006,z-sphereZ);
 float backAlpha=optical*(1.-front),frontAlpha=optical*front;
 vec3 rgb=ringColor*backAlpha;
 float alpha=backAlpha;
 rgb=sphereColor*disc+rgb*(1.-disc);alpha=disc+alpha*(1.-disc);
 rgb=ringColor*frontAlpha+rgb*(1.-frontAlpha);alpha=frontAlpha+alpha*(1.-frontAlpha);
 return vec4(rgb/max(alpha,.0001),alpha);
}
`;
