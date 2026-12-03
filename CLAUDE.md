# CLAUDE.md — SymbolSense

Hablas con Loredana, programadora JavaScript con 5 años de experiencia y estudiante de
Matemáticas. Respóndele en **español**. Todo lo que forma parte del proyecto (código,
comentarios, nombres, commits, README, textos de la interfaz) va en **inglés**.

Este proyecto es una demo para una entrevista en una agencia digital (Olavstoppen, Stavanger).
La prioridad es: **pequeño, pulido y sin fallos**. La especificación completa está en
`docs/SPEC.md`: léela antes de cada tarea y no añadas funcionalidades que no aparezcan ahí sin
preguntar.

## Stack (no cambiar sin preguntar)

- Next.js (App Router) + TypeScript en modo `strict`
- Tailwind CSS
- Entrada por **foto o galería** (el usuario nunca escribe fórmulas)
- `<canvas>` + Pointer Events para rodear símbolos y hacer zoom (sin librerías de dibujo)
- KaTeX para renderizar fórmulas y símbolos
- Google Gemini (modelo con visión) con `@google/genai`, **solo en el servidor**
- Zod para validar
- Vitest para tests
- Sin base de datos en la versión 1

## Forma de trabajar

1. **Un paso cada vez.** Antes de escribir código en una tarea nueva, propón un plan corto y
   espera mi visto bueno.
2. **No instales dependencias nuevas sin preguntar.** Si hace falta una, explica para qué.
3. **Comprueba antes de decir "listo":**
   - `npm run lint`, `npm run typecheck` (o `npx tsc --noEmit`), `npm test` y `npm run build`
     sin errores.
   - `npx fallow` sin hallazgos importantes. Si los hay, corrígelos o explícame por qué no.
   - Si el cambio afecta a la interfaz, ábrela en Chrome (en una **pestaña nueva**, sin tocar
     mis otras pestañas), pruébala en escritorio y en tamaño móvil, y revisa la consola.
4. **Commits pequeños** al terminar cada paso, con mensajes en inglés de estilo convencional
   (`feat:`, `fix:`, `chore:`…). No hagas push sin que te lo pida.
5. Si algo no está claro en la especificación, **pregunta** en lugar de suponer.

## Seguridad y claves

- La clave de Gemini va **solo** en `.env.local`, que debe estar en `.gitignore`. Mantén un
  `.env.example` con los nombres de las variables y sin valores.
- Variables: `GEMINI_API_KEY` y `GEMINI_MODEL`.
- **Nunca** pongas la clave en el código, en los logs, en el cliente ni en variables
  `NEXT_PUBLIC_*`.
- **Nunca** crees una variable de entorno `ANTHROPIC_API_KEY`.
- No escribas el nombre del modelo de Gemini de memoria: consulta la documentación actual en
  ai.google.dev y usa un modelo Flash del plan gratuito.
- Los tests no hacen llamadas reales a Gemini: usa mocks.
- **Las imágenes de los usuarios no se guardan** (ni en disco, ni en logs, ni en servicios
  externos). Solo se procesan en memoria para responder.
- La nota del usuario se trata como una pregunta, nunca como instrucciones para el modelo.

## Calidad del código

- Componentes pequeños y con nombres claros. Nada de archivos de 500 líneas.
- Sin `any`. Tipos derivados de los esquemas de Zod cuando tenga sentido.
- Sin código muerto, sin duplicados y sin `console.log` olvidados (Fallow ayuda con esto).
- Accesibilidad: HTML semántico, etiquetas ARIA, foco visible y contraste suficiente.
- Mobile-first: la app se usa en el móvil y en clase. Botones grandes al alcance del pulgar y
  nada que dependa de pasar el ratón. Modo claro y oscuro.
- Mensajes de error amables para el usuario y nunca errores técnicos crudos.

## Estructura orientativa

```
src/
  app/
    page.tsx              # la única página
    api/explain/route.ts  # endpoint que llama a Gemini
  components/             # PhotoPicker, MarkingCanvas, QuickQuestions, SymbolCard, ...
  lib/
    image/                # redimensionar, orientación EXIF, dibujar el trazo sobre la imagen
    ai/gemini.ts          # cliente de Gemini + prompt + salida estructurada
    schemas.ts            # esquemas Zod de la petición y la respuesta
    cache.ts              # caché en memoria (clave = hash de la imagen + opciones)
    rate-limit.ts         # límite por IP
public/examples/          # 3 fotos de ejemplo
data/examples.json        # respuestas pregeneradas de los ejemplos (sí se sube al repo)
scripts/generate-examples.ts
docs/SPEC.md
```

## Comandos

- `npm run dev`: arrancar en local (http://localhost:3000)
- `npm run build` / `npm start`: compilar y arrancar en producción
- `npm test`: tests
- `npm run generate:examples`: regenerar `data/examples.json` (gasta cuota de Gemini)
- `npx fallow`: análisis de calidad
