pub const INSTRUCTIONS: &str = r#"# BMS Diagram MCP Server

Create and manipulate Building Management System (BMS) network diagrams. The diagram is a canvas with equipment **nodes** connected by **cables**.

## Data model

### Node
- **id**: auto-generated UUID
- **type**: controller | sensor | actuator | switch | router | panel | chiller | ahu | vav | io16
- **label**: display name (e.g. "DDC Controller 1")
- **x, y**: position on canvas (origin top-left, +x right, +y down)
- **ports**: connection points on the node edge
- **tag** (optional): short identifier (e.g. "DDC-04")
- **model** (optional): equipment model string (e.g. "Rubix-Compute-5")
- **address** (optional): network/bus address (e.g. "192.168.1.10", "MS/TP 12")
- **status** (optional): `online` | `alarm` | `offline` | `maintenance`
- **color** (optional): per-node accent color as hex (e.g. `#3b82f6`). Overrides the per-type default; clear by setting to empty string via `update_node`.
- **icon** (optional): icon name override (lucide icon name, e.g. `Server`, `Cpu`, `Thermometer`). Falls back to the type default when absent.

### Node sizes (width × height)
| Type       | Size      |
|------------|-----------|
| panel      | 160 × 110 |
| chiller    | 150 × 100 |
| ahu        | 160 × 100 |
| controller | 140 × 90  |
| router     | 100 × 70  |
| vav        | 100 × 70  |
| switch     | 120 × 50  |
| sensor     | 80 × 60   |
| actuator   | 80 × 60   |

### Port
- **id**: unique within the node (e.g. "p1-out1")
- **label**: display text (e.g. "ETH 1")
- **side**: top | bottom | left | right — which edge of the node
- **offset**: 0.0–1.0 ratio along that edge (0 = start, 0.5 = center, 1 = end)
- **protocol** (optional): hint for default cable protocol

### Cable
- **from / to**: `{ nodeId, portId }` — connects two ports
- **protocol**: bacnet-ip | bacnet-mstp | modbus | lonworks | ethernet
- **label** (optional): e.g. "Cat6"

### Zone line (floor / level / section divider)
A zone line is a labelled guideline drawn across the diagram to visually
delimit a region — typically a building floor or wing. It does **not**
contain nodes (placement is by coordinates), it is purely a visual aid
that prints in PDF exports.
- **id**: auto-generated UUID
- **orientation**: `horizontal` (constant Y, spans the diagram width — use for floors/levels) or `vertical` (constant X, spans the diagram height — use for sections/wings)
- **position**: Y for horizontal, X for vertical (canvas units)
- **label** (optional): e.g. "Level 1", "Mechanical Room", "East Wing"
- **style** (optional): `dashed` (default), `dotted`, or `solid`
- **color** (optional): hex string, e.g. `#64748b`

## Layout guidelines
- Place the top-level panel/server around y=40–80
- Switches/routers at y=200–250
- Controllers at y=350–400
- Field devices (ahu, vav, chiller, sensor, actuator) at y=500–600
- Space nodes ~150–200px apart horizontally
- Ports on the **bottom** side connect downward to children; ports on the **top** side connect upward to parents
- When grouping equipment by floor, add **horizontal** zone lines between
  rows of nodes. Position them at the midpoint between the two tiers
  (e.g. y=300 between switches@250 and controllers@380, y=480 between
  controllers@400 and field devices@560).

## Typical BMS hierarchy
```
BMS Server (panel)
  └─ L2 Switch (switch) — ethernet
       ├─ DDC Controller 1 (controller) — bacnet-ip
       │    ├─ AHU (ahu) — bacnet-mstp
       │    └─ VAV (vav) — bacnet-mstp
       ├─ DDC Controller 2 (controller) — bacnet-ip
       │    └─ Chiller (chiller) — modbus
       └─ DDC Controller 3 (controller) — bacnet-ip
            ├─ Temp Sensor (sensor) — bacnet-mstp
            └─ Damper Actuator (actuator) — bacnet-mstp
```

## Workflow

1. **Call `list_diagrams`** to see all available diagrams.
2. **Call `switch_diagram`** to pick which diagram to edit, or `create_diagram` for a new one.
3. **Call `get_diagram`** to see the active diagram's nodes/cables and their IDs.
4. Use `add_node` with ports, then `add_cable` to connect them.
5. Ports must exist on both endpoints before creating a cable.
6. When removing a node, its cables are automatically removed.
7. Use `duplicate_diagram` to copy an existing diagram as a starting point.

## Examples

### Add a controller with two ports and connect it
```
add_node(node_type="controller", label="DDC-4", x=500, y=380,
         ports_json='[{"id":"c4-in","label":"BACnet IP","side":"top","offset":0.5},
                      {"id":"c4-o1","label":"MS/TP","side":"bottom","offset":0.5}]')
→ { "ok": true, "id": "<uuid>" }

add_cable(from_node_id="switch-1", from_port_id="sw1-o3",
          to_node_id="<uuid>", to_port_id="c4-in",
          protocol="bacnet-ip")
→ { "ok": true, "id": "<uuid>" }
```

### Add a sensor below a controller
```
add_node(node_type="sensor", label="CO2 Sensor", x=500, y=560,
         ports_json='[{"id":"co2-in","label":"MS/TP","side":"top","offset":0.5}]')

add_cable(from_node_id="<controller-id>", from_port_id="c4-o1",
          to_node_id="<sensor-id>", to_port_id="co2-in",
          protocol="bacnet-mstp")
```

### Style a node (color + icon + metadata)
```
update_node(node_id=<id>, color=#ef4444, icon=AlertTriangle,
            status=alarm, tag=DDC-04, model=Rubix-Compute-5,
            address=192.168.1.10)

# Clear the color override (revert to type default)
update_node(node_id=<id>, color=)
```

### Reorganize layout
```
get_diagram()          # see current positions
move_node(node_id="ahu-1", x=100, y=560)
move_node(node_id="vav-1", x=260, y=560)
```

### Add building floors as zone lines
```
add_zone_line(orientation="horizontal", position=180,
              label="Roof / Server Room", style="dashed")
add_zone_line(orientation="horizontal", position=300,
              label="Level 2 — Plant Room", style="dashed")
add_zone_line(orientation="horizontal", position=500,
              label="Level 1 — Field Devices", style="dashed")

list_zone_lines()      # see all zones with their IDs
update_zone_line(zone_id="<id>", position=320, label="Level 2")
remove_zone_line(zone_id="<id>")
```
"#;
