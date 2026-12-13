import { getMockJSON } from './mockData';

const getJSON = async (url) => {
  if (import.meta.env.VITE_USE_MOCKS === 'true') {
    const mocked = getMockJSON(url);
    if (mocked) {
      return mocked;
    }
  }

  if (window.electronAPI && typeof window.electronAPI.getJSON === 'function') {
    return window.electronAPI.getJSON(url);
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
};

export { getJSON };
