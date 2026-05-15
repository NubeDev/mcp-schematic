import { useState, useEffect, useCallback, useRef } from "react";
import type { Diagram, DiagramMeta, BmsNode, Cable, ZoneLine } from "../types";

const API_BASE = "http://localhost:3020";

export function useDiagramApi(initialId?: string, pollInterval = 2000) {
  const [diagram, setDiagram] = useState<Diagram | null>(null);
  const [diagrams, setDiagrams] = useState<DiagramMeta[]>([]);
  const [connected, setConnected] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);
  // Incremented on every fetch; only the latest generation writes state.
  const fetchGenRef = useRef(0);
  // Captured once — never changes after mount.
  const initialIdRef = useRef(initialId);

  const fetchDiagram = useCallback(async () => {
    const gen = ++fetchGenRef.current;
    try {
      const res = await fetch(`${API_BASE}/api/diagram`);
      if (res.ok) {
        const data: Diagram = await res.json();
        if (gen === fetchGenRef.current) {
          setDiagram(data);
          setConnected(true);
        }
      }
    } catch {
      if (gen === fetchGenRef.current) setConnected(false);
    }
  }, []);

  const fetchDiagrams = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/diagrams`);
      if (res.ok) setDiagrams(await res.json());
    } catch { /* silent */ }
  }, []);

  const createDiagram = useCallback(async (name: string) => {
    const res = await fetch(`${API_BASE}/api/diagrams`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const meta: DiagramMeta = await res.json();
      await fetchDiagrams();
      await fetch(`${API_BASE}/api/active`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: meta.id }),
      });
      const diagramRes = await fetch(`${API_BASE}/api/diagram`);
      if (diagramRes.ok) {
        const data: Diagram = await diagramRes.json();
        // Bump after we have the result so concurrent in-flight polls are discarded.
        fetchGenRef.current++;
        setDiagram(data);
        setConnected(true);
      }
      return meta;
    }
    return null;
  }, [fetchDiagrams]);

  const switchDiagram = useCallback(async (id: string) => {
    await fetch(`${API_BASE}/api/active`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const res = await fetch(`${API_BASE}/api/diagram`);
    if (res.ok) {
      const data: Diagram = await res.json();
      // Bump after we have the result so concurrent in-flight polls are discarded.
      fetchGenRef.current++;
      setDiagram(data);
      setConnected(true);
    }
  }, []);

  const deleteDiagram = useCallback(async (id: string) => {
    await fetch(`${API_BASE}/api/diagrams/${encodeURIComponent(id)}`, { method: "DELETE" });
    await fetchDiagrams();
    await fetchDiagram();
  }, [fetchDiagram, fetchDiagrams]);

  const renameDiagram = useCallback(async (id: string, name: string) => {
    // Fetch current diagram state first, then PUT back with updated name
    const res = await fetch(`${API_BASE}/api/diagrams/${encodeURIComponent(id)}`);
    if (!res.ok) return;
    const current = await res.json();
    await fetch(`${API_BASE}/api/diagrams/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...current, name }),
    });
    await fetchDiagrams();
  }, [fetchDiagrams]);

  const updateNodePosition = useCallback(async (id: string, x: number, y: number) => {
    try {
      await fetch(`${API_BASE}/api/nodes/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ x, y }),
      });
    } catch { /* silent */ }
  }, []);

  const addNode = useCallback(async (node: Omit<BmsNode, "id"> & { id?: string }) => {
    const res = await fetch(`${API_BASE}/api/nodes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "", ...node }),
    });
    if (res.ok) {
      const created: BmsNode = await res.json();
      await fetchDiagram();
      return created;
    }
    return null;
  }, [fetchDiagram]);

  const deleteNode = useCallback(async (id: string) => {
    await fetch(`${API_BASE}/api/nodes/${encodeURIComponent(id)}`, { method: "DELETE" });
    await fetchDiagram();
  }, [fetchDiagram]);

  const addCable = useCallback(async (cable: Omit<Cable, "id"> & { id?: string }) => {
    const res = await fetch(`${API_BASE}/api/cables`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "", ...cable }),
    });
    if (res.ok) {
      const created: Cable = await res.json();
      await fetchDiagram();
      return created;
    }
    return null;
  }, [fetchDiagram]);

  const deleteCable = useCallback(async (id: string) => {
    await fetch(`${API_BASE}/api/cables/${encodeURIComponent(id)}`, { method: "DELETE" });
    await fetchDiagram();
  }, [fetchDiagram]);

  const updateCable = useCallback(async (id: string, patch: Partial<Cable>) => {
    try {
      const res = await fetch(`${API_BASE}/api/cables/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) await fetchDiagram();
    } catch { /* silent */ }
  }, [fetchDiagram]);

  const updateZoneLines = useCallback(async (zoneLines: ZoneLine[]) => {
    // Optimistically update local state, then persist via PUT.
    setDiagram((prev) => prev ? { ...prev, zoneLines } : prev);
    try {
      const res = await fetch(`${API_BASE}/api/diagram`);
      if (!res.ok) return;
      const current: Diagram = await res.json();
      await fetch(`${API_BASE}/api/diagram`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...current, zoneLines }),
      });
    } catch { /* silent */ }
  }, []);

  const updateNode = useCallback(async (id: string, patch: Partial<BmsNode>) => {
    try {
      const res = await fetch(`${API_BASE}/api/nodes/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) await fetchDiagram();
    } catch { /* silent */ }
  }, [fetchDiagram]);

  useEffect(() => {
    const init = async () => {
      if (initialIdRef.current) {
        await fetch(`${API_BASE}/api/active`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: initialIdRef.current }),
        });
      }
      await fetchDiagram();
      await fetchDiagrams();
    };
    init();
    intervalRef.current = setInterval(fetchDiagram, pollInterval);
    return () => clearInterval(intervalRef.current);
  }, [fetchDiagram, fetchDiagrams, pollInterval]);

  const resizeByType = useCallback(async (nodeType: string, w?: number, h?: number) => {
    try {
      const res = await fetch(`${API_BASE}/api/nodes/resize-by-type`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: nodeType, w, h }),
      });
      if (res.ok) await fetchDiagram();
    } catch { /* silent */ }
  }, [fetchDiagram]);

  return {
    diagram,
    diagrams,
    connected,
    updateNodePosition,
    updateNode,
    addNode,
    deleteNode,
    addCable,
    deleteCable,
    updateCable,
    updateZoneLines,
    createDiagram,
    switchDiagram,
    deleteDiagram,
    renameDiagram,
    resizeByType,
    refresh: fetchDiagram,
    refreshList: fetchDiagrams,
  };
}
