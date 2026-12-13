#include "algoritmos.h"
int entrada[32];
double salida[16384];
int cantidad=0;
const Punto mapa[8]={{170,285,0},{305,150,1},{300,420,2},{465,285,3},{600,150,4},{790,150,5},{835,300,6},{720,420,7}};
void emitir(double valor){ if(cantidad<16384) salida[cantidad++]=valor; }
extern "C" int* obtener_entrada(){return entrada;}
extern "C" double* obtener_salida(){return salida;}
extern "C" int obtener_cantidad(){return cantidad;}
// clang puede generar estas llamadas al inicializar arreglos. Sin dependencias externas.
#ifdef __wasm__
extern "C" void* memset(void* p,int c,__SIZE_TYPE__ n){auto* q=(unsigned char*)p;for(__SIZE_TYPE__ i=0;i<n;i++)q[i]=(unsigned char)c;return p;}
extern "C" void* memcpy(void* p,const void* s,__SIZE_TYPE__ n){auto* q=(unsigned char*)p;auto* r=(const unsigned char*)s;for(__SIZE_TYPE__ i=0;i<n;i++)q[i]=r[i];return p;}
#endif
