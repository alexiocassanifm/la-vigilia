// A buoyant gas on a regular grid. Positions are in cells, velocities in m/s.
// Build with clang++ -O3 -std=c++17 cinders.cpp -o cinders
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <vector>

using std::min;
using std::max;
constexpr int X=144,Y=60,Z=120, row=X, slab=X*Y, count=X*Y*Z;
constexpr float h=1.26f/X, dt=1.f/180, adv=dt/h;
using V = float __attribute__((ext_vector_type(4)));
using Field = std::vector<V>;
using Samples = std::vector<float>;
Field vel(count), drift(count), curl(count);
Samples pressure(count), other(count), divergence(count);
static float unit(float x){return min(1.f,max(0.f,x));}
static float ramp(float x){x=unit(x);return x*x*(3-2*x);}
static float mag(V a){return sqrtf(a.x*a.x+a.y*a.y+a.z*a.z);}
static V cross(V a,V b){ return (V){a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x,0}; }
static V mix(V a,V b,float u){return a+u*(b-a);}
static V sample(const Field& f,V p){
    const V lim=(V){X-1.0001f,Y-1.0001f,Z-1.0001f,0.f};
    p=__builtin_elementwise_max((V)0.f,__builtin_elementwise_min(lim,p));
    const int x=(int)p.x,y=(int)p.y,z=(int)p.z;
    const V *a=f.data()+x+y*row+z*slab;
    const float s=p.x-x,t=p.y-y,r=p.z-z;
    return mix(mix(mix(a[0],a[1],s),mix(a[row],a[row+1],s),t),
               mix(mix(a[slab],a[slab+1],s),mix(a[slab+row],a[slab+row+1],s),t),r);
}
struct Wick{
  float x,y,z,width,speed,energy;
  std::vector<std::pair<int,float>> cells;
};
// Slots between split logs. A narrow outflow rolls up along each exposed edge.
std::vector<Wick> wicks={
    {-.434,-.072,.128,.032,.42,.86}, {-.386,-.061,.193,.038,.61,.963},
    {-.295,-.096,.153,.049,.714,1.016}, {-.255,.017,.201,.039,.672,.994},
    {-.138,-.019,.194,.053,.772,1.06}, {-.067,.062,.166,.054,.687,.997},
    {-.008,-.099,.148,.046,.83,1.082}, {.041,.006,.173,.041,.65,.894},
    {.121,.088,.193,.038,.53,.883}, {.179,.024,.195,.053,.91,1.077},
    {.261,-.062,.137,.037,.58,.832}, {.375,-.076,.164,.042,.565,.965},
    {.435,.027,.117,.037,.48,.854},
    {-.333,-.165,.069,.026,.394,.791}, {-.209,-.146,.092,.03,.363,.746},
    {-.126,-.142,.103,.044,.338,.844}, {.099,-.168,.116,.032,.45,.812},
    {.194,-.127,.106,.031,.489,.832}, {.331,-.12,.071,.036,.34,.824}
};
void kindle(){
    for(auto& k:wicks)for(int z=2;z<38;z++)for(int y=1;y<Y-1;y++)for(int x=1;x<X-1;x++){
        float a=(x+.5f-X*.5f)*h-k.x,b=(y+.5f-Y*.5f)*h-k.y,c=(z+.5f)*h-k.z;
        float g=(.724f*a*a+3.139f*b*b+1.421f*c*c)/(k.width*k.width);
        if(g<4.2f)k.cells.emplace_back(x+y*row+z*slab,expf(-g));
    }
}
#define CELLS for(int z=1;z<Z-1;z++)for(int y=1;y<Y-1;y++)for(int x=1,i=z*slab+y*row+1;x<X-1;x++,i++)
void integrate(float t){
    // Backtrace with a midpoint velocity. Temperature is corrected separately.
    CELLS{
        V p={(float)x,(float)y,(float)z,0};
        V a=vel[i];
        V mid=sample(vel,p-.5f*adv*a);
        V gas=sample(vel,p-adv*mid);
        drift[i]=gas;
    }
    CELLS{
        V a=drift[i];
        V p={(float)x,(float)y,(float)z,0};
        float old=sample(drift,p+adv*vel[i]).w;
        float q=a.w+min(.221f*a.w,.466f*(vel[i].w-old));
        q=max(.0f,min(1.13f,q-dt*(1.445f+.748f*q)));
        a.w=q;
        a.z+=dt*(11.27f*q-.693f*a.z);
        a.x+=dt*((X*.5f-x)*(.127f*q)-.31f*a.x);
        a.y+=dt*((Y*.5f-y)*(.16f*q)-.66f*a.y);
        vel[i]=a;
    }
    int j=0;
    for(const auto& k:wicks){
        float v=3.913f*j++;
        float breath=sinf(7.23f*t+v+1.31f*sinf(t*3.455f+v))+.48f*sinf(15.7f*t+v*1.63f)+.29f*sinf(26.36f*t+v);
        // Incoming air rolls through the slats. A slow shared draft carries
        // the faster, independent oscillations of each patch of burning wood.
        float draft=.172f*sinf(t*4.86f+.918f*sinf(9.315f*t))+.143f*cosf(t*8.593f+k.x*7.33f);
        float heat=k.energy*(.922f+.226f*breath+.089f*cosf(v+3.1f*t)-.096f*sinf(k.x*13.87f+t*4.91f));
        V jet={.393f*sinf(12.732f*t+v)+draft-k.x*.42f,
             .326f*cosf(14.891f*t-v)-.37f*k.y,k.speed*(1+.478f*breath),heat};
        for(auto item:k.cells){
           V& a=vel[item.first];
           float k0=item.second;
           // Tiny opposing vortices roll the thin sides of a jet into a fan.
           float dx=((item.first%X+.5f)*h-.63f-k.x)/k.width;
           float dy=(((item.first/row)%Y+.5f)*h-.2625f-k.y)/k.width;
           float spin=.374f*sinf(17.764f*t+v);
           a=mix(a,jet+(V){dy*spin,-dx*spin,.093f*sinf(15.91f*t+v)*dx,0.f},k0*.397f);
           a.w=max(a.w,heat*sqrtf(k0));
        }
    }
    CELLS{
        V x0=vel[i+1]-vel[i-1], y0=vel[i+row]-vel[i-row], z0=vel[i+slab]-vel[i-slab];
        V w={y0.z-z0.y,z0.x-x0.z,x0.y-y0.x,0};
        w.w=mag(w);
        curl[i]=w;
    }
    CELLS{
        V d={curl[i+1].w-curl[i-1].w,curl[i+row].w-curl[i-row].w,curl[i+slab].w-curl[i-slab].w,0};
        V force=cross(d,curl[i])*(dt*15.3f/(mag(d)+.0001f));
        vel[i]+=force;
    }
    CELLS{
        divergence[i]=.5f*((vel[i+1].x-vel[i-1].x)+(vel[i+row].y-vel[i-row].y)+(vel[i+slab].z-vel[i-slab].z));
    }
    for(int it=0;it<12;it++){
        float *a=pressure.data();
        CELLS{
            float s=(a[i+1]+a[i-1])+(a[i+row]+a[i-row])+(a[i+slab]+a[i-slab]);
            other[i]=a[i]*.167f+(.833f/6.f)*(s-divergence[i]);
        }
        pressure.swap(other);
    }
    CELLS{
        const float *a=pressure.data()+i;
        V dp={a[1]-a[-1],a[row]-a[-row],a[slab]-a[-slab],0};
        vel[i]-=dp*.5f;
    }
}
int main(int argc,char **argv){
    if(argc<2)return 2;
    int frames=argc>2?atoi(argv[2]):168;
    FILE *out=fopen(argv[1],"wb");
    if(!out)return 3;
    kindle();
    std::vector<uint8_t> vox(count);
    for(int step=0;step<180+frames*6;++step){
        integrate(step*dt);
        if(step<180 || step%6)continue;
        int n=(step-180)/6;
        for(int i=0;i<count;i++){
            int z=i/slab,y=(i/row)%Y,x=i%row;
            float fade=ramp((Z-1-z)*.073f)*ramp(min(x,X-1-x)*.137f)*ramp(min(y,Y-1-y)*.151f);
            float s=unit((vel[i].w-.119f)*.979f)*fade;
            vox[i]=(uint8_t)roundf(s*255);
        }
        if(fwrite(vox.data(),1,count,out)!=count)return 4;
        if(n%24==0){fprintf(stderr,"frame %d\n",n);fflush(stderr);}
    }
    return fclose(out)!=0;
}
