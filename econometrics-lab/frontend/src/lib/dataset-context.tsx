"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Dataset, getDatasets } from "./api";

interface DatasetContextValue {
  datasets: Dataset[];
  dataset: Dataset | null;
  loading: boolean;
  error: string | null;
  setActive: (dataset: Dataset) => void;
  refresh: () => void;
}

const DatasetContext = createContext<DatasetContextValue>({
  datasets: [],
  dataset: null,
  loading: true,
  error: null,
  setActive: () => {},
  refresh: () => {},
});

const STORAGE_KEY = "econometrics-lab.active-dataset-id";

export function DatasetProvider({ children }: { children: React.ReactNode }) {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const list = await getDatasets();
      setDatasets(list);
      setError(null);
      const stored = Number(localStorage.getItem(STORAGE_KEY));
      const active = list.find((d) => d.id === stored) ?? list[0] ?? null;
      setDataset(active);
      if (active) localStorage.setItem(STORAGE_KEY, String(active.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载数据集失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const setActive = (d: Dataset) => {
    setDataset(d);
    localStorage.setItem(STORAGE_KEY, String(d.id));
  };

  return (
    <DatasetContext.Provider
      value={{ datasets, dataset, loading, error, setActive, refresh: load }}
    >
      {children}
    </DatasetContext.Provider>
  );
}

export function useActiveDataset() {
  return useContext(DatasetContext);
}
