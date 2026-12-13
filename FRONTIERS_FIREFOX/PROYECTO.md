# FRONTIERS — Guerra de Conquista

## Descripción
Videojuego de estrategia 2D por turnos entre la Federación Azul y el Dominio Rojo. El objetivo del jugador es conquistar Ironhold, la capital roja, antes de que el rival capture Aster.

La aplicación es local y autónoma. La interfaz está construida con HTML, CSS y JavaScript; los tres algoritmos centrales están escritos en C++17, compilados a WebAssembly e incrustados en `index.html`. No requiere servidor, Bash, BAT ni compilador para jugar.

## Mecánicas
- El jugador elige manualmente una base azul de origen y después una base roja adyacente como objetivo.
- Las capitales Aster e Ironhold están marcadas con un aro dorado y la etiqueta CAPITAL.
- Los ataques usan tropas y defensas. Las bases pueden reforzarse y conquistarse.
- El Dominio Rojo tiene una IA que ataca sus fronteras y refuerza posiciones avanzadas. Si el jugador no responde, puede llegar a Aster.
- El jugador puede seleccionar qué bases azules abastecer.
- Cada carretera tiene un peaje en billetes. El planificador compara una ruta económica y otra rápida y muestra costo total, peajes, combustible y recorrido.
- El carrito recorre los caminos y entrega tropas y defensa en las bases seleccionadas.

## Algoritmos centrales

### Segment Tree
Se basa en los archivos `segment_tree.cpp` y `segment_tree_min.cpp` del docente. Mantiene en paralelo suma y mínimo de las defensas de las bases. Se conservan la recursividad, los intervalos inclusivos, `nodo*2` y `nodo*2+1`; se completaron las actualizaciones.

- Construcción: O(n).
- Consulta y actualización: O(log n).

### TSP — Held-Karp
La programación dinámica por subconjuntos determina el orden óptimo para visitar las bases seleccionadas y volver al depósito Aster. Se implementan dos criterios:
- Económico: minimiza combustible más peajes.
- Rápido: minimiza la distancia total; también se informa el costo monetario real de esa ruta.

El costo entre dos bases se calcula sobre las carreteras disponibles, considerando los peajes y bloqueando los caminos que atraviesan bases enemigas. Se usa un preprocesamiento auxiliar de caminos mínimos en C++ para construir la matriz de costos; Held-Karp resuelve el orden global de visitas.

- Held-Karp: O(n² · 2ⁿ) tiempo y O(n · 2ⁿ) memoria.
- Preprocesamiento auxiliar de caminos: O(V³), con V=8 bases.

### Convex Hull
Utiliza producto cruzado y orientación, basados en `Intro-Geo.cpp` del docente, y construye la envolvente con Monotonic Chain. Se recalcula cuando cambia el control de las bases.

- Ordenación y envolvente: O(n log n).
- Área: O(h), donde h es el número de vértices.

La envolvente es una representación estratégica de las bases exteriores, no una frontera política exacta.

## Referencia docente
Repositorio: https://github.com/rodo-code/Algoritmica-2-2026
- Segment Tree: `Tema-01-Estructuras-Datos/Clase-04-Queries-En-Rangos/segment_tree.cpp` y `segment_tree_min.cpp`.
- Geometría: `Tema-05-GeometriaComputacional/Intro-Geo.cpp` y `Poligono.cpp`.
- Programación dinámica: `Tema-03-Programacion-Dinamica/Spiderman.cpp` se toma como referencia de memoización y reconstrucción. TSP se implementó para este proyecto porque no se encontró una implementación de TSP en los archivos revisados.

## Ejecución
Extraer el ZIP y abrir `index.html` con Firefox. El módulo WASM ya está compilado e incrustado. No se necesita instalar nada para jugar.
