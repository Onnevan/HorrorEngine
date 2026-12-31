# HorrorEngine y Blender · Guía de sustitución

Desde Studio 0.65.83. El intercambio se hace mediante archivos GLB. Cada envío representa una pieza. El objeto del nivel conserva su posición, giro, identificador y función en el juego.

## Instalación del Bridge 0.3.0

Descarga [horrorengine_bridge_0.3.0.zip](https://onnevan.github.io/HorrorEngine/horrorengine_bridge_0.3.0.zip). En Blender 4.2 o posterior abre Preferencias → Complementos → Instalar desde disco, selecciona el ZIP sin descomprimir y comprueba que el panel muestre 0.3.0. Si Blender mantiene el módulo anterior cargado, reinicia la aplicación.

## 1. Montar y probar el nivel

- Trabaja con bloques, mesas, sillas, armarios, camas, escaleras, rampas, paredes, suelos y techos. Define antes las medidas, plantas, peldaños, vanos y colisiones.
- Prueba el recorrido, las puertas y la lógica. Guarda una copia del proyecto antes de una actualización global.
- Si vas a repetir una pieza, distingue los clones vinculados de las copias independientes. La sustitución local avisa cuando también cambiará los clones vinculados.

## 2. Enviar una pieza

Selecciona un objeto y abre **Blender · GLB** en el inspector. Pulsa **Exportar referencia 3D**. El nombre incluye parte del identificador para reconocer la pieza.

La referencia de una pieza generada contiene su geometría local en metros, las UV disponibles y un material neutro. Las paredes respetan los vanos y los forjados mantienen los recortes de las escaleras. Las hojas de las puertas y las ventanas siguen siendo entidades independientes. No se incluyen luces, scripts, colisiones, texturas del motor ni objetos hijos del nivel.

Si ya hay un modelo externo, **Descargar GLB actual** recupera su archivo original, antes de los ajustes visuales del editor. **Descargar base sin sustituir** recupera la referencia de la pieza generada sin quitar su modelo.

## 3. Editar en Blender

1. Usa una escena vacía, unidades métricas y escala de unidad 1. En la vista 3D abre la barra lateral con N y el panel HorrorEngine. Pulsa **Importar desde HorrorEngine**.
2. Comprueba el ID de la colección **HE REF** y pulsa **Crear copia editable**. La referencia quedará oculta y la copia en **HE EDIT**. También puedes construir una malla nueva fuera de HE REF. El selector Referencia controla el vínculo al exportar. No mezcles piezas de distintas referencias. Modela sobre la referencia en su posición de importación. Conserva el origen de la escena y la orientación. En una escalera, deja el arranque y el desembarco donde estaban. Si la malla tiene un modificador, verifica el resultado evaluado.
3. Para materiales procedurales, hornea color, normal y rugosidad en imágenes y conéctalas al Principled BSDF. Las normales y la rugosidad usan datos sin color. Comprueba las UV.
4. Si has construido un modelo nuevo encima de la referencia, excluye la referencia de la selección. Selecciona solo las piezas finales y el rig si corresponde. Usa **Exportar / actualizar GLB**. Guarda una versión nueva para poder volver atrás. El complemento excluye HE REF, conserva las coordenadas del archivo e inserta el ID en los metadatos. La revisión de materiales detecta imágenes ausentes, falta de UV y posibles nodos sin hornear. Puedes desmarcar la comprobación estricta si has revisado los avisos. No se hornean texturas automáticamente.

## 4. Devolver y revisar

Abre la escena original y elige **Actualizar por ID · Blender** en la biblioteca de modelos. Elige el GLB devuelto. Se localiza y selecciona la pieza aunque tuvieras otra seleccionada. No se acepta un ID ausente, ambiguo o de otro tipo. Si el archivo incluye ID de escena, debe coincidir. Los clones vinculados piden confirmación. Para archivos antiguos sin vínculo usa el método manual.

**Método manual.** Selecciona la misma entidad en el editor. **Sustituir desde GLB…** actualiza esa pieza y sus clones vinculados. La primera sustitución directa usa **Origen de Blender · 1:1**. Las revisiones siguientes mantienen el encaje y la rotación visual. Si utilizas un modelo de biblioteca con otro origen, prueba **Proporcional** o **Ajuste exacto**. Este último puede deformar el modelo.

- **Origen de Blender · 1:1** mantiene las coordenadas del archivo. Cambiar las dimensiones lógicas después no redimensiona automáticamente el GLB en este modo.
- **Restaurar visual original** recupera la pieza generada y sus controles. Para un GLB independiente, utiliza Deshacer o vuelve a asignar la versión anterior.
- **Actualizar en todo el proyecto…** muestra un resumen antes de aplicar cambios a las referencias del modelo en escenas, módulos y plantillas. Revisa los clips de animación. Deshacer solo cubre la escena activa.

## 5. Validar y guardar

Prueba el nivel desde ambos lados del elemento. Revisa el apoyo en el suelo, sombras, huecos, escala y colisiones. Las escaleras y rampas usan el recorrido definido en HorrorEngine. Cambiar solo el GLB no crea vanos, escalones transitables ni nuevos colliders. Si cambia la estructura, restaura la base, modifica sus parámetros y vuelve a exportarla.

El GLB se registra primero en la biblioteca local. Para abrirlo en otro equipo usa **Guardar proyecto en la nube** y espera la confirmación de GitHub + Drive.

## Alcance

Las puertas, ventanas, luces y personajes conservan sus mecanismos específicos de sustitución. Los terrenos, la vegetación generada, las simulaciones y los conjuntos de varias entidades quedan fuera de la exportación de referencia por pieza. El Bridge no sincroniza automáticamente una escena de Blender abierta.
