
import axios from "axios";

const api = axios.create({
  baseURL:
    "http://localhost/Singhaniya/Ai-Innovation/aiinnovation_core_api/",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

export default api;
