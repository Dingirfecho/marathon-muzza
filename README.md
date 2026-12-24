# Maratón de la Muzza

Un mapa isométrico de la avenida Corrientes, en Buenos Aires, para caminarla de punta a punta y planear una maratón de pizzerías. Va del Bajo a Chacarita, unos 8,5 km, y suma las pizzerías clásicas a las que se llega a pie desde la avenida.

## Verlo

No hay que compilar nada, pero la página usa módulos y necesita un servidor:

```
python3 -m http.server 8000
```

Después, abrir `http://localhost:8000/apps/web/`.

## Qué hace

- Se camina por la avenida y sus desvíos. La tira de abajo dice a cuántos kilómetros estás del Bajo y de Chacarita.
- Cada pizzería tiene su ficha, con dirección, año, distancias y enlace a Google Maps.
- "Armar maratón" ordena las paradas elegidas, calcula los kilómetros reales por la calle y arma un enlace para compartir.
- Fede, de AI-Q.FIT, recibe a quien entra y cuenta por qué existe el mapa.
- Cada persona arma su personaje, que se guarda en el navegador.
- Las maratones se guardan con nombre y se exportan como imagen, recorrido GPX o copia de seguridad.
- Suenan un tango, una milonga y un vals originales, sintetizados en el navegador.
- "Anotarme en la maratón" pide nombre y mail y los guarda en una planilla de Fede a través de su n8n, sin salir de la app.
- "Cerca mío" pide la ubicación, lista las pizzerías del mapa a 1 km o menos caminando y pinta las calles que se alcanzan. La ubicación no sale del navegador.
- Está en español, inglés, portugués, francés, griego e hindi.

## Qué hay en cada archivo

En `apps/web/`:

- `js/city.js`: manzanas, edificios, árboles, Obelisco y pizzerías en 3D. Se arman por partes, a medida que hacen falta.
- `js/graph.js`: la red de calles, las distancias a pie y el mejor orden de las paradas.
- `js/main.js`: cámara, luz, personaje, tránsito, carteles y controles.
- `js/windows.js`: armado de la maratón, lista de pizzerías, idioma y créditos.
- `js/guide.js`: el aspecto de Fede, su mail, la dirección que recibe las inscripciones y el enlace de WhatsApp.
- `js/near.js`: la ubicación de la persona y lo que alcanza a caminar.
- `js/creator.js` y `studio.js`: el creador de personaje y sus retratos.
- `js/keep.js`: la imagen, el GPX y la copia de seguridad.
- `js/audio.js` e `instruments.js`: la música y los instrumentos.
- `js/textures.js`: texturas dibujadas por código, no hay imágenes.
- `js/people.js`, `beings.js`, `wardrobe.js` y `clay.js`: los personajes, tomados del proyecto Shambhala.
- `js/i18n/`: los textos. `node scripts/check-i18n.mjs` avisa si falta algo en algún idioma.
- `data/map.json`: el plano, generado por el script de abajo.

## Cambiar las pizzerías

Están en `scripts/places.json`, con dirección, año y coordenadas. Después de editarlas hay que rehacer el plano y agregar el texto de la pizzería en cada idioma:

```
pip install pyarrow shapely
python3 scripts/build_map.py /tmp/overture
```

La primera vez baja los datos de la zona desde Overture Maps.

## Fuentes

- Calles, edificios y parques: [Overture Maps](https://overturemaps.org), versión 2026-12-16, con datos de © OpenStreetMap contributors (ODbL), Google Open Buildings y Microsoft.
- Direcciones y años: notas de [Canal 26](https://www.canal26.com/turismo/2026/09/13/el-paraiso-de-la-pizza-en-buenos-aires-de-guerrin-a-el-imperio-la-irresistible-ruta-por-corrientes-con-precios-actualizados/), [iProfesional](https://www.iprofesional.com/recreo/455688-cuales-son-las-diez-nuevas-pizzerias-emblematicas-de-buenos-aires), [El Cronista](https://www.cronista.com/clase/gourmet/las-2-pizzerias-historicas-de-chacarita-que-abrieron-hace-casi-70-anos-y-preparan-las-mejores-pizzas-de-molde-de-caba) e [Infogastronómica](https://www.infogastronomica.com.ar/las-29-mejores-pizzerias-de-buenos-aires/), revisadas en diciembre de 2026.
- Las alturas, las fachadas y los lotes sin datos son ilustrativos.
- three.js (MIT), Alegreya y Tiro Devanagari Hindi (OFL).

## Apps de iPhone y Android

En preparación para App Store y Google Play. Cómo se arman y se publican: [`apps/app/README.md`](apps/app/README.md). Textos de las tiendas: [`apps/app/store/fichas.md`](apps/app/store/fichas.md).
