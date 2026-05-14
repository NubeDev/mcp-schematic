import { useState, useEffect, useCallback, useRef } from "react";
import type { Diagram, DiagramMeta, BmsNode } from "../types";

const API_BASE = "http://localhost:3020";

export function useDiagramApi(pollInterval = 1000) {
  const [diagram, setDiagram] = useState<Diagram | null>(null);
  const [diagrams, setDiagrams] = useState<DiagramMeta[]>([]);
  const [connected, setConnected] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  const fetchDiagram = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/diagram`);
      if (res.ok) {
        const data: Diagram = await res.json();
        setDiagram(data);
        setConnected(true);
      }
    } catch {
      setConnected(false);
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
      await switchDiagram(meta.id);
      return meta;
    }
    return null;
  }, []);

  const switchDiagram = useCallback(async (id: string) => {
    await fetch(`${API_BASE}/api/active`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await fetchDiagram();
  }, [fetchDiagram]);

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

  useEffect(() => {
    fetchDiagram();
    fetchDiagrams();
    intervalRef.current = setInterval(fetchDiagram, pollInterval);
    return () => clearInterval(intervalRef.current);
  }, [fetchDiagram, fetchDiagrams, pollInterval]);

  return {
    diagram,
    diagrams,
    connected,
    updateNodePosition,
    createDiagram,
    switchDiagram,
    deleteDiagram,
    renameDiagram,
    refresh: fetchDiagram,
    refreshList: fetchDiagrams,
  };
}
