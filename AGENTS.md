# AGENTS.md

Clon de Asteroids en canvas 2D puro. Sin dependencias, bundler, build, lint ni tests.

## Correr / verificar

- Abre `index.html` en el navegador o `npx serve .` (`http://localhost:3000`) y recarga tras cada cambio.
- No hay suite de tests: verifica jugando y revisando la consola del navegador.

## Estructura

- `game.js` — todo el juego: clases `Bullet`, `Asteroid`, `Ship`, `Particle`, estado global, `update(dt)` / `draw()`, loop con `requestAnimationFrame`.
- `index.html` — canvas `800x600` y estilos. Dimensiones y constantes `W`/`H` en `game.js` deben coincidir con los atributos del `<canvas>`.
- `README.md` — controles y puntuación; está desactualizado (ver abajo).

## Quirks que importan

- Espacio toroidal a medias: posiciones se envuelven con `wrap()`, pero `dist()` es euclidiana, así que **no hay colisiones a través de los bordes**.
- Input por `e.code` (`'Space'`, `'ArrowLeft'`, etc.). `pressed(code)` consume el flag de `justPressed`: llámalo una sola vez por frame.
- `dt` está limitado a `0.05` s.
- Estados: `'playing' | 'dead' | 'gameover'`; en `gameover` se reinicia con Espacio. El nivel avanza cuando `asteroids.length === 0`.
- Nave `dead` deja de actualizarse; durante la muerte siguen moviéndose asteroides y partículas.
- Para añadir una entidad: implementa `update(dt)`/`draw()`, métela en los arrays y en `update`/`draw` respetando el orden de dibujo (partículas → asteroides → balas → nave → HUD).
- UI y textos en español; nombres de variables, clases y funciones en inglés.

## Fuente de verdad

- `README.md` promete power-ups y "estrella fugaz" que **no existen** en `game.js`. Confía en el código; no documentes features inexistentes.
