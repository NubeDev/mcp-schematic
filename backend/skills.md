# BMS Diagram Skills

## Skill: Create a Standard BMS Network Diagram
**Trigger**: User asks to create a BMS diagram, network layout, or building automation schematic.
1. Call `create_diagram` with a descriptive name.
2. Add a BMS Server (panel) node at the top (~y=60).
3. Add L2 switches below (~y=220) connected via ethernet.
4. Add DDC controllers (~y=380) connected via bacnet-ip.
5. Add field devices (AHU, VAV, chiller, sensors, actuators) at ~y=550 connected via bacnet-mstp or modbus.
6. Add zone lines between tiers to label floors/levels.

## Skill: Add a Floor / Level of Equipment
**Trigger**: User asks to add a floor, level, or section of devices.
1. Call `get_diagram` to see existing layout and find the lowest occupied Y.
2. Add a horizontal zone line at an appropriate Y to label the new floor.
3. Add controllers and field devices below the zone line.
4. Cable them to an existing switch or add a new switch if needed.

## Skill: Duplicate and Modify a Diagram
**Trigger**: User asks to copy or clone a diagram and make changes.
1. Call `list_diagrams` to find the source diagram.
2. Call `duplicate_diagram` with the source ID and a new name.
3. Apply the requested modifications to the new copy.

## Skill: Bulk Add IO16 Modules
**Trigger**: User asks to add multiple IO16 modules or a grid of IO modules.
1. Calculate grid positions: IO16 nodes are 220×320 with terminal blocks adding ~40px top/bottom.
2. Use X spacing of ~300px (220 + 80 gap) and Y spacing of ~500px (400 + 100 gap).
3. Add each IO16 with appropriate ports and labels.
4. Cable them to the parent controller(s).

## Skill: Reorganize / Re-layout a Diagram
**Trigger**: User asks to clean up, reorganize, or re-layout nodes.
1. Call `get_diagram` to get all nodes and cables.
2. Group nodes by type and hierarchy level.
3. Use `move_node` to reposition each node following the layout guidelines.
4. Add or update zone lines to reflect the new organization.

## Skill: Connect Equipment
**Trigger**: User asks to connect, cable, or wire nodes together.
1. Call `list_nodes` to find the node IDs and their ports.
2. Verify both endpoints have compatible ports (check side and protocol).
3. Call `add_cable` with the correct nodeId/portId pairs and protocol.

## Skill: Audit / Inspect a Diagram
**Trigger**: User asks to check, audit, or describe what's in a diagram.
1. Call `get_diagram` to retrieve the full state.
2. Summarize: count of nodes by type, cables by protocol, zone lines.
3. Identify any disconnected nodes (nodes with no cables).
4. Report any potential issues (overlapping nodes, missing labels).

## Skill: Export-Ready Cleanup
**Trigger**: User asks to prepare a diagram for export or PDF.
1. Ensure all nodes have labels and tags.
2. Verify zone lines are properly positioned between tiers.
3. Check that no nodes overlap.
4. Suggest moving any off-screen nodes into view.
