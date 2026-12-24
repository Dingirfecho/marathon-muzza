"""Builds apps/web/data/map.json from Overture Maps (streets, buildings, parks) and places.json.

    pip install pyarrow shapely
    python3 scripts/build_map.py <folder for downloads>

One unit is 6 m. x grows to the east and z to the south; stored as integers, in tenths of a unit.
"""
import collections, heapq, json, math, os, random, sys
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
import shapely
import shapely.affinity
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import substring

RELEASE = "overturemaps-us-west-2/release/2026-12-16.0"
BOX = (-58.475, -34.625, -58.360, -34.575)
HERE = os.path.dirname(os.path.abspath(__file__))
UNIT = 6.0
LON0, LAT0 = -58.41, -34.6
KY = 111320.0
KX = KY * math.cos(math.radians(LAT0))
# Half the distance between façades, by kind of street, in metres.
HALF = dict(primary=13, secondary=12, tertiary=9, residential=8, living_street=7, pedestrian=7, unclassified=8, unknown=7, trunk=13)
LEVELS = 3.0  # metres per floor


def table(folder, theme, kind):
    path = os.path.join(folder, f"{kind}.parquet")
    if not os.path.exists(path):
        f = ds.field("bbox", "xmin"), ds.field("bbox", "xmax"), ds.field("bbox", "ymin"), ds.field("bbox", "ymax")
        inside = (f[0] < BOX[2]) & (f[1] > BOX[0]) & (f[2] < BOX[3]) & (f[3] > BOX[1])
        s3 = fs.S3FileSystem(anonymous=True, region="us-west-2")
        pq.write_table(ds.dataset(f"{RELEASE}/theme={theme}/type={kind}/", filesystem=s3).to_table(filter=inside), path)
    return pq.read_table(path)


def metres(g):
    return shapely.transform(shapely.from_wkb(g), lambda a: (a - [LON0, LAT0]) * [KX, KY])


def at(p):
    return ((p["lon"] - LON0) * KX, (p["lat"] - LAT0) * KY)


def q(pt):
    return [round(pt[0] / UNIT * 10), round(-pt[1] / UNIT * 10)]


def flat(line):
    out = []
    for pt in line:
        a = q(pt)
        if out[-2:] != a:
            out += a
    return out


def polygons(g):
    if g.is_empty:
        return []
    return [p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.geom_type == "Polygon" and p.area > 1]


