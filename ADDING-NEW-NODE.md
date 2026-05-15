# Adding a New Node Type

This guide walks through every file you need to touch when adding a new node type to the BMS Diagrams app.

---

## 1. Frontend Types — `src/types.ts`

Add your new type string to **all** of these:

| Export | What to add |
|---|---|
| `NodeType` (union) | `\| "my-node"` |
| `NODE_SIZES` | `"my-node": { w: 100, h: 120 }` |
| `NODE_KIND_TAG` | `"my-node": "MN"` — short prefix used for auto-generated tags |
| `NODE_TYPE_LABEL` | `"my-node": "My Node"` — human-readable name |
| `NODE_MONOGRAM` | `"my-node": "MN"` — displayed inside the node chip |
| `NODE_ACCENT` | `"my-node": "#0891b2"` — accent colour hex |

Because these are all `Record<NodeType, …>`, TypeScript will error if you miss one.

---

## 2. Node Component — `src/components/MyNode.tsx`

Create a new React component using `react-konva`. Copy an existing node (e.g. `WallSensorNode.tsx` or `WirelessSensorNode.tsx`) as a starting point. Your component must:

- Accept the standard `Props` interface (see any existing node for the shape).
- Render a `<Group>` with drag handling, selection halo, body, ports, and label.
- Use `STATUS_COLOR[node.status]` for the status LED.
- Render ports using the `portXY()` helper pattern.

Export a named function like `export function MyNode({ … }: Props)`.

---

## 3. Canvas Routing — `src/components/Canvas.tsx`

**Import** your component:

```ts
import { MyNode } from "./MyNode";
```

**Add it to the ternary chain** that picks which component to render (search for `NodeComponent`):

```ts
const NodeComponent = node.type === "my-node" ? MyNode : … : EquipmentNode;
```

---

## 4. Default Ports — `src/App.tsx`

Add an entry to `DEFAULT_PORTS` so the "add node" button works:

```ts
"my-node": [{ id: "comm", label: "Comm", side: "bottom", offset: 0.5, kind: "rs485" }],
```

If you skip this, clicking the add button will crash (`.map()` on `undefined`).

---

## 5. Equipment Panel — `src/components/panels/NodeList.tsx`

Three things:

1. **Import an icon** from `lucide-react` and add it to `TYPE_ICONS`:
   ```ts
   "my-node": SomeIcon,
   ```

2. **Add to the group order** array inside `group()` so existing nodes sort correctly.

3. **Add to the add-menu list** (the `as NodeType[]` array inside the JSX).

---

## 6. Backend Catalog — `backend/src/catalog.rs`

Add a `ComponentDef` entry to the `component_catalog()` function:

```rust
ComponentDef {
    node_type: "my-node", label: "My Node", monogram: "MN", accent: "#0891b2",
    width: 100, height: 120,
    default_ports: vec![
        DefaultPort { id: "comm", label: "Comm", side: "bottom", offset: 0.5, kind: "rs485" },
    ],
    supported_protocols: vec!["bacnet-ip", "modbus"],
},
```

This is used by the MCP tools and the API's catalog endpoint.

---

## Checklist

- [ ] `src/types.ts` — `NodeType`, `NODE_SIZES`, `NODE_KIND_TAG`, `NODE_TYPE_LABEL`, `NODE_MONOGRAM`, `NODE_ACCENT`
- [ ] `src/components/MyNode.tsx` — new component file
- [ ] `src/components/Canvas.tsx` — import + ternary routing
- [ ] `src/App.tsx` — `DEFAULT_PORTS` entry
- [ ] `src/components/panels/NodeList.tsx` — icon, group order, add menu
- [ ] `backend/src/catalog.rs` — `ComponentDef` entry
