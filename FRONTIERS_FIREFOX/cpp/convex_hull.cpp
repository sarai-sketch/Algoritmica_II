#include "algoritmos.h"
// Intro-Geo.cpp: producto cruz y orientación. Poligono.cpp: área.
// Monotonic Chain es la parte nueva que completa la aplicación.
double producto_cruz(Punto A,Punto B){return A.x*B.y-A.y*B.x;}
int orientacion(Punto A,Punto B,Punto C){
    Punto AB={B.x-A.x,B.y-A.y,0}, AC={C.x-A.x,C.y-A.y,0};
    double cruz=producto_cruz(AB,AC);
    if(cruz<0)return -1;else if(cruz>0)return 1;else return 0;
}
namespace {
bool menor(Punto a,Punto b){return a.x<b.x||(a.x==b.x&&a.y<b.y);}
void ordenar(Punto p[],int izq,int der){
    if(izq>=der)return;int medio=(izq+der)/2;ordenar(p,izq,medio);ordenar(p,medio+1,der);
    Punto aux[NMAX];int i=izq,j=medio+1,k=0;
    while(i<=medio&&j<=der)aux[k++]=menor(p[j],p[i])?p[j++]:p[i++];
    while(i<=medio)aux[k++]=p[i++];while(j<=der)aux[k++]=p[j++];
    for(i=0;i<k;i++)p[izq+i]=aux[i];
}
void paso(Punto p,int accion,int giro){emitir(p.id);emitir(accion);emitir(giro);}
int cadena(Punto p[],int N,Punto h[],bool superior){
    int m=0;
    for(int k=0;k<N;k++){
        Punto actual=p[superior?N-1-k:k];
        while(m>=2){int giro=orientacion(h[m-2],h[m-1],actual);if(giro>0)break;paso(h[m-1],superior?3:1,giro);m--;}
        h[m++]=actual;paso(actual,superior?2:0,0);
    }return m;
}
}
extern "C" int convex_hull(int N){
    if(N<0||N>NMAX)return 0;
    Punto p[NMAX],inf[NMAX],sup[NMAX],h[NMAX];
    for(int i=0;i<N;i++){if(entrada[i]<0||entrada[i]>=NMAX)return 0;p[i]=mapa[entrada[i]];}
    ordenar(p,0,N-1);int distintos=0;
    for(int i=0;i<N;i++)if(i==0||p[i].x!=p[i-1].x||p[i].y!=p[i-1].y)p[distintos++]=p[i];
    N=distintos;cantidad=10;int m=0;
    if(N==1){h[m++]=p[0];paso(p[0],0,0);}
    if(N>=2){int a=cadena(p,N,inf,false),b=cadena(p,N,sup,true);for(int i=0;i<a-1;i++)h[m++]=inf[i];for(int i=0;i<b-1;i++)h[m++]=sup[i];}
    double area=0;for(int i=0;i<m;i++){salida[2+i]=h[i].id;area+=producto_cruz(h[i],h[(i+1)%m]);}
    salida[0]=(area<0?-area:area)/2;salida[1]=m;return 1;
}
