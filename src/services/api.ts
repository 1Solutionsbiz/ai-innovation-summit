
import axios from "axios";

const api = axios.create({
  baseURL:
    "https://observant-mediumvioletred-oyster-82.hostingersite.com/api/",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

export default api;
