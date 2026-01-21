import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000",
  headers: {
    "Content-Type": "application/json",
  },
});

export async function uploadCSV(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function getPredictions() {
  const response = await api.get("/retention");
  return response.data;
}

export async function getInsights() {
  const response = await api.get("/insights");
  return response.data;
}

