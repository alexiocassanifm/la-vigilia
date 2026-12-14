// Static illumination for the walk. All input lengths use metres.
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <limits>
#include <thread>
#include <utility>
#include <vector>

namespace {
using std::max;
using std::min;
using std::vector;
constexpr float tau=6.28318530718f;
struct V {
    float x,y,z;
    float operator[](int a) const {return a==0?x:a==1?y:z;}
    V operator+(V a) const {return {x+a.x,y+a.y,z+a.z};}
    V operator-(V a) const {return {x-a.x,y-a.y,z-a.z};}
    V operator*(float f) const {return {x*f,y*f,z*f};}
    V operator/(float f) const {return operator*(1.f/f);}
    float dot(V a) const {return x*a.x+y*a.y+z*a.z;}
    V cross(V a) const {return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
    V unit() const {return operator*(1.f/std::sqrt(max(1.e-12f,dot(*this))));}
};
V vmin(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V vmax(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
float clamp(float x){return min(1.f,max(.0f,x));}
struct Face {V a,u,v;};
struct Bound {
    V lo{1e6f,1e6f,1e6f},hi{-1e6f,-1e6f,-1e6f};
    void put(V p){lo=vmin(lo,p);hi=vmax(hi,p);}
    void add(const Bound &b){lo=vmin(lo,b.lo);hi=vmax(hi,b.hi);}
    float area()const{V d=hi-lo;return d.x*d.y+d.y*d.z+d.z*d.x;}
};
struct Primitive {V c;Bound box;unsigned index;};
struct Node {V lo,hi;int start,end;};
struct Ray {
    V p,d,inv;
    Ray(V p,V d):p(p),d(d) {
        inv={std::abs(d.x)>1.e-12f?1.f/d.x:1e12f,
             std::abs(d.y)>1.e-12f?1.f/d.y:1e12f,
             std::abs(d.z)>1.e-12f?1.f/d.z:1e12f};
    }
    inline float box(const Node &b,float far)const{
        float a=(b.lo.x-p.x)*inv.x, c=(b.hi.x-p.x)*inv.x;
        float near=max(.0f,min(a,c));
        far=min(far,max(a,c));
        a=(b.lo.y-p.y)*inv.y;c=(b.hi.y-p.y)*inv.y;
        near=max(near,min(a,c));far=min(far,max(a,c));
        a=(b.lo.z-p.z)*inv.z;c=(b.hi.z-p.z)*inv.z;
        near=max(near,min(a,c));far=min(far,max(a,c));
        return far<near?1.e7f:near;
    }
    inline float hit(const Face &f,float far)const{
        V q=d.cross(f.v),r=p-f.a;
        float det=f.u.dot(q);
        if(std::abs(det)<1.e-10f)return far;
        float s=1.f/det;
        float x=r.dot(q)*s;
        if(x<0.f||x>1.f)return far;
        V a=r.cross(f.u);
        float y=d.dot(a)*s;
        if(y<0.f||x+y>1.f)return far;
        float z=f.v.dot(a)*s;
        return z>.00021f&&z<far?z:far;
    }
};
class Scene {
    vector<Face> faces;
    vector<Node> nodes;
    vector<Primitive> ids;
    void partition(int a,int b,int node,int depth) {
        Bound box,centers;
        for(int k=a;k<b;++k){box.add(ids[k].box);centers.put(ids[k].c);}
        V dim=centers.hi-centers.lo;
        nodes[node]={box.lo,box.hi,a,b};
        if(b-a<=5||depth>43)return;
        constexpr int bins=12;
        float best=box.area()*float(b-a);
        int axis=-1;
        float plane=0;
        for(int t=0;t<3;++t){
            if(dim[t]<1.e-6f)continue;
            Bound boxes[bins],left,right;
            float cost[bins-1];
            int counts[bins]={};
            float fac=bins/dim[t];
            for(int i=a;i<b;++i){
                int j=min(bins-1,max(0,int((ids[i].c[t]-centers.lo[t])*fac)));
                boxes[j].add(ids[i].box);
                counts[j]++;
            }
            int n=0;
            for(int j=0;j<bins-1;++j){
                left.add(boxes[j]);n+=counts[j];
                cost[j]=n?left.area()*n:0.f;
            }
            n=0;
            for(int j=bins-1;j>0;--j){
                right.add(boxes[j]);n+=counts[j];
                if(n==0||n==b-a)continue;
                float c=cost[j-1]+right.area()*n;
                if(c<best){best=c;axis=t;plane=centers.lo[t]+dim[t]*(float(j)/bins);}
            }
        }
        if(axis<0)return;
        int split=int(std::partition(ids.begin()+a,ids.begin()+b,[&](const Primitive &p){
            return p.c[axis]<plane;
        })-ids.begin());
        if(split==a||split==b)return;
        int l=int(nodes.size());
        nodes[node].start=l;nodes[node].end=-1;
        nodes.resize(l+2);
        partition(a,split,l,depth+1);
        partition(split,b,l+1,depth+1);
    }
public:
    Scene(const V *v,int total){
        ids.resize(total);
        for(int i=0;i<total;++i){
            auto &o=ids[i];o.index=i;
            for(int k=0;k<3;++k)o.box.put(v[i*3+k]);
            o.c=(o.box.lo+o.box.hi)*.5f;
        }
        nodes.reserve(total);
        nodes.resize(1);
        partition(0,total,0,0);
        faces.reserve(total);
        for(const auto &q:ids){
            const V *p=v+3*q.index;
            faces.push_back({p[0],p[1]-p[0],p[2]-p[0]});
        }
        vector<Primitive>().swap(ids);
    }
    float trace(V p,V d,float far,bool shadow)const{
        const Ray r(p,d);
        int stack[64];float times[64];
        int top=1;stack[0]=0;times[0]=0.f;
        while(top){
            --top;
            if(times[top]>=far)continue;
            const auto &node=nodes[stack[top]];
            if(node.end>=0){
                for(int i=node.start;i<node.end;++i){
                    float t=r.hit(faces[i],far);
                    if(t<far){if(shadow)return t;far=t;}
                }
            }else{
                int a=node.start,b=a+1;
                float x=r.box(nodes[a],far),y=r.box(nodes[b],far);
                if(x<y){std::swap(a,b);std::swap(x,y);}
                if(x<far){stack[top]=a;times[top++]=x;}
                if(y<far){stack[top]=b;times[top++]=y;}
            }
        }
        return far;
    }
};
uint32_t scramble(uint32_t x){
    x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;
}
struct Lamp {V pos;float strength,radius,size;};
struct Chart {
    V p,u,v,n;
    float x,y,w,h,terrain;
};
struct Lobe {float weight;V pos;float radius;};
struct Sample {V n;float dx,dy;};
struct Job {int index,y0,y1;};
using LightSet=std::array<vector<Lamp>,1024>;
LightSet gather(const Lamp *lamps,int count){
    LightSet grid;
    for(int y=0;y<32;++y)for(int x=0;x<32;++x){
        V p{float(2*x-31),float(2*y-31),0.f};
        auto &cell=grid[y*32+x];
        vector<std::pair<float,int>> keys;
        for(int i=0;i<count;++i){
            auto &l=lamps[i];
            V dir=l.pos-p;
            float d=dir.x*dir.x+dir.y*dir.y;
            float r=l.radius+1.415f;
            if(d<r*r)keys.emplace_back(-l.strength/(1.f+d),i);
        }
        std::sort(keys.begin(),keys.end());
        for(int i=0;i<min(14,int(keys.size()));++i)cell.push_back(lamps[keys[i].second]);
    }
    return grid;
}
V worldAxis(V n){return (std::abs(n.z)<.96f?V{0,0,1}:V{0,1,0}).cross(n).unit();}
struct Disk {
    std::array<V,128> q;
    Disk(int n,float offset){
        for(int i=0;i<n;++i){
            float s=(i+.5f)/n, r=std::sqrt(s),a=i*2.39996323f+offset;
            q[i]={float(r*std::cos(a)),float(r*std::sin(a)),std::sqrt(1.f-s)};
        }
    }
};

class Bake {
    Scene scene;
    LightSet lights;
    V sun=V{.493f,.949f,.461f}.unit();
    V a=worldAxis(sun);
    V b=sun.cross(a);
    vector<Disk> cosine,local,direct;
    int ambientRays,lightRays,moonRays;
    float penumbra(V p,V direction,float radius,float reach,int n,const Disk &disk)const{
        V x,y;
        if(reach>16.f){x=a;y=b;}
        else{x=worldAxis(direction);y=direction.cross(x);}
        int yes=0;
        for(int i=0;i<n;++i){
            V t=disk.q[i];
            V w=direction+(x*t.x+y*t.y)*radius;
            if(scene.trace(p,w,reach,true)>=reach)++yes;
        }
        return yes/float(n);
    }
public:
    Bake(const V *v,int nf,const Lamp *l,int nl,int samples):
        scene(v,nf),lights(gather(l,nl)),
        ambientRays(samples),lightRays(max(3,samples/3)),moonRays(max(2,samples/4)){
        for(int i=0;i<32;++i){
            cosine.emplace_back(ambientRays,i*(tau/32.f));
            local.emplace_back(lightRays,i*(tau/32.f));
            direct.emplace_back(moonRays,i*(tau/32.f));
        }
    }
    V operator()(V origin,V n,unsigned key)const{
        V p=origin+n*.0038f;
        V x=worldAxis(n),y=n.cross(x);
        auto &d=cosine[key%32];
        float ao=0.f;
        for(int i=0;i<ambientRays;++i){
            V h=d.q[i];
            V dir=x*h.x+y*h.y+n*h.z;
            float t=scene.trace(p,dir,2.24f,false);
            float occ=(1.f-t/2.24f);
            ao+=occ*(.44f+.56f/(1.f+3.3f*t));
        }
        ao=1.f-ao/ambientRays;
        float moon=0.f;
        if(n.dot(sun)>-.01f)moon=penumbra(p,sun,.038f,20.5f,moonRays,direct[(key>>5)%32]);
        int ix=int(std::floor(16.f+p.x*.5f)),iy=int(std::floor(16.f+p.y*.5f));
        float vis=1.f;
        if(ix>=0&&ix<32&&iy>=0&&iy<32){
            Lobe sources[14];int count=0;
            float total=.024f;
            for(const auto &l:lights[iy*32+ix]){
                V delta=l.pos-p;
                float d=delta.dot(delta);
                float fade=1.f-d/(l.radius*l.radius);
                if(fade<.0f)continue;
                float dist=std::sqrt(d+.0001f);
                float nd=n.dot(delta)/dist;
                if(nd<-.07f||dist<.095f)continue;
                float value=l.strength*fade*fade*(.085f+.915f*max(.0f,nd))/(.192f+d);
                sources[count++]={value,l.pos,l.size};
                total+=value;
            }
            float sum=.024f;
            for(int i=0;i<count;++i){
                auto &w=sources[i];
                if(w.weight<total*.052f){sum+=w.weight*.79f;continue;}
                V delta=w.pos-p;
                float dist=std::sqrt(delta.dot(delta));
                float size=min(.66f*dist,w.radius);
                float reach=dist-.89f*size;
                float v=penumbra(p,delta/dist,size/dist,reach,lightRays,local[(key>>10)%32]);
                sum+=v*w.weight;
            }
            vis=sum/total;
        }
        return {clamp(ao),clamp(vis),clamp(moon)};
    }
};
float groundZ(float x,float y,const float *heights,int size,V &normal){
    float cell=72.f/(size-1);
    float u=clamp(x/72.f+.5f)*(size-1),v=clamp(y/72.f+.5f)*(size-1);
    int i=min(size-2,int(u)),j=min(size-2,int(v));u-=i;v-=j;
    auto p=heights+j*size+i;
    float z,a,b;
    if(u+v<=1.f){
        a=p[1]-p[0];b=p[size]-p[0];z=p[0]+u*a+v*b;
    }else{
        a=p[size+1]-p[size];b=p[size+1]-p[1];z=p[size+1]-(1.f-u)*a-(1.f-v)*b;
    }
    normal=V{-a,-b,cell}.unit();
    return z;
}
} // namespace
extern "C" int vigilia_bake(const V *pos,int faces,const Lamp *lights,int nl,const Chart *charts,int nq,
    const float *height,int grid,uint8_t *out,int width,int samples,int tasks) {
    if(samples<1||samples>128||faces<=0||tasks<1)return 1;
    Bake bake(pos,faces,lights,nl,samples);
    vector<Job> rows;
    for(int q=0;q<nq;++q){
        auto &c=charts[q];
        int step=max(1,int(1280/c.w));
        for(int y=0;y<int(c.h);y+=step)rows.push_back({q,y,min(y+step,int(c.h))});
    }
    std::atomic<int> next{0};
    auto run=[&](){
        for(;;){
            int k=next++;
            if(k>=int(rows.size()))return;
            auto &job=rows[k];
            const Chart &c=charts[job.index];
            int x0=int(c.x),y0=int(c.y),w=int(c.w),h=int(c.h);
            float minX=min(.26f,.0025f/std::sqrt(c.u.dot(c.u)));
            float minY=min(.26f,.0025f/std::sqrt(c.v.dot(c.v)));
            for(int j=job.y0;j<job.y1;++j){
                for(int i=0;i<w;++i){
                    float t=min(1.f-minX,max(minX,float(i)/(w-1)));
                    float s=min(1.f-minY,max(minY,float(j)/(h-1)));
                    V p=c.p+c.u*t+c.v*s;
                    V normal=c.n;
                    if(c.terrain>.5f)p.z=groundZ(p.x,p.y,height,grid,normal);
                    int idx=(y0+j)*width+x0+i;
                    V value=bake(p,normal,scramble(idx));
                    uint8_t *dest=out+3*idx;
                    for(int ch=0;ch<3;++ch)dest[ch]=uint8_t(value[ch]*255.f+.5f);
                }
            }
        }
    };
    vector<std::thread> threads;
    for(int i=1;i<tasks;++i)threads.emplace_back(run);
    run();
    for(auto &t:threads)t.join();
    return 0;
}

extern "C" int vigilia_display(const V *triangles,int faces,const Lamp *lamps,int bulbs,
    const V *points,const V *normals,int count,float *visibility,int rays,int tasks) {
    if(rays<1 || rays>128 || faces<=0 || tasks<1 || count<1)return 1;
    const Bake bake(triangles,faces,lamps,bulbs,rays);
    std::atomic<int> block{0};
    auto worker=[&](){
        while(true){
            int i0=block.fetch_add(256);
            if(i0>=count)return;
            for(int i=i0;i<min(i0+256,count);++i){
                auto n=normals[i];
                auto v=n.dot(n)>.1f?bake(points[i],n.unit(),scramble(i)):V{1,1,1};
                visibility[2*i]=max(.005f,v.x);
                visibility[2*i+1]=max(.005f,v.y);
            }
        }
    };
    vector<std::thread> threads;
    for(int i=1;i<tasks;++i)threads.emplace_back(worker);
    worker();
    for(auto &t:threads)t.join();
    return 0;
}
