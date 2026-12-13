#include "algoritmos.h"
// Basado en segment_tree.cpp y segment_tree_min.cpp del docente.
// Se conserva nodo*2, nodo*2+1, intervalos inclusivos y recursividad.
namespace {
const int INF=2147483647;
int v[NMAX], st[4*NMAX], st_min[4*NMAX], N=0;
int minimo(int a,int b){return a<b?a:b;}
void unir(int nodo){st[nodo]=st[nodo*2]+st[nodo*2+1];st_min[nodo]=minimo(st_min[nodo*2],st_min[nodo*2+1]);}
void crear_segment_tree(int nodo,int izq,int der){
    if(izq==der){st[nodo]=st_min[nodo]=v[izq];return;}
    int medio=(izq+der)/2;
    crear_segment_tree(nodo*2,izq,medio);
    crear_segment_tree(nodo*2+1,medio+1,der);
    unir(nodo);
}
void paso(int nodo,int izq,int der,int accion){emitir(nodo);emitir(izq);emitir(der);emitir(accion);emitir(st[nodo]);emitir(st_min[nodo]);}
struct Resultado{int suma,minimo;};
Resultado consulta(int a,int b,int nodo,int izq,int der){
    if(der<a || b<izq){paso(nodo,izq,der,0);return {0,INF};}
    if(a<=izq && der<=b){paso(nodo,izq,der,1);return {st[nodo],st_min[nodo]};}
    paso(nodo,izq,der,2);
    int medio=(izq+der)/2;
    Resultado izquierda=consulta(a,b,nodo*2,izq,medio);
    Resultado derecha=consulta(a,b,nodo*2+1,medio+1,der);
    return {izquierda.suma+derecha.suma,minimo(izquierda.minimo,derecha.minimo)};
}
void actualizar(int pos,int valor,int nodo,int izq,int der){
    if(izq==der){v[pos]=st[nodo]=st_min[nodo]=valor;paso(nodo,izq,der,3);return;}
    paso(nodo,izq,der,4);
    int medio=(izq+der)/2;
    if(pos<=medio)actualizar(pos,valor,nodo*2,izq,medio);
    else actualizar(pos,valor,nodo*2+1,medio+1,der);
    unir(nodo);paso(nodo,izq,der,5);
}
void recorrer(int nodo,int izq,int der,int profundidad){
    emitir(nodo);emitir(izq);emitir(der);emitir(profundidad);emitir(st[nodo]);emitir(st_min[nodo]);
    if(izq==der)return;
    int medio=(izq+der)/2;recorrer(nodo*2,izq,medio,profundidad+1);recorrer(nodo*2+1,medio+1,der,profundidad+1);
}
}
extern "C" int inicializar(int n){if(n<1||n>NMAX)return 0;N=n;for(int i=0;i<N;i++)v[i]=entrada[i];crear_segment_tree(1,0,N-1);cantidad=0;return 1;}
extern "C" int consultar(int a,int b){if(N==0||a<0||b<a||b>=N)return 0;cantidad=2;Resultado r=consulta(a,b,1,0,N-1);salida[0]=r.suma;salida[1]=r.minimo;return 1;}
extern "C" int actualizar_base(int pos,int valor){if(pos<0||pos>=N||valor<0)return 0;cantidad=0;actualizar(pos,valor,1,0,N-1);return 1;}
extern "C" int nodos(){if(!N)return 0;cantidad=0;recorrer(1,0,N-1,0);return 1;}