def main(folder):
    data = json.load(open(os.path.join(HERE, "places.json"), encoding="utf-8"))

    # --- the street network --------------------------------------------------
    edges, pos, names = [], {}, collections.defaultdict(set)
    for s in table(folder, "transportation", "segment").select(["names", "class", "subtype", "connectors", "geometry"]).to_pylist():
        if s["subtype"] != "road" or s["class"] not in HALF:
            continue
        g, name = metres(s["geometry"]), (s["names"] or {}).get("primary") or ""
        cs = sorted(s["connectors"], key=lambda c: c["at"])
        for a, b in zip(cs, cs[1:]):
            part = substring(g, a["at"], b["at"], normalized=True)
            if part.length > 0:
                edges.append([a["connector_id"], b["connector_id"], part, name, s["class"]])
        for c in cs:
            p = g.interpolate(c["at"], normalized=True)
            pos[c["connector_id"]] = (p.x, p.y)
            names[c["connector_id"]].add(name)

    def split(point, street, node):
        """Puts a new node on the nearest edge of a street."""
        options = [i for i, e in enumerate(edges) if e[3] == street] if street else range(len(edges))
        i = min(options, key=lambda k: edges[k][2].distance(point))
        a, b, line, name, kind = edges[i]
        d = min(max(line.project(point), 0.5), line.length - 0.5)
        p = line.interpolate(d)
        pos[node] = (p.x, p.y)
        names[node].add(name)
        edges[i] = [a, node, substring(line, 0, d), name, kind]
        edges.append([node, b, substring(line, d, line.length), name, kind])

    streets = {e[3] for e in edges}
    for p in data["pizzerias"]:
        words = p["address"].rsplit(" ", 1)[0].replace("Av. ", "")
        fits = [s for s in streets if s.endswith(words)]
        assert fits, p["address"]
        best = min(fits, key=lambda s: min(e[2].distance(Point(at(p))) for e in edges if e[3] == s))
        split(Point(at(p)), best, f"p:{p['id']}")

    links = collections.defaultdict(list)
    for i, (a, b, line, *_ ) in enumerate(edges):
        links[a].append((b, line.length, i))
        links[b].append((a, line.length, i))

    def walk(start):
        best, prev, queue = {start: 0}, {}, [(0, start)]
        while queue:
            d, u = heapq.heappop(queue)
            if d > best[u]:
                continue
            for v, l, i in links[u]:
                if d + l < best.get(v, 1e12):
                    best[v], prev[v] = d + l, (u, i)
                    heapq.heappush(queue, (d + l, v))
        return best, prev

    def crossing(street, on="Avenida Corrientes"):
        hits = [n for n in names if street in names[n] and on in names[n]]
        return hits

    ends = {k: crossing(v[0])[0] for k, v in data["ends"].items()}
    best, prev = walk(ends["bajo"])
    axis, n = [], ends["chacarita"]
    while n != ends["bajo"]:
        u, i = prev[n]
        c = list(edges[i][2].coords)
        axis += c if edges[i][0] == n else c[::-1]
        n = u
    axis = LineString(axis[::-1])
    print("Corrientes, from Alem to Lacroze:", round(best[ends["chacarita"]]), "m")

    # --- the piece of city to show: the avenue and the ways to every pizzeria --
    stops = [f"p:{p['id']}" for p in data["pizzerias"]]
    region = [axis.buffer(150), *(Point(pos[s]).buffer(95) for s in stops)]
    for p in data["landmarks"]:
        region.append(Point(at(p)).buffer(150 if p["id"] != "centenario" else 330))
    on_axis = {n for n in pos if axis.distance(Point(pos[n])) < 3}
    for s in stops:
        far, back = walk(s)
        goals = [min(on_axis, key=lambda n: far.get(n, 1e12))] + [t for t in stops if t != s and far.get(t, 1e12) < 2700]
        for n in goals:
            while n != s:
                u, i = back[n]
                region.append(edges[i][2].buffer(62))
                n = u
    region = shapely.union_all(region).buffer(25).buffer(-25)
    region = max(polygons(region), key=lambda p: p.area)
    region = Polygon(region.exterior, [h for h in region.interiors if Polygon(h).area > 30000]).simplify(6)

    kept = [e for e in edges if region.buffer(3).contains(e[2])]
    # Only what can be reached on foot from the avenue.
    near = collections.defaultdict(list)
    for e in kept:
        near[e[0]].append(e[1]); near[e[1]].append(e[0])
    seen, todo = {ends["bajo"]}, [ends["bajo"]]
    while todo:
        for v in near[todo.pop()]:
            if v not in seen:
                seen.add(v); todo.append(v)
    kept = [e for e in kept if e[0] in seen]
    index = {n: i for i, n in enumerate(sorted({n for e in kept for n in e[:2]}))}
    street_names = sorted({e[3] for e in kept})

    # --- blocks, parks and buildings ----------------------------------------
    roads = shapely.union_all([e[2].buffer(HALF[e[4]] - 3.2, cap_style="round") for e in edges if e[2].distance(region) < 40])
    land = region.difference(roads)
    green = []
    for s in table(folder, "base", "land_use").select(["class", "geometry"]).to_pylist():
        if s["class"] in ("park", "garden", "cemetery", "playground", "dog_park", "grass", "plaza"):
            g = metres(s["geometry"])
            if g.geom_type in ("Polygon", "MultiPolygon") and g.intersects(region):
                green.append(g.buffer(0))
    parks = shapely.union_all(green)
    grass = [p.simplify(0.8) for p in polygons(land.intersection(parks)) if p.area > 120]
    blocks = [p.simplify(0.8) for p in polygons(land.difference(parks)) if p.area > 60]

    obelisk = next(at(p) for p in data["landmarks"] if p["id"] == "obelisco")
    solid = land.buffer(-2.6)
    shapely.prepare(solid)
    corners = [Point(pos[s]) for s in stops]
    rand = random.Random(7)
    buildings = []
    cols = table(folder, "buildings", "building").select(["names", "height", "num_floors", "geometry"]).to_pylist()
    for b in cols:
        g = metres(b["geometry"])
        if not g.intersects(region) or g.distance(Point(obelisk)) < 25:
            continue
        for p in polygons(g.intersection(solid)):
            p = p.simplify(1.3)
            if p.area < 22 or p.geom_type != "Polygon":
                continue
            c = p.representative_point()
            d, east = axis.distance(c), c.x
            low, high = (6, 13) if east > 2900 else (5, 11) if east > 1500 else (3, 9) if east > -300 else (2, 8)
            if d > 60:
                low, high = (4, 10) if east > 1500 else (1, 6)
            floors = b["num_floors"] or (b["height"] / LEVELS if b["height"] else None)
            if not floors:
                floors = rand.triangular(low, high, low + (high - low) * 0.35)
                if p.area < 60:
                    floors = min(floors, 2)
            if parks.contains(c):
                floors = min(floors, 2)
            floors = max(1, min(floors, 24))
            # Tall towers are lowered a little so that they do not hide the streets.
            tall = floors if floors < 9 else 9 + (floors - 9) * 0.6
            buildings.append((p, round(tall * LEVELS / UNIT * 10)))

    # The footprints have gaps where the source saw nothing. Inside a block those are filled with ordinary lots.
    taken = shapely.union_all([p for p, _ in buildings]).buffer(1.5)
    shapely.prepare(taken)
    for block in blocks:
        lot = block.buffer(-2.6)
        if lot.area < 900 or lot.distance(Point(obelisk)) < 60:
            continue
        c = list(lot.minimum_rotated_rectangle.exterior.coords)
        angle = math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0])
        cos, sin = math.cos(angle), math.sin(angle)
        x0, y0, x1, y1 = shapely.affinity.rotate(lot, -angle, origin=(0, 0), use_radians=True).bounds
        free = lot.difference(taken)
        shapely.prepare(free)
        for i in range(int((x1 - x0) / 11) + 1):
            for j in range(int((y1 - y0) / 13) + 1):
                u, v = x0 + i * 11, y0 + j * 13
                cell = Polygon([(a * cos - b * sin, a * sin + b * cos) for a, b in ((u, v), (u + 10.6, v), (u + 10.6, v + 12.6), (u, v + 12.6))])
                part = max(polygons(cell.intersection(free)), key=lambda p: p.area, default=None) if free.intersects(cell) else None
                if part is None or part.area < 60:
                    continue
                part = part.simplify(1)
                top = 9 if part.centroid.x > 1500 else 6
                buildings.append((part, round(rand.triangular(1, top, 2) * LEVELS / UNIT * 10)))

    kerb = shapely.union_all([b.exterior for b in blocks])
    shapely.prepare(kerb)
    final = []
    for p, h in buildings:
        ring = list(p.exterior.coords)[:-1]
        points = [q(c) for c in ring]
        keep = [i for i in range(len(points)) if points[i] != points[i - 1]]
        ring, points = [ring[i] for i in keep], [points[i] for i in keep]
        if len(ring) < 3 or len(ring) > 30:
            if len(ring) < 3:
                continue
            points = [q(c) for c in list(p.convex_hull.exterior.coords)[:-1]][:30]
            ring = [(x / 10 * UNIT, -y / 10 * UNIT) for x, y in points]
        # One bit per wall that looks at a street.
        front = 0
        for i, a in enumerate(ring):
            b = ring[(i + 1) % len(ring)]
            if math.dist(a, b) > 2.5 and kerb.distance(Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) < 6.5:
                front |= 1 << i
        final += [[v for pt in points for v in pt], max(5, h), front]
    print("buildings", len(final) // 3, "blocks", len(blocks), "parks", len(grass), "edges", len(kept))

    # --- things to visit -----------------------------------------------------
    pizzerias = []
    for p in data["pizzerias"]:
        door = Point(at(p)); node = f"p:{p['id']}"; s = Point(pos[node])
        kind = next(e for e in kept if node in e[:2])
        dx, dy = door.x - s.x, door.y - s.y
        # Square to the street, on the side where the door is.
        c = list(kind[2].coords); a, b = (c[0], c[1]) if kind[0] == node else (c[-1], c[-2])
        l = math.dist(a, b); nx, ny = -(b[1] - a[1]) / l, (b[0] - a[0]) / l
        if nx * dx + ny * dy < 0:
            nx, ny = -nx, -ny
        # On Corrientes even numbers are on the south side and odd numbers on the north side.
        if kind[3] == "Avenida Corrientes" and (ny < 0) != (int(p["address"].split()[-1]) % 2 == 0):
            nx, ny = -nx, -ny
        w = HALF[kind[4]] + 1
        pizzerias.append({**{k: p[k] for k in ("id", "name", "address", "year")}, "emblem": p.get("emblem", False),
                          "ll": [p["lat"], p["lon"]], "node": index[node], "at": q((s.x + nx * w, s.y + ny * w)), "out": [round(-nx, 3), round(ny, 3)]})
    out = {
        "unit": UNIT,
        # buildings: outline, height, walls that look at a street (one bit each)
        "region": [flat(region.exterior.coords[:-1]), *(flat(h.coords[:-1]) for h in region.interiors)],
        "blocks": [[flat(p.exterior.coords[:-1]), *(flat(h.coords[:-1]) for h in p.interiors)] for p in blocks],
        "parks": [[flat(p.exterior.coords[:-1]), *(flat(h.coords[:-1]) for h in p.interiors)] for p in grass],
        "buildings": final,
        "axis": flat(axis.simplify(0.5).coords),
        "nodes": [v for n in index for v in q(pos[n])],
        "streets": street_names,
        # from, to, street, half width in decimetres, length in decimetres, points in between
        "edges": [[index[e[0]], index[e[1]], street_names.index(e[3]), HALF[e[4]] * 10, round(e[2].length * 10), flat(e[2].simplify(0.5).coords)[2:-2]] for e in kept],
        "ends": {k: index[n] for k, n in ends.items()},
        "pizzerias": pizzerias,
        "landmarks": [{"id": p["id"], "name": p["name"], "at": q(at(p))} for p in data["landmarks"]],
        "stations": [],
    }
    for name, street in data["stations"]:
        hits = crossing(street) or [min((n for n in names if "Avenida Corrientes" in names[n]), key=lambda n: min(e[2].distance(Point(pos[n])) for e in edges if e[3] == street))]
        x, y = pos[hits[0]]
        out["stations"].append({"name": name, "at": q((x, y)), "node": index[hits[0]]})
    path = os.path.join(HERE, "..", "apps", "web", "data", "map.json")
    json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(os.path.getsize(path) // 1024, "KB")
    full = walk(ends["bajo"])[0]
    print({p["id"]: round(full[f"p:{p['id']}"]) for p in data["pizzerias"]})


if __name__ == "__main__":
    main(sys.argv[1])
