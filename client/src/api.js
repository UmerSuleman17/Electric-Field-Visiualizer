import axios from "axios";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
});

export const simulate     = (p)  => http.post("/simulations/run", p).then(r => r.data);
export const getValidation= ()   => http.get("/validate").then(r => r.data);
export const getTopic     = ()   => http.get("/topic").then(r => r.data);
export const getHistory   = ()   => http.get("/simulations").then(r => r.data);
export const saveHistory  = (p)  => http.post("/simulations", p).then(r => r.data);
export const deleteHistory= (id) => http.delete(`/simulations/${id}`);
