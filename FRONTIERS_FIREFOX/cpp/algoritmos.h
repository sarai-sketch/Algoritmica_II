#pragma once
// Tamaño máximo del mapa. Arreglos fijos: WASM sin biblioteca externa.
constexpr int NMAX = 8;
extern int entrada[32];
extern double salida[16384];
extern int cantidad;
void emitir(double valor);
extern "C" {
int* obtener_entrada();
double* obtener_salida();
int obtener_cantidad();
int inicializar(int n);
int consultar(int a,int b);
int actualizar_base(int pos,int valor);
int nodos();
int tsp(int n);
int tramo(int origen,int destino,int modo);
int convex_hull(int n);
}
struct Punto { double x,y; int id; };
extern const Punto mapa[8];
double producto_cruz(Punto A,Punto B);
int orientacion(Punto A,Punto B,Punto C);
