import api from "./api";

export const fetchAssetInventory = async () => {
  const response = await api.get("/scan-insights/assets");
  return response.data;
};

export const fetchScanHistory = async () => {
  const response = await api.get("/scan-insights/history");
  return response.data;
};

export const compareScans = async (
  firstScanId,
  secondScanId
) => {
  const response = await api.get("/scan-insights/compare", {
    params: {
      firstScanId,
      secondScanId,
    },
  });

  return response.data;
};

export const updatePortRemediation = async (
  scanId,
  port,
  status,
  notes = ""
) => {
  const response = await api.patch(
    `/scan-insights/${scanId}/ports/${port}/remediation`,
    {
      status,
      notes,
    }
  );

  return response.data;
};