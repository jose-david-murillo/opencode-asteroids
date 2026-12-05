# AGENTS.md

Clon de Asteroids en canvas 2D puro. Sin dependencias, bundler, build, lint ni tests.

## Correr / verificar

- Abre `index.html` en el navegador o `npx serve .` (`http://localhost:3000`) y recarga tras cada cambio.
- No hay suite de tests: verifica jugando y revisando la consola del navegador.

## Estructura

- `game.js` — todo el juego: clases `Bullet`, `Asteroid`, `ShootingStar`, `Ship`, `Particle`, `PowerUp`, estado global, `update(dt)` / `draw()`, loop con `requestAnimationFrame`.
- `index.html` — canvas `800x600` y estilos. Dimensiones y constantes `W`/`H` en `game.js` deben coincidir con los atributos del `<canvas>`.
- `README.md` — descripción, controles, puntuación y features; debe mantenerse sincronizado con `game.js`.

## Quirks que importan

- Espacio toroidal a medias: posiciones se envuelven con `wrap()`, pero `dist()` es euclidiana, así que **no hay colisiones a través de los bordes**.
- Input por `e.code` (`'Space'`, `'ArrowLeft'`, etc.). `pressed(code)` consume el flag de `justPressed`: llámalo una sola vez por frame.
- `dt` está limitado a `0.05` s.
- Estados: `'playing' | 'dead' | 'gameover'`; en `gameover` se reinicia con Espacio. El nivel avanza cuando `asteroids.length === 0`.
- Nave `dead` deja de actualizarse; durante la muerte siguen moviéndose asteroides y partículas.
- Para añadir una entidad: implementa `update(dt)`/`draw()`, métela en los arrays y en `update`/`draw` respetando el orden de dibujo (partículas → asteroides → estrellas → power-ups → balas → nave → HUD).
- `PowerUp` tiene tipo (`'speed'` | `'triple'` | `'shield'`); el color/icono salen del tipo y la recogida se resuelve en un solo punto de `update`.
- Escudo: `ship.shieldCharges` (máx. `SHIELD_CHARGES`). Absorber un impacto destruye la amenaza y da 0.5 s de invencibilidad para que los fragmentos no gasten otra carga. `Ship.reset()` lo deja a 0.
- Triple disparo: `ship.tripleShot > 0` hace que `tryShoot()` lance `TRIPLE_SHOT_ANGLES` balas en abanico.
- Skins: `SKINS` define color, forma y llama; `currentSkinIndex` se persiste en `localStorage` y se cambia con `S` (`cycleSkin()`). `drawShipShape()` se reutiliza en la nave y en los iconos de vida.
- UI y textos en español; nombres de variables, clases y funciones en inglés.

## Fuente de verdad

- `game.js` es la fuente de verdad: `README.md` y este archivo deben reflejar lo que hace el código, sin documentar features inexistentes.
