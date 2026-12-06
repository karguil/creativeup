# MANUAL TÉCNICO Y CARTA DE PRESENTACIÓN
# CREATIVEUP: PLATAFORMA DE EVALUACIÓN CIENTÍFICA DE LA CREATIVIDAD
### Basada en el Modelo Matemático CPSS (Consenso Ponderado para Selección de Soluciones)
**Autor del Modelo y Tesis:** Carlos Guillem Aldave (2018)  
**Desarrollo Tecnológico:** Karguil Apps & CreativeUP Team  
**URL de Producción:** [https://creativeup.vercel.app/](https://creativeup.vercel.app/)

---

## 1. INTRODUCCIÓN Y VISIÓN DEL PROYECTO

Durante décadas, evaluar la creatividad ha sido considerado un desafío subjetivo, impreciso y dependiente del criterio individual de jueces, comités o modas del momento. Modelos psicométricos clásicos como el **CPSS (Creative Product Semantic Scale)** propuesto por Susan Besemer y Donald Treffinger demostraron que la creatividad de un producto puede desglosarse en tres dimensiones fundamentales:
1. **Novedad (Novelty):** Qué tan original, sorpresivo y transformador es el producto.
2. **Resolución (Resolution):** La lógica funcional, utilidad práctica y capacidad de resolver problemas reales.
3. **Estilo (Elaboration & Synthesis):** La coherencia interna, refinamiento estético y armonía estructural.

Sin embargo, el gran reto de la evaluación social es que los evaluadores humanos **poseen sesgos inherentes**: unos son excesivamente benevolentes, otros son sumamente severos, y otros muestran criterios volátiles e inconsistentes.

### La Innovación de CreativeUP
Basado en la tesis doctoral de **Carlos Guillem Aldave (2018)** (*"Tecnologías de la información para medir socialmente la creatividad"*), **CreativeUP** materializa un sistema computacional y social que:
- Permite a los **creadores e inventores** registrar prototipos y recibir una evaluación continua y desglosada.
- Permite a los **evaluadores** calificar aspectos concretos de los prototipos mediante evaluaciones cruzadas breves en formato de mazo interactivo (Deck).
- Aplica un **motor matemático dinámico** que detecta y aísla los sesgos de cada evaluador, premiando la coherencia y ponderando el peso de cada voto en tiempo real.
- Genera la **Escarapela CPSS**, un gráfico radar comparativo que contrasta la nota en bruto (sin calibrar) frente a la nota científica calibrada.

---

## 2. FUNDAMENTOS MATEMÁTICOS DEL MODELO CPSS

El corazón algorítmico de CreativeUP reside en [`src/lib/math/creativeCore.ts`](../src/lib/math/creativeCore.ts), donde se implementan estrictamente las ecuaciones de la tesis:

```
                            [ EVALUADORES ]
                     (Likert 1-5 sobre facetas)
                                   │
                                   ▼
                       [ EVALUACIÓN CANÓNICA ]
                    v_ic = Media global de la faceta
                                   │
             ┌─────────────────────┴─────────────────────┐
             ▼                                           ▼
   [ GRADO DE ACUERDO A_i ]                    [ SESGO COGNITIVO Sesgo_i ]
   Discrepancia con otros jueces               Tendencia a inflar o castigar
             │                                           │
             └─────────────────────┬─────────────────────┘
                                   ▼
                   [ INCONSISTENCIA ESTADÍSTICA SD_i ]
                     Dispersión interna del criterio
                                   │
                                   ▼
                     [ FACTOR DE CALIBRACIÓN FC_j ]
                     FC_j = exp(-(A_i + 0.15|Sesgo| + 0.05 SD))
                                   │
                                   ▼
                 [ NIVEL DE CONFIANZA CONSOLIDADO NC_j ]
                     NC_j = NivelBase_j × FC_j  (0.1 a 5.0)
                                   │
                                   ▼
                 [ CONSENSO PONDERADO DEL PRODUCTO ]
                 v_i = Σ(v_ij · NC_j) / Σ(NC_j) -> ESCARAPELA
```

---

### Ecuación 1: Evaluación Ponderada de una Faceta del Producto
La nota de un producto en una faceta específica $v_i$ no es una media aritmética simple, sino la media de las calificaciones recibidas ($v_{ij}$) ponderada por el Nivel de Confianza Consolidado ($NC_j$) de cada evaluador:

$$v_i = \frac{\sum_{j=1}^{m} \left( v_{ij} \cdot NC_j \right)}{\sum_{j=1}^{m} NC_j}$$

*Donde:*
- $v_{ij} \in [1, 5]$: Puntuación dada por el evaluador $j$ al producto en dicha faceta.
- $NC_j \in [0.1, 5.0]$: Nivel de confianza consolidado del evaluador $j$.
- $m$: Número de evaluadores que han valorado esa faceta.

---

### Ecuación 5: Evaluación Canónica ($v_{ic}$)
Para poder medir objetivamente el comportamiento de un evaluador, el sistema calcula la nota canónica de referencia como el promedio representativo recibido por el producto en esa faceta:

$$v_{ic} = \frac{\sum_{j=1}^{N} v_{ij}}{N}$$

---

### Ecuación 6: Grado de Acuerdo ($A_i$) / Reliability
Mide la discrepancia promedio de un evaluador respecto a los demás colegas que juzgaron el mismo ítem:

$$A_i = \frac{1}{m - 1} \sum_{k \neq j}^{m} |v_{ij} - v_{ik}|$$

- **Interpretación:** Un valor de $A_i = 0$ representa un consenso perfecto con la comunidad. Cuanto mayor sea $A_i$, más aislado o discordante es el criterio del evaluador.

---

### Ecuación 7: Sesgo Cognitivo ($Sesgo_i$) / Bias
Determina la tendencia sistemática del evaluador a evaluar por encima (benevolente) o por debajo (estricto) del consenso:

$$Sesgo_i = \frac{\sum_{i=1}^{n_j} (v_{ij} - v_{ic})}{n_j}$$

- **$Sesgo_i > +0.25$:** Evaluador Clemente / Benévolo (tiende a inflar notas).
- **$Sesgo_i < -0.25$:** Evaluador Exigente / Severo (tiende a castigar notas).
- **$-0.25 \le Sesgo_i \le +0.25$:** Evaluador Objetivo.

---

### Ecuación 8: Desviación Estándar del Sesgo ($SD_i$) / Inconsistencia
Evalúa si el sesgo del evaluador es predecible o si es errático y volátil:

$$SD_i = \sqrt{\frac{\sum_{i=1}^{n_j} \left( (v_{ij} - v_{ic}) - Sesgo_i \right)^2}{n_j - 1}}$$

- Si $n_j \le 1$, el sistema toma $SD_i = 0$ para evitar indeterminaciones.

---

### Ecuación 10: Factor de Calibración Dinámico ($FC_j$)
Combina el desacuerdo, la magnitud del sesgo y la inconsistencia en un multiplicador exponencial penalizador:

$$FC_j = e^{-\left( A_i + 0.15 \cdot |Sesgo_i| + 0.05 \cdot SD_i \right)}$$

- Si el evaluador está en pleno acuerdo, sin sesgo y con máxima coherencia ($A_i = 0, Sesgo_i = 0, SD_i = 0$), $FC_j = e^0 = 1.0$ (calibración perfecta, mantiene el 100% de su peso base).

---

### Ecuación 11: Nivel de Confianza Consolidado ($NC_j$)
El peso final que tendrá el voto de ese evaluador se calcula modulando su rango profesional asignado ($NivelBase_j$) por su Factor de Calibración:

$$NC_j = \min\left(5.0, \max\left(0.1, NivelBase_j \times FC_j\right)\right)$$

| Nivel Base | Categoría Profesional | Peso Inicial Teórico |
| :---: | :--- | :---: |
| **1** | Público General | 1.0 |
| **2** | Profesionales / Estudiantes Avanzados | 2.0 |
| **3** | Expertos Reputados en el Sector | 3.0 |
| **4** | Investigadores y Académicos | 4.0 |
| **5** | Top Expertos Internacionales | 5.0 |

---

## 3. ARQUITECTURA FUNCIONAL POR ROLES

CreativeUP organiza la interacción de los usuarios en tres roles complementarios protegidos por control de acceso inteligente (`RoleGuard`):

```
                        ┌───────────────────────────────┐
                        │      PLATAFORMA CREATIVEUP    │
                        └───────────────┬───────────────┘
                                        │
           ┌────────────────────────────┼────────────────────────────┐
           ▼                            ▼                            ▼
 ┌──────────────────┐         ┌──────────────────┐         ┌──────────────────┐
 │    CREATIVO      │         │    EVALUADOR     │         │  ADMINISTRADOR   │
 ├──────────────────┤         ├──────────────────┤         ├──────────────────┤
 │• Subir prototipo │         │• Test Deck CPSS  │         │• Super Admin     │
 │• Carga desktop/URL│        │• Escala Likert   │         │• Recalibrar CPSS │
 │• Escarapela viva │         │• Votación rápida │         │• Cambiar roles   │
 │• Métricas CPSS   │         │• Sin bloqueos    │         │• Cambiar niveles │
 └──────────────────┘         └──────────────────┘         └──────────────────┘
```

---

### A. Rol Creativo (`/creativo/producto`)
Diseñado para que inventores, diseñadores, ingenieros y creadores presenten sus proyectos y obtengan retroalimentación científica:
1. **Someter Prototipo:**
   - Permite ingresar título y descripción técnica del invento.
   - **Subida de Imagen:** Admite arrastrar o seleccionar archivos locales desde el ordenador/escritorio (PNG, JPG, WEBP de hasta 5MB) o ingresar URLs directas.
   - **Biblioteca de Presets:** Prototipos precargados (Mochila Gravitacional, Wearable BCI, Biorreactor Algal, Monoplaza 3D) para pruebas de demostración inmediatas.
2. **Visualización de Resultados (Escarapela CPSS):**
   - Radar comparativo que desglosa en tiempo real:
     - **Nota en Bruto (Sin Calibrar):** Media aritmética directa de las respuestas.
     - **Consenso Ponderado (CPSS):** Nota calibrada por el algoritmo, inmune a sesgos.
   - Detalle de votaciones recibidas, evaluadores participantes y desglose por dimensión.
3. **Gestión de Inventos:**
   - Selección rápida de prototipos activos y archivado lógico de proyectos.

---

### B. Rol Evaluador (`/evaluador`)
Diseñado para juzgar prototipos de manera fluida, atractiva y sin fatiga cognitiva:
1. **Cuestionario Fragmentado (Mazo Interactivo / Deck):**
   - En lugar de extensas encuestas monótonas, el evaluador recibe tarjetas dinámicas que combinan de forma aleatoria un producto y una faceta específica de novedad, resolución o estilo.
   - Se evitan automáticamente productos o facetas que el usuario ya haya juzgado con anterioridad.
2. **Escala Likert 1–5 Instantánea:**
   - Botones táctiles del 1 al 5 con definiciones claras y opción de **Omitir Pregunta** si no se tiene criterio suficiente.
   - **Escritura Asíncrona:** El voto se envía a Firestore en segundo plano; la tarjeta realiza una transición fluida en 250ms sin congelar la pantalla.
3. **Barra de Estado:**
   - Muestra el nombre del evaluador, su ID de sesión, botón de ayuda contextual y notificación de ronda completada al terminar el lote.

---

### C. Rol Administrador (`/admin`)
El centro de control de calidad y calibración estadística del sistema:
1. **Super Administrador Principal (configurable por ENV):**
   - La cuenta definida opcionalmente en la variable de entorno `NEXT_PUBLIC_SUPER_ADMIN_EMAIL` recibe rol `ADMIN` automático y acceso a todos los paneles de la plataforma.
   - Aparece con la insignia distintiva **SUPER ADMIN**.
2. **Gestión Total de Usuarios y Roles:**
   - Visualiza en una tabla en tiempo real a **todos los usuarios registrados** en Firestore.
   - Permite cambiar el rol de cualquier usuario (`ADMIN`, `CREATIVO`, `EVALUADOR`) al instante mediante un desplegable interactivo sincronizado con el servidor.
   - Permite ajustar el **Nivel Profesional base** (1 a 5) de cada evaluador.
3. **Motor de Recalibración CPSS:**
   - Con un solo clic en **"Recalibrar Consenso (CPSS)"**, el servidor:
     1. Analiza todas las evaluaciones cruzadas de la base de datos.
     2. Recalcula las notas canónicas.
     3. Computa el grado de acuerdo ($A_i$), el sesgo ($Sesgo_i$) y la desviación ($SD_i$) de cada juez.
     4. Actualiza los Niveles de Confianza Consolidados ($NC_j$) en los perfiles de usuario.
     5. Actualiza las puntuaciones globales de todos los productos en la base de datos.
4. **Métricas Globales:**
   - Indicadores de total de evaluadores, votos emitidos, acuerdo general de la comunidad y fiabilidad global.

---

## 4. ESPECIFICACIÓN TÉCNICA Y DE DATOS

- **Framework:** Next.js 16 con React 19 y TypeScript estricto.
- **Estilos:** Tailwind CSS v4, animaciones suaves y soporte multidispositivo con tema oscuro de alta legibilidad (Slate 950, Indigo 500, Fuchsia 500).
- **Gráficos:** Recharts (Radar Chart con ResponsiveContainer y Tooltips interactivos).
- **Backend & Almacenamiento:**
  - **Firebase Authentication:** Inicio de sesión seguro con Google y Email/Contraseña.
  - **Cloud Firestore:** Base de datos nativa `(default)` configurada mediante variables de entorno (`NEXT_PUBLIC_FIREBASE_PROJECT_ID`).
  - **Firebase Storage:** Almacenamiento multimedia para prototipos.
- **Resiliencia Serverless:**
  - Arquitectura híbrida: las operaciones críticas cuentan con Server Actions respaldados por un fallback transparente al SDK de cliente en el navegador. Esto garantiza disponibilidad total incluso si se despliega sin inyectar credenciales privadas en entornos serverless.

---

## 5. ESTRUCTURA DE LA BASE DE DATOS FIRESTORE

### Colección `Users`
```typescript
interface UserProfile {
  id: string;                         // UID de Firebase Auth
  role: "ADMIN" | "CREATIVO" | "EVALUADOR";
  email: string;
  nombre: string;
  createdAt: Timestamp;
  evaluator_level?: 1 | 2 | 3 | 4 | 5; // Nivel profesional base
  nivel_confianza?: number;           // NC_j: Peso ponderado calculado (0.1 a 5.0)
  grado_acuerdo?: number;             // A_i: Discrepancia absoluta media
  sesgo?: number;                     // Sesgo_i: Desviación con signo
  desviacion_estandar_sesgo?: number; // SD_i: Inconsistencia
}
```

### Colección `Products`
```typescript
interface Product {
  id: string;
  creador_id: string;
  titulo: string;
  descripcion: string;
  url_multimedia: string;             // Storage URL o DataURL
  oculto: boolean;                    // Borrado lógico
  puntuaciones_globales?: {
    novedad: number;                  // Nota consolidada CPSS (1 a 5)
    resolucion: number;
    estilo: number;
  };
  createdAt: Timestamp;
}
```

### Colección `Facets`
```typescript
interface Facet {
  id: string;
  nombre: string;                     // Ej: "Originalidad Estética", "Utilidad Práctica"
  dimension: "Novedad" | "Resolucion" | "Estilo";
  descripcion: string;
  coeficiente_relevancia: number;     // 1.0 por defecto
  createdAt: Timestamp;
}
```

### Colección `Evaluations`
```typescript
interface Evaluation {
  id: string;
  estudio_id: string;                 // "GLOBAL_SYSTEM"
  producto_id: string;
  evaluador_id: string;
  faceta_id: string;
  puntuacion: number;                 // Escala Likert de 1 a 5
  createdAt: Timestamp;
}
```

---

## 6. GUÍA DE USO RÁPIDO PARA EL USUARIO

1. **Acceso Inicial:**
   - Entra en [creativeup.vercel.app](https://creativeup.vercel.app/).
   - Pulsa en **Acceder** e inicia sesión con Google o Email/Contraseña. Si el correo coincide con `NEXT_PUBLIC_SUPER_ADMIN_EMAIL`, el sistema te reconocerá automáticamente como **Super Admin**.
2. **Probar el Rol de Creador:**
   - Pulsa en **Portal del Creador (Productos)**.
   - Haz clic en **"Someter Producto"**.
   - Puedes elegir un prototipo de prueba o rellenar uno nuevo, subiendo una imagen desde tu escritorio.
   - Observa cómo se genera y actualiza la Escarapela CPSS.
3. **Probar el Rol de Evaluador:**
   - Ve al **Panel del Evaluador (Test CPSS)**.
   - Vota varias tarjetas del mazo puntuando del 1 al 5 según tu criterio sobre el invento presentado.
4. **Probar la Recalibración:**
   - Entra al **Panel Admin**.
   - Haz clic en **"Recalibrar Consenso (CPSS)"** y observa cómo el sistema recalcula en vivo el sesgo, acuerdo y peso calibrado de todos los evaluadores en la tabla.

---

## 7. CONCLUSIÓN

**CreativeUP** traslada con rigor científico y elegancia tecnológica la tesis doctoral de Carlos Guillem a la web moderna. Elimina la aleatoriedad y los sesgos en la medición del talento, ofreciendo a organizaciones, universidades y comunidades creativas una herramienta de evaluación objetiva, calibrada y transparente.
