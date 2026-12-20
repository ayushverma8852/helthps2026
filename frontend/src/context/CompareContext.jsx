import React, { createContext, useContext, useState } from 'react';

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  const [selectedIds, setSelectedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('hn_compare_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const persist = (ids) => {
    setSelectedIds(ids);
    localStorage.setItem('hn_compare_ids', JSON.stringify(ids));
  };

  const addHospital = (id) => {
    if (selectedIds.includes(id)) return false;
    if (selectedIds.length >= 4) return 'LIMIT';
    persist([...selectedIds, id]);
    return true;
  };

  const removeHospital = (id) => {
    persist(selectedIds.filter((item) => item !== id));
  };

  const toggleHospital = (id) => {
    if (selectedIds.includes(id)) {
      removeHospital(id);
      return 'REMOVED';
    }
    return addHospital(id) === true ? 'ADDED' : 'LIMIT';
  };

  const clearAll = () => persist([]);

  const pruneInvalid = (validIds) => {
    const allowed = new Set(validIds);
    const cleaned = selectedIds.filter((id) => allowed.has(id));
    if (cleaned.length !== selectedIds.length) {
      persist(cleaned);
    }
  };

  return (
    <CompareContext.Provider value={{ selectedIds, addHospital, removeHospital, toggleHospital, clearAll, pruneInvalid }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
