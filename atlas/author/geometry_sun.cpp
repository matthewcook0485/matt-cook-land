// Offline, orthographic depth bake in an east/north plane sheared along
// sunlight. A shadow falling across a tile edge writes into both maps.
#include <algorithm>
#include <cmath>
#include <cstdint>

namespace {
constexpr double East = .76 / .59, North = .32 / .59;
constexpr int tile = 240;
struct Face { int32_t xyz[3][3]; uint8_t rgba[4]; };
static_assert(sizeof(Face)==40);
struct Point { double x,y,z,u,v; };
struct Canvas { int side; uint16_t *pixels; };
constexpr int width = 256;
Canvas cells[width][width] = {};
const uint8_t *opacity;
int alphaSide;

void raster(const Point& a, const Point& b, const Point& c, bool mask, bool tree) {
    const double det = (b.x-a.x)*(c.y-a.y) - (c.x-a.x)*(b.y-a.y);
    if (std::abs(det)<1.e-8) return;
    double x0=std::min({a.x,b.x,c.x}), x1=std::max({a.x,b.x,c.x});
    double y0=std::min({a.y,b.y,c.y}), y1=std::max({a.y,b.y,c.y});
    for (int j=std::max(-128,int(std::floor(y0/tile+.5))); j<=std::min(127,int(std::floor(y1/tile+.5))); ++j) {
        for (int i=std::max(-128,int(std::floor(x0/tile+.5))); i<=std::min(127,int(std::floor(x1/tile+.5))); ++i) {
            const Canvas canvas=cells[j+128][i+128];
            if (!canvas.pixels) continue;
            int n=canvas.side;
            double dx=double(tile)/n, west=tile*(i-.5)+.5*dx, south=tile*(j-.5)+.5*dx;
            int left=std::max(0,int(std::ceil((x0-west)/dx)));
            int bottom=std::max(0,int(std::ceil((y0-south)/dx)));
            int right=std::min(n-1,int(std::floor((x1-west)/dx)));
            int top=std::min(n-1,int(std::floor((y1-south)/dx)));
            for (int y=bottom;y<=top;++y) {
                double py=south+dx*y-a.y;
                for (int x=left;x<=right;++x) {
                    double px=west+dx*x-a.x;
                    double s=(px*(c.y-a.y)-py*(c.x-a.x))/det;
                    double t=(py*(b.x-a.x)-px*(b.y-a.y))/det;
                    if (s<0 || t<0 || s+t>1) continue;
                    auto &pixel=canvas.pixels[y*n+x];
                    double h=a.z+s*(b.z-a.z)+t*(c.z-a.z);
                    int z=std::clamp(int(std::round(h*100))+10000,1,32767);
                    if (tree) z=(z+5)/10*10;
                    if (z<=(pixel & 32767)) continue;
                    if (mask) {
                        double u=a.u+s*(b.u-a.u)+t*(c.u-a.u);
                        double v=a.v+s*(b.v-a.v)+t*(c.v-a.v);
                        int sx=std::clamp(int(u*alphaSide),0,alphaSide-1);
                        int sy=std::clamp(int(v*alphaSide),0,alphaSide-1);
                        if (opacity[sy*alphaSide+sx] < 97) continue;
                    }
                    pixel=uint16_t(z | (tree ? 32768:0));
                }
            }
        }
    }
}
}

extern "C" void sun_mask(const uint8_t* bytes, int side) {
    opacity=bytes;
    alphaSide=side;
}
extern "C" void sun_cell(int i, int j, int side, uint16_t *pixels) {
    cells[j+128][i+128]={side,pixels};
}
extern "C" void sun_draw(const Face *faces, int count, const float *instances, int copies, int tree) {
    for (int k=0;k<copies;k++) {
        const float *m=instances+7*k;
        double ca=std::cos(m[6]), sa=std::sin(m[6]);
        for (int index=0;index<count;index++) {
            const Face &f=faces[index];
            int tag=f.rgba[3];
            // Ignore the ground materials to avoid baking road self-shadow.
            if (tag>=1 && tag<=4) continue;
            Point v[3];
            for (int a=0;a<3;a++) {
                double x=f.xyz[a][0]*.001*m[3], y=f.xyz[a][1]*.001*m[4], z=f.xyz[a][2]*.001*m[5];
                double h=y+m[1];
                int corner=(tag>>(a*2))&3;
                v[a]={m[0]+x*ca+z*sa+h*East, -m[2]+x*sa-z*ca+h*North, h,
                      double(corner==1 || corner==2),double(corner>=2)};
            }
            raster(v[0],v[1],v[2],tag>=128,tree!=0);
        }
    }
}
