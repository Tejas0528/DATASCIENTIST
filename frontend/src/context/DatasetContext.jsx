import { createContext, useCallback, useEffect, useState } from "react";
import { datasetService } from "../services/datasetService";
import { useAuth } from "../hooks/useAuth";

export const DatasetContext = createContext(null);

export function DatasetProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [datasets, setDatasets] = useState([]);
  const [activeDatasetId, setActiveDatasetId] = useState(() =>
    localStorage.getItem("liveboard_active_dataset")
  );
  const [loadingDatasets, setLoadingDatasets] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const refreshDatasets = useCallback(async (preferredId = null) => {
    if (!localStorage.getItem("liveboard_token")) return [];
    setLoadingDatasets(true);
    try {
      const list = await datasetService.listDatasets();
      setDatasets(list);
      const targetId = preferredId || localStorage.getItem("liveboard_active_dataset");
      const exists = list.some((d) => d.id === targetId);
      if (exists) {
        setActiveDatasetId(targetId);
        localStorage.setItem("liveboard_active_dataset", targetId);
      } else if (list.length > 0) {
        setActiveDatasetId(list[0].id);
        localStorage.setItem("liveboard_active_dataset", list[0].id);
      } else {
        setActiveDatasetId(null);
        localStorage.removeItem("liveboard_active_dataset");
      }
      return list;
    } finally {
      setLoadingDatasets(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refreshDatasets();
    } else {
      setDatasets([]);
      setActiveDatasetId(null);
    }
  }, [isAuthenticated, refreshDatasets]);

  const selectDataset = useCallback((datasetId) => {
    setActiveDatasetId(datasetId);
    if (datasetId) {
      localStorage.setItem("liveboard_active_dataset", datasetId);
    } else {
      localStorage.removeItem("liveboard_active_dataset");
    }
  }, []);

  const loadDemoDataset = useCallback(async () => {
    const demo = await datasetService.loadDemoDataset();
    await refreshDatasets(demo.id);
    return demo;
  }, [refreshDatasets]);

  const activeDataset = datasets.find((d) => d.id === activeDatasetId) || null;

  return (
    <DatasetContext.Provider
      value={{
        datasets,
        activeDataset,
        activeDatasetId,
        loadingDatasets,
        searchQuery,
        setSearchQuery,
        refreshDatasets,
        selectDataset,
        loadDemoDataset,
      }}
    >
      {children}
    </DatasetContext.Provider>
  );
}
