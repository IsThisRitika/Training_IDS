import api from "./api";

export const saveLocalScanResults = (payload) =>
  api
    .post("/scanner/import", payload)
    .then((response) => response.data);